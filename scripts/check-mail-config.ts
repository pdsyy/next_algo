// Read-only: mirrors recovery imports, then prints only non-secret mail settings.
// Does not connect to SMTP, query the database, or send any email.
import '../src/lib/tribute';

const env = process.env;
const user = env.SMTP_USER?.trim() ?? '';
const sender = env.EMAIL_FROM?.trim() || (user ? `Algo World <${user}>` : '');
const port = Number(env.SMTP_PORT ?? 465);
const secure = env.SMTP_SECURE ? env.SMTP_SECURE === 'true' : port === 465;
console.log(JSON.stringify({
    SMTP_HOST: env.SMTP_HOST?.trim() ?? null,
    SMTP_PORT: Number.isFinite(port) ? port : 'INVALID',
    SMTP_SECURE: secure,
    SMTP_SECURE_RAW: env.SMTP_SECURE ?? null,
    SMTP_USER: user || null,
    EMAIL_FROM: env.EMAIL_FROM ?? null,
    EFFECTIVE_FROM: sender || null,
    PURCHASE_NOTIFICATION_EMAIL: env.PURCHASE_NOTIFICATION_EMAIL?.trim() ?? null,
    SMTP_PASSWORD_CONFIGURED: Boolean(env.SMTP_PASSWORD?.trim()),
    SMTP_PASSWORD_IS_PLACEHOLDER: env.SMTP_PASSWORD?.trim() === '[SENSITIVE]',
    USER_MATCHES_EXPECTED: user === 'support@algo-world.com',
    FROM_MATCHES_EXPECTED: sender === 'support@algo-world.com' || sender === 'Algo World <support@algo-world.com>',
    HOST_MATCHES_EXPECTED: env.SMTP_HOST?.trim() === 'smtppro.zoho.eu',
}, null, 2));
console.log('MAIL_CONFIG_ONLY: no email sent; no database writes.');
