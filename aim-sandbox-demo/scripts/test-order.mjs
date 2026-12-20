import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/index.js";
import { buildWholesaleOrder } from "../src/order.js";

const env = {
  ANET_API_LOGIN_ID: "login",
  ANET_TRANSACTION_KEY: "key",
  ANET_PUBLIC_CLIENT_KEY: "client",
};

function captureGateway(reply) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: init.body });
    return new Response(reply);
  };
  return calls;
}

test("the order is the Harbor and Co. wholesale order at 37.94", () => {
  const order = buildWholesaleOrder();
  assert.equal(order.subtotal, "30.50");
  assert.equal(order.tax, "2.44");
  assert.equal(order.freight, "5.00");
  assert.equal(order.amount, "37.94");
  assert.equal(order.customer.email, "orders@example.com");
});

test("the order route and health report 37.94", async () => {
  const order = await (await worker.fetch(new Request("http://local/api/order"), env)).json();
  assert.equal(order.amount, "37.94");
  const health = await (await worker.fetch(new Request("http://local/api/health"), env)).json();
  assert.equal(health.orderAmount, "37.94");
});

test("the AIM sale posts the full order with line items and an HC invoice", async () => {
  const calls = captureGateway("1|1|1|This transaction has been approved.|ABC123|Y|60000000001");
  const response = await worker.fetch(
    new Request("http://local/api/aim-sale", {
      method: "POST",
      body: JSON.stringify({ cardNumber: "4111111111111111", expiration: "1228", cardCode: "123" }),
    }),
    env,
  );
  const body = await response.json();
  const sent = new URLSearchParams(calls[0].body);
  assert.equal(sent.get("x_amount"), "37.94");
  assert.equal(sent.get("x_tax"), "2.44");
  assert.equal(sent.get("x_freight"), "5.00");
  assert.equal(sent.getAll("x_line_item").length, 2);
  assert.match(sent.get("x_invoice_num"), /^HC\d{8}$/);
  assert.equal(sent.get("x_email"), "orders@example.com");
  assert.equal(body.ok, true);
  assert.equal(body.amount, "37.94");
  assert.equal(body.transId, "60000000001");
});

test("the catalog and a shopper cart are priced on the server", async () => {
  const catalog = await (await worker.fetch(new Request("http://local/api/catalog"), env)).json();
  assert.equal(catalog.products.length, 4);
  const quote = await (
    await worker.fetch(
      new Request("http://local/api/quote", {
        method: "POST",
        body: JSON.stringify({ items: [{ id: "notes", quantity: 3 }, { id: "mailers", quantity: 1 }] }),
      }),
      env,
    )
  ).json();
  assert.equal(quote.amount, "37.94");
});
