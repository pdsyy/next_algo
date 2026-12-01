import { previewCmlOrder } from "./cml";
import { extractPricing, moneyCents } from "./checkout-pricing";
import { TERRA_PRICE_USD } from "./tribute-products";

/** Check CML's base price before offering Terra through either payment provider.
 * Set both terra-ea and terra-ea-ru to USD 999 in CML. Referral discounts are
 * calculated separately by the existing checkout and remain supported.
 */
export async function assertTerraBasePrice(productId: number, customerId: number): Promise<void> {
    const quote = extractPricing(await previewCmlOrder({
        customerId,
        items: [{ productId, quantity: 1 }],
    }));
    if (moneyCents(quote.subtotal) !== TERRA_PRICE_USD * 100) {
        throw new Error("Terra base price must be USD 999 in CML (terra-ea / terra-ea-ru). No payment was created.");
    }
}
