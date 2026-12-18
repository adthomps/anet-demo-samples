/** Sandbox Simple Checkout payment link. Link ID only. No API login or key. */

export const SANDBOX_PAYMENT_PAGE = "https://scotest.authorize.net/payment/CatalogPayment.aspx";

export function readLinkId(value) {
  const linkId = String(value ?? "").trim();
  return /^[A-Za-z0-9-]{8,80}$/.test(linkId) ? linkId : "";
}

export function paymentUrl(linkId) {
  const url = new URL(SANDBOX_PAYMENT_PAGE);
  url.searchParams.set("LinkId", linkId);
  return url.href;
}
