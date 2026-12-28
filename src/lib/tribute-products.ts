export const TERRA_PRICE_USD = 500;

export const TRIBUTE_PRODUCTS = {
    "aero-ea": { name: "AERO EA", title: "Aero", description: "Aero lifetime license" },
    "terra-ea": { name: "TERRA EA", title: "Terra", description: "Terra license" },
    "hydro-ea": { name: "HYDRO EA", title: "Hydro", description: "Hydro license" },
} as const;

export type TributeProductCode = keyof typeof TRIBUTE_PRODUCTS;

export function isTributeProduct(value: unknown): value is TributeProductCode {
    return typeof value === "string" && Object.prototype.hasOwnProperty.call(TRIBUTE_PRODUCTS, value);
}

export function supportsTributeCart(items: { id: string; quantity: number }[]): boolean {
    return items.length === 1 && isTributeProduct(items[0].id) && items[0].quantity === 1;
}

/** Keep old Aero cache keys so existing unpaid orders can still be restored. */
export function tributeSessionKey(reference: string, language: string, productCode: string): string {
    const key = `aw_tribute_shop_session_v1:${reference}:${language}`;
    return productCode === "aero-ea" ? key : `${key}:${productCode}`;
}

export function sessionMatchesProduct(session: { productCode?: unknown; products?: { id: string }[] }, productCode: string): boolean {
    // Old cached sessions could only contain Aero. Never reuse those for other products.
    const savedCode = session.productCode ?? session.products?.[0]?.id ?? "aero-ea";
    return savedCode === productCode;
}