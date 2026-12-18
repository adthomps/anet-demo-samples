/** Sandbox Simple Checkout button. Link ID only. No API login or key. */

export const SANDBOX_BUTTON_ACTION = "https://scotest.authorize.net/payment/CatalogPayment.aspx";

export function readLinkId(value) {
  const linkId = String(value ?? "").trim();
  return /^[A-Za-z0-9-]{8,80}$/.test(linkId) ? linkId : "";
}

export function buttonSnippet(linkId) {
  return `<form name="PrePage" method="post" action="${SANDBOX_BUTTON_ACTION}" target="_blank" class="inline-block w-full"><input type="hidden" name="LinkId" value="${linkId}"><button type="submit" class="bg-muted text-foreground px-3 py-1 rounded font-semibold shadow hover:bg-muted/80 text-center w-full">Buy Now!</button></form>`;
}
