/**
 * Harbor and Co. catalog card for Simple Checkout. Copied into the button,
 * link, and QR folders on purpose so each folder runs on its own.
 *
 * Display only. Authorize.Net charges the price, shipping, and any tax stored
 * on the item in the sandbox Merchant Interface. Keep these values matching
 * that item. This card never adds tax or freight of its own.
 */

export const MERCHANT = "Harbor and Co.";

export function catalogItem(env = {}) {
  const name = clean(env.ANET_SIMPLE_CHECKOUT_ITEM_NAME, 80) || "Field notes, set of 3";
  const description =
    clean(env.ANET_SIMPLE_CHECKOUT_ITEM_DESCRIPTION, 200) ||
    "Kraft-cover pocket notebooks from the Harbor and Co. wholesale line.";
  const priceInput = clean(env.ANET_SIMPLE_CHECKOUT_ITEM_PRICE, 12);
  const price = /^\d+\.\d{2}$/.test(priceInput) ? priceInput : "";
  return { merchant: MERCHANT, name, description, price, currency: "USD" };
}

function clean(value, max) {
  return String(value ?? "").trim().slice(0, max);
}
