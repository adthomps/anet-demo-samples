/** Priced Harbor and Co. catalog and wholesale order. Amounts stay in cents until display. */

const TAX_RATE = 0.08;
const FREIGHT_CENTS = 500;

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
    merchant: "Harbor and Co.",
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
    merchant: "Harbor and Co.",
    currency: "USD",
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

export function signedOrderFields({
  loginId,
  sequence,
  timestamp,
  fingerprint,
  order,
  customer,
  invoice,
  showPaymentForm,
  returnToStore,
}) {
  const fields = [
    ["x_login", loginId],
    ["x_version", "3.1"],
  ];
  if (showPaymentForm) {
    fields.push(["x_show_form", "PAYMENT_FORM"]);
  }
  fields.push(
    ["x_method", "CC"],
    ["x_type", "AUTH_CAPTURE"],
    ["x_amount", order.amount],
    ["x_currency_code", order.currency],
    ["x_tax", order.tax],
    ["x_freight", order.freight],
    ["x_invoice_num", invoice],
    ["x_description", `${order.merchant} order ${invoice}`],
    ["x_email", customer.email],
    ["x_email_customer", "TRUE"],
    ["x_cust_id", invoice],
    ["x_company", customer.company],
    ["x_first_name", customer.firstName],
    ["x_last_name", customer.lastName],
    ["x_address", customer.address],
    ["x_city", customer.city],
    ["x_state", customer.state],
    ["x_zip", customer.zip],
    ["x_country", customer.country],
    ["x_ship_to_first_name", customer.firstName],
    ["x_ship_to_last_name", customer.lastName],
    ["x_ship_to_address", customer.address],
    ["x_ship_to_city", customer.city],
    ["x_ship_to_state", customer.state],
    ["x_ship_to_zip", customer.zip],
    ["x_ship_to_country", customer.country],
    ["x_fp_sequence", sequence],
    ["x_fp_timestamp", timestamp],
    ["x_fp_hash", fingerprint],
    ["x_relay_response", "FALSE"],
  );
  for (const item of order.items) {
    fields.push(["x_line_item", formatLineItem(item)]);
  }
  if (returnToStore) {
    fields.push(
      ["x_receipt_link_method", returnToStore.method],
      ["x_receipt_link_url", returnToStore.url],
      ["x_receipt_link_text", "Return to Harbor and Co."],
      ["x_cancel_url", returnToStore.cancelUrl],
      ["x_cancel_url_text", "Cancel and return to the store"],
    );
  }
  return fields
    .filter(([, value]) => String(value ?? "").trim() !== "")
    .map(([name, value]) => ({ name, value: String(value) }));
}

export function formatLineItem(item) {
  const taxable = item.taxable ? "Y" : "N";
  return `${item.id}<|>${item.name}<|><|>${item.quantity}<|>${item.unitAmount}<|>${taxable}`;
}

export function newInvoice(now = Date.now()) {
  return `HC${String(now).slice(-8)}`;
}

function clip(value, max) {
  return String(value ?? "").trim().slice(0, max);
}
