// Run locally from the project root. No public HTTP endpoint is created.
import { db } from '../src/lib/tribute';
import { getCmlOrder } from '../src/lib/cml';
import { extractOrder } from '../src/lib/tribute-core';
import { cmlUsdCents } from '../src/lib/checkout-pricing';
import { sendPurchaseEmailNotification } from '../src/lib/order-email';

const TARGET = {
  sessionId: 'e01d789e-9a77-47df-89d4-7b4cd1f2752b',
  orderCode: 'ORD261207105023SLI',
  paymentId: 'cf5d9ebf-f113-44cb-b006-99ff18e5ea58',
  productCode: 'aero-ea', amountCents: 60000,
};
const OLD_NOTE = 'CML result requires reconciliation. Do not repeat payment automatically.';
const RECOVERED_NOTE = 'Reconciled with manually recorded CML Paid payment; license delivery not verified by this script.';

export async function recoverPaidOrder(deps: {
  sql: any; readOrder: typeof getCmlOrder;
  sendEmail: typeof sendPurchaseEmailNotification;
  env: NodeJS.ProcessEnv; log: (value: unknown) => void;
}, options: { apply: boolean; sendEmail: boolean }) {
  if (options.sendEmail && !options.apply) throw new Error('--send-email requires --apply');
  const { sql, env, log } = deps;
  const shopId = Number(env.TRIBUTE_SHOP_ID);
  if (!Number.isSafeInteger(shopId) || shopId < 1) throw new Error('Invalid TRIBUTE_SHOP_ID');
  const rows = await sql`SELECT * FROM aw_tribute_shop_sessions WHERE id=${TARGET.sessionId}`;
  if (rows.length !== 1) throw new Error('Exact recovery session not found');
  const s = rows[0];
  if (s.order_code !== TARGET.orderCode || s.tribute_uuid !== TARGET.paymentId ||
      s.product_code !== TARGET.productCode || Number(s.shop_id) !== shopId ||
      Number(s.amount_cents) !== TARGET.amountCents || s.currency !== 'USD' ||
      !['manual_review','paid'].includes(s.state) ||
      (s.state === 'manual_review' && s.note !== OLD_NOTE) ||
      (s.state === 'paid' && s.note !== RECOVERED_NOTE)) {
    throw new Error('Session differs from the reviewed incident; stopped');
  }
  const blocks = await sql`SELECT reason FROM aw_tribute_shop_blocks
    WHERE shop_id=${shopId} AND tribute_uuid=${TARGET.paymentId}`;
  if (blocks.some((b: any) => b.reason !== OLD_NOTE)) {
    throw new Error('Different block (possibly refund/cancellation); manual reconciliation required');
  }
  const response = await deps.readOrder(TARGET.orderCode);
  if (response?.success === false) throw new Error('CML rejected the order lookup');
  const order = extractOrder(response);
  if (!order || Number(order.status) !== 3 || String(order.currency).toUpperCase() !== 'USD' ||
      cmlUsdCents(order.final_amount) !== TARGET.amountCents ||
      (order.code != null && order.code !== TARGET.orderCode)) {
    throw new Error('CML order must be Paid for exactly 600 USD');
  }
  const customer = order.customer ?? order.customer_data ?? {};
  const email = customer.email ?? order.customer_email ?? order.email;
  if (typeof email !== 'string' || typeof s.email !== 'string' ||
      email.trim().toLowerCase() !== s.email.trim().toLowerCase()) {
    throw new Error('CML customer email is missing or differs from saved session');
  }
  for (const key of ['SMTP_HOST','SMTP_USER','SMTP_PASSWORD','PURCHASE_NOTIFICATION_EMAIL']) {
    if (!env[key]?.trim()) throw new Error(`Missing ${key}`);
  }
  const smtpPort = Number(env.SMTP_PORT ?? 465);
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) throw new Error('Invalid SMTP_PORT');

  log({ mode: options.apply ? 'apply' : 'read-only', orderCode: TARGET.orderCode,
    cmlStatus: 'Paid', amount: '600.00 USD', siteState: s.state,
    notificationRecipient: env.PURCHASE_NOTIFICATION_EMAIL,
    license: 'Not checked: this script does not create or modify licenses' });
  if (!options.apply) {
    log('CHECK_OK: no database writes, no payment requests, no email sent.');
    return;
  }

  // Short database-only transaction. Serialize with refund/cancellation block inserts.
  const tx = await sql.transaction([
    sql`SET LOCAL lock_timeout = '5s'`,
    sql`LOCK TABLE aw_tribute_shop_blocks IN SHARE ROW EXCLUSIVE MODE`,
    sql`WITH candidate AS (
      SELECT * FROM aw_tribute_shop_sessions s
      WHERE s.id=${TARGET.sessionId} AND s.order_code=${TARGET.orderCode}
        AND s.tribute_uuid=${TARGET.paymentId} AND s.shop_id=${shopId}
        AND s.product_code=${TARGET.productCode} AND s.amount_cents=${TARGET.amountCents}
        AND s.currency='USD' AND s.email=${s.email}
        AND ((s.state='manual_review' AND s.note=${OLD_NOTE})
          OR (s.state='paid' AND s.note=${RECOVERED_NOTE}))
        AND NOT EXISTS (SELECT 1 FROM aw_tribute_shop_blocks b
          WHERE b.shop_id=s.shop_id AND b.tribute_uuid=s.tribute_uuid
            AND b.reason IS DISTINCT FROM ${OLD_NOTE})
      FOR UPDATE
    ), cleared AS (
      DELETE FROM aw_tribute_shop_blocks b USING candidate c
      WHERE b.shop_id=c.shop_id AND b.tribute_uuid=c.tribute_uuid AND b.reason=${OLD_NOTE}
      RETURNING b.tribute_uuid
    )
    UPDATE aw_tribute_shop_sessions s SET state='paid',note=${RECOVERED_NOTE},updated_at=now()
    FROM candidate c WHERE s.id=c.id
    RETURNING s.id,s.state,(SELECT count(*) FROM cleared) AS cleared_blocks`,
  ]);
  if (tx[2].length !== 1) throw new Error('Session/block changed; no recovery was applied');
  log('SITE_PAID: session reconciled; no CML payment was created.');
  if (!options.sendEmail) return;

  // Separate durable attempt marker. Never resend after an uncertain SMTP outcome.
  await sql`CREATE TABLE IF NOT EXISTS aw_order_notification_recovery (
    order_code text PRIMARY KEY,
    payment_id text NOT NULL,
    recipient text NOT NULL,
    state text NOT NULL CHECK (state IN ('sending','smtp_accepted','uncertain')),
    message_id text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
  )`;
  const claim = await sql`INSERT INTO aw_order_notification_recovery(order_code,payment_id,recipient,state)
    VALUES(${TARGET.orderCode},${TARGET.paymentId},${env.PURCHASE_NOTIFICATION_EMAIL!.trim()},'sending')
    ON CONFLICT(order_code) DO NOTHING RETURNING order_code`;
  if (!claim.length) {
    const previous = (await sql`SELECT state,message_id FROM aw_order_notification_recovery
      WHERE order_code=${TARGET.orderCode}`)[0];
    if (previous?.state === 'smtp_accepted') {
      log({ email: 'Previously submitted to SMTP; no repeat send', messageId: previous.message_id });
      return;
    }
    throw new Error('An email attempt already exists with uncertain/in-progress outcome; check mailbox before any retry');
  }
  try {
    // Recheck no cancellation/refund was recorded between restoration and email claim.
    const current = await sql`SELECT id FROM aw_tribute_shop_sessions s
      WHERE s.id=${TARGET.sessionId} AND s.state='paid' AND NOT EXISTS (
        SELECT 1 FROM aw_tribute_shop_blocks b WHERE b.shop_id=s.shop_id AND b.tribute_uuid=s.tribute_uuid)`;
    if (current.length !== 1) throw new Error('Session blocked or changed before notification');
    const lines = order.items ?? order.order_items ?? order.lines ?? [];
    const products = Array.isArray(lines) ? lines.map((line: any) =>
      line.product?.title ?? line.product?.name ?? line.title ?? line.name
    ).filter((value: unknown): value is string => typeof value === 'string' && value.length > 0) : [];
    const result = await deps.sendEmail({
      orderCode: TARGET.orderCode, paymentId: TARGET.paymentId, amount:600,
      currency:'USD',payCurrency:'tribute', email: s.email,
      customerName:[customer.first_name ?? customer.firstName,customer.last_name ?? customer.lastName].filter(Boolean).join(' '),
      products: products.length ? products : ['Aero EA RU'],
    });
    if (!result.messageId) throw new Error('SMTP message ID not returned');
    await sql`UPDATE aw_order_notification_recovery SET state='smtp_accepted',
      message_id=${result.messageId},updated_at=now() WHERE order_code=${TARGET.orderCode} AND state='sending'`;
    log({ email:'Submitted to SMTP; verify arrival in Zoho', messageId: result.messageId });
  } catch (error) {
    await sql`UPDATE aw_order_notification_recovery SET state='uncertain',updated_at=now()
      WHERE order_code=${TARGET.orderCode} AND state='sending'`;
    throw error;
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => !['--apply','--send-email'].includes(arg))) throw new Error('Unknown argument');
  await recoverPaidOrder({ sql:db(), readOrder:getCmlOrder, sendEmail:sendPurchaseEmailNotification,
    env:process.env, log:console.log }, {apply:args.includes('--apply'),sendEmail:args.includes('--send-email')});
}

main().catch(error => {
  // No credentials or complete API/SMTP objects are printed by this script.
  console.error('RECOVERY_STOPPED:', error instanceof Error ? error.message : 'Unknown error');
  process.exitCode = 1;
});
