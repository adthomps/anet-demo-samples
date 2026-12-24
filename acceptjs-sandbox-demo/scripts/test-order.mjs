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

function checkRequest(tr) {
  assert.equal(tr.amount, "37.94");
  assert.match(tr.order.invoiceNumber, /^HC\d{8}$/);
  assert.equal(tr.lineItems.lineItem.length, 2);
  assert.equal(tr.tax.amount, "2.44");
  assert.equal(tr.shipping.amount, "5.00");
  assert.equal(tr.billTo.lastName, "Nguyen");
  assert.equal(tr.shipTo.zip, "98101");
  const keys = Object.keys(tr);
  assert.deepEqual(
    keys.filter((key) => key !== "payment"),
    ["transactionType", "amount", "order", "lineItems", "tax", "shipping", "customer", "billTo", "shipTo"],
  );
}

test("the JSON charge sends the full order in schema order", async () => {
  const calls = captureGateway(JSON.stringify({ messages: { resultCode: "Ok" }, transactionResponse: { responseCode: "1", transId: "60000000002" } }));
  const response = await worker.fetch(
    new Request("http://local/api/charge", {
      method: "POST",
      body: JSON.stringify({ dataDescriptor: "COMMON.ACCEPT.INAPP.PAYMENT", dataValue: "opaque" }),
    }),
    env,
  );
  const body = await response.json();
  const tr = JSON.parse(calls[0].body).createTransactionRequest.transactionRequest;
  checkRequest(tr);
  assert.equal(tr.transactionType, "authCaptureTransaction");
  assert.equal(Object.keys(tr)[2], "payment");
  assert.equal(body.ok, true);
  assert.equal(body.amount, "37.94");
  assert.equal(body.saleType, "authCaptureTransaction");
  assert.equal(body.cardLast4, undefined);
});

test("Accept.js follow-on routes send authOnly, priorAuthCapture, refund, and void", async () => {
  const reply = JSON.stringify({ messages: { resultCode: "Ok" }, transactionResponse: { responseCode: "1", transId: "60000000002" } });
  const calls = captureGateway(reply);
  const auth = await worker.fetch(
    new Request("http://local/api/auth-only", {
      method: "POST",
      body: JSON.stringify({ dataDescriptor: "COMMON.ACCEPT.INAPP.PAYMENT", dataValue: "opaque" }),
    }),
    env,
  );
  assert.equal((await auth.json()).saleType, "authOnlyTransaction");
  assert.equal(JSON.parse(calls[0].body).createTransactionRequest.transactionRequest.transactionType, "authOnlyTransaction");

  await worker.fetch(
    new Request("http://local/api/capture", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000002", amount: "37.94" }),
    }),
    env,
  );
  const capture = JSON.parse(calls[1].body).createTransactionRequest.transactionRequest;
  assert.equal(capture.transactionType, "priorAuthCaptureTransaction");
  assert.equal(capture.refTransId, "60000000002");
  assert.equal(capture.amount, "37.94");

  await worker.fetch(
    new Request("http://local/api/refund", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000002", amount: "37.94", cardLast4: "1111", expiration: "12/28" }),
    }),
    env,
  );
  const refund = JSON.parse(calls[2].body).createTransactionRequest.transactionRequest;
  assert.equal(refund.transactionType, "refundTransaction");
  assert.equal(refund.payment.creditCard.cardNumber, "1111");
  assert.equal(refund.payment.creditCard.expirationDate, "12/28");
  assert.deepEqual(Object.keys(refund), ["transactionType", "amount", "payment", "refTransId"]);

  await worker.fetch(
    new Request("http://local/api/void", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000002" }),
    }),
    env,
  );
  const voided = JSON.parse(calls[3].body).createTransactionRequest.transactionRequest;
  assert.equal(voided.transactionType, "voidTransaction");
  assert.equal(voided.refTransId, "60000000002");
});

test("the catalog route lists Harbor and Co. products", async () => {
  const catalog = await (await worker.fetch(new Request("http://local/api/catalog"), env)).json();
  assert.equal(catalog.merchant, "Harbor and Co.");
  assert.equal(catalog.products[0].id, "notes");
});
