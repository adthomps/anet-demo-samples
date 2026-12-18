import assert from "node:assert/strict";
import test from "node:test";
import { buildWholesaleOrder, signedOrderFields } from "../src/order.js";

test("DPM fields omit the hosted payment form flag", () => {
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
      company: "",
      address: "18 Pier Street",
      city: "Seattle",
      state: "WA",
      zip: "98101",
      country: "US",
    },
    invoice: "HC00000001",
    showPaymentForm: false,
    returnToStore: { method: "POST", url: "https://store.example/receipt", cancelUrl: "https://store.example/cancelled" },
  });
  const names = fields.map((field) => field.name);
  assert.equal(names.includes("x_show_form"), false);
  assert.equal(names.includes("x_card_num"), false);
  assert.equal(fields.find((field) => field.name === "x_receipt_link_method").value, "POST");
  assert.equal(fields.find((field) => field.name === "x_relay_response").value, "FALSE");
});
