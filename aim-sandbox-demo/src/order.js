/**
 * Harbor and Co. wholesale order, copied into each demo folder on purpose so
 * every folder runs on its own. Amounts stay in cents until display.
 * Same order as sim-sandbox-demo and dpm-sandbox-demo: total 37.94 USD.
 */

const TAX_RATE = 0.08;

export const MERCHANT = "Harbor and Co.";

export const CUSTOMER = Object.freeze({
  firstName: "Avery",
  lastName: "Nguyen",
  email: "orders@example.com",
  company: "Harbor and Co. receiving",
  address: "18 Pier Street",
  city: "Seattle",
  state: "WA",
  zip: "98101",
  country: "US",
});

export function money(cents) {
  return (cents / 100).toFixed(2);
}

export function buildWholesaleOrder() {
  const items = [
    { id: "notes", name: "Field notes", quantity: 3, unitCents: 800, taxable: true },
    { id: "mailers", name: "Kraft mailers", quantity: 1, unitCents: 650, taxable: true },
  ];
  const subtotalCents = items.reduce((sum, item) => sum + item.quantity * item.unitCents, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const freightCents = 500;
  const totalCents = subtotalCents + taxCents + freightCents;
  return {
    merchant: MERCHANT,
    currency: "USD",
    customer: { ...CUSTOMER },
    items: items.map((item) => ({
      ...item,
      unitAmount: money(item.unitCents),
      lineAmount: money(item.quantity * item.unitCents),
    })),
    subtotalCents,
    taxCents,
    freightCents,
    totalCents,
    subtotal: money(subtotalCents),
    tax: money(taxCents),
    freight: money(freightCents),
    amount: money(totalCents),
  };
}

export function newInvoice(now = Date.now()) {
  return `HC${String(now).slice(-8)}`;
}
