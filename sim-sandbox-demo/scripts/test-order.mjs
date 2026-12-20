import assert from "node:assert/strict";
import test from "node:test";
import { buildWholesaleOrder, readCustomer, signedOrderFields } from "../src/order.js";

test("wholesale total is line items plus 8 percent tax and freight", () => {
  const order = buildWholesaleOrder();
  assert.equal(order.subtotal, "30.50");
  assert.equal(order.tax, "2.44");
  assert.equal(order.freight, "5.00");
  assert.equal(order.amount, "37.94");
});

test("signed SIM fields repeat line items and do not include card data", () => {
  const order = buildWholesaleOrder();
  const fields = signedOrderFields({
    loginId: "login",
    sequence: "1",
    timestamp: "1700000000",
    fingerprint: "ABC",
    order,
    customer: {
      firstName: "Avery",
      lastName: "Nguyen",
      email: "orders@example.com",
      company: "Harbor and Co. receiving",
      address: "18 Pier Street",
      city: "Seattle",
      state: "WA",
      zip: "98101",
      country: "US",
    },
    invoice: "HC00000001",
    showPaymentForm: true,
    returnToStore: null,
  });
  const names = fields.map((field) => field.name);
  assert.equal(names.filter((name) => name === "x_line_item").length, 2);
  assert.equal(names.includes("x_show_form"), true);
  assert.equal(names.includes("x_card_num"), false);
  assert.equal(fields.find((field) => field.name === "x_amount").value, "37.94");
  assert.equal(fields.find((field) => field.name === "x_currency_code").value, "USD");
});

test("a shopper cart is priced from the catalog", async () => {
  const { priceOrder } = await import("../src/order.js");
  const order = priceOrder([{ id: "notes", quantity: 3 }, { id: "mailers", quantity: 1 }]);
  assert.equal(order.amount, "37.94");
});

test("customer validation rejects a short state", () => {
  const result = readCustomer({
    firstName: "Avery",
    lastName: "Nguyen",
    email: "orders@example.com",
    address: "18 Pier Street",
    city: "Seattle",
    state: "Washington",
    zip: "98101",
  });
  assert.equal(result.error, "Street, city, 2-letter state, and ZIP are required");
});
