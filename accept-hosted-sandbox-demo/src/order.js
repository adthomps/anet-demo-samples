/**
 * Harbor and Co. catalog and wholesale order, copied into each demo folder so
 * every folder runs on its own. Amounts stay in cents until display.
 * The default wholesale cart is field notes 3 × 8.00 and kraft mailers 1 × 6.50:
 * total 37.94 USD.
 */

const TAX_RATE = 0.08;
const FREIGHT_CENTS = 500;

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

export const PRODUCTS = Object.freeze([
  {
    id: "notes",
    sku: "HC-NOTES",
    name: "Field notes",
    description: "Kraft-cover pocket notebook from the Harbor and Co. wholesale line.",
    unitCents: 800,
    taxable: true,
  },
  {
    id: "mailers",
    sku: "HC-MAIL",
    name: "Kraft mailers",
    description: "Recycled mailers for small wholesale shipments.",
    unitCents: 650,
    taxable: true,
  },
  {
    id: "twine",
    sku: "HC-TWINE",
    name: "Cotton packing twine",
    description: "Undyed cotton twine for wrapping catalog orders.",
    unitCents: 400,
    taxable: true,
  },
  {
    id: "stamp",
    sku: "HC-STAMP",
    name: "Harbor rubber stamp",
    description: "Wood-handled stamp with the Harbor and Co. mark.",
    unitCents: 1200,
    taxable: true,
  },
]);

export function money(cents) {
  return (cents / 100).toFixed(2);
}

export function catalogPayload() {
  return {
    merchant: MERCHANT,
    currency: "USD",
    taxRate: TAX_RATE,
    freight: money(FREIGHT_CENTS),
    products: PRODUCTS.map((product) => ({
      ...product,
      unitAmount: money(product.unitCents),
    })),
  };
}

export function buildWholesaleOrder() {
  return priceOrder([
    { id: "notes", quantity: 3 },
    { id: "mailers", quantity: 1 },
  ]);
}

export function priceOrder(lines) {
  const items = [];
  for (const line of lines) {
    const product = PRODUCTS.find((entry) => entry.id === line.id);
    const quantity = Number(line.quantity);
    if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return { error: "Each cart line needs a catalog item and a quantity from 1 to 99" };
    }
    items.push({
      ...product,
      quantity,
      unitAmount: money(product.unitCents),
      lineAmount: money(quantity * product.unitCents),
    });
  }
  if (!items.length) {
    return { error: "Your cart is empty" };
  }
  const subtotalCents = items.reduce((sum, item) => sum + item.quantity * item.unitCents, 0);
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + taxCents + FREIGHT_CENTS;
  return {
    merchant: MERCHANT,
    currency: "USD",
    customer: { ...CUSTOMER },
    items,
    subtotalCents,
    taxCents,
    freightCents: FREIGHT_CENTS,
    totalCents,
    subtotal: money(subtotalCents),
    tax: money(taxCents),
    freight: money(FREIGHT_CENTS),
    amount: money(totalCents),
  };
}

export function readCart(body) {
  if (!body || body.items == null) {
    return { order: buildWholesaleOrder() };
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { error: "Your cart is empty" };
  }
  const priced = priceOrder(body.items);
  if (priced.error) return priced;
  return { order: priced };
}

export function readCustomer(body) {
  const source = body && typeof body === "object" ? body : {};
  const hasCustomer = ["firstName", "lastName", "email", "address", "city", "state", "zip"].some(
    (key) => String(source[key] ?? "").trim() !== "",
  );
  if (!hasCustomer) {
    return { customer: { ...CUSTOMER } };
  }
  const firstName = clip(source.firstName, 50);
  const lastName = clip(source.lastName, 50);
  const email = clip(source.email, 255);
  const address = clip(source.address, 60);
  const city = clip(source.city, 40);
  const stateInput = String(source.state ?? "").trim();
  const state = /^[A-Za-z]{2}$/.test(stateInput) ? stateInput.toUpperCase() : "";
  const zip = clip(source.zip, 20);
  const company = clip(source.company, 50);
  if (!firstName || !lastName) {
    return { error: "First and last name are required" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "A valid email is required" };
  }
  if (!address || !city || !/^[A-Z]{2}$/.test(state) || !/^\d{5}(?:-\d{4})?$/.test(zip)) {
    return { error: "Street, city, 2-letter state, and ZIP are required" };
  }
  return {
    customer: {
      firstName,
      lastName,
      email,
      company,
      address,
      city,
      state,
      zip,
      country: "US",
    },
  };
}

export function newInvoice(now = Date.now()) {
  return `HC${String(now).slice(-8)}`;
}

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}
