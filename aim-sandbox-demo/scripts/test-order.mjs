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
  assert.equal(sent.get("x_type"), "AUTH_CAPTURE");
  assert.equal(body.ok, true);
  assert.equal(body.amount, "37.94");
  assert.equal(body.transId, "60000000001");
  assert.equal(body.cardLast4, "1111");
});

test("AIM follow-on routes post AUTH_ONLY, PRIOR_AUTH_CAPTURE, CREDIT, and VOID", async () => {
  const calls = captureGateway("1|1|1|This transaction has been approved.|ABC123|Y|60000000001");
  const auth = await worker.fetch(
    new Request("http://local/api/aim-auth-only", {
      method: "POST",
      body: JSON.stringify({ cardNumber: "4111111111111111", expiration: "1228", cardCode: "123" }),
    }),
    env,
  );
  assert.equal((await auth.json()).saleType, "AUTH_ONLY");
  assert.equal(new URLSearchParams(calls[0].body).get("x_type"), "AUTH_ONLY");

  const capture = await worker.fetch(
    new Request("http://local/api/aim-capture", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000001", amount: "37.94" }),
    }),
    env,
  );
  const captureSent = new URLSearchParams(calls[1].body);
  assert.equal((await capture.json()).ok, true);
  assert.equal(captureSent.get("x_type"), "PRIOR_AUTH_CAPTURE");
  assert.equal(captureSent.get("x_trans_id"), "60000000001");
  assert.equal(captureSent.get("x_amount"), "37.94");

  await worker.fetch(
    new Request("http://local/api/aim-refund", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000001", amount: "37.94", cardLast4: "1111" }),
    }),
    env,
  );
  const refundSent = new URLSearchParams(calls[2].body);
  assert.equal(refundSent.get("x_type"), "CREDIT");
  assert.equal(refundSent.get("x_card_num"), "1111");

  await worker.fetch(
    new Request("http://local/api/aim-void", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000001" }),
    }),
    env,
  );
  assert.equal(new URLSearchParams(calls[3].body).get("x_type"), "VOID");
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
