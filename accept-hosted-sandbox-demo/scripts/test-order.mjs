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

test("the hosted token carries the full order and a Pay 37.94 button", async () => {
  const calls = captureGateway(JSON.stringify({ messages: { resultCode: "Ok" }, token: "tok" }));
  const response = await worker.fetch(new Request("https://local/api/hosted-token", { method: "POST" }), env);
  const body = await response.json();
  const req = JSON.parse(calls[0].body).getHostedPaymentPageRequest;
  checkRequest(req.transactionRequest);
  assert.equal(req.transactionRequest.transactionType, "authCaptureTransaction");
  const button = req.hostedPaymentSettings.setting.find((s) => s.settingName === "hostedPaymentButtonOptions");
  assert.equal(JSON.parse(button.settingValue).text, "Pay 37.94");
  assert.equal(body.token, "tok");
  assert.equal(body.saleType, "authCaptureTransaction");
  assert.match(body.invoice, /^HC\d{8}$/);
});

test("Accept Hosted follow-on routes send authOnly, priorAuthCapture, refund, and void", async () => {
  const tokenReply = JSON.stringify({ messages: { resultCode: "Ok" }, token: "tok" });
  const txReply = JSON.stringify({ messages: { resultCode: "Ok" }, transactionResponse: { responseCode: "1", transId: "60000000002" } });
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, body: init.body });
    const payload = JSON.parse(init.body);
    return new Response(payload.getHostedPaymentPageRequest ? tokenReply : txReply);
  };

  const auth = await worker.fetch(
    new Request("https://local/api/hosted-token", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ saleType: "authOnlyTransaction" }),
    }),
    env,
  );
  const authBody = await auth.json();
  assert.equal(authBody.saleType, "authOnlyTransaction");
  assert.equal(JSON.parse(calls[0].body).getHostedPaymentPageRequest.transactionRequest.transactionType, "authOnlyTransaction");

  await worker.fetch(
    new Request("https://local/api/capture", {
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
    new Request("https://local/api/refund", {
      method: "POST",
      body: JSON.stringify({ transId: "60000000002", amount: "37.94", cardLast4: "1111", expiration: "2028-12" }),
    }),
    env,
  );
  const refund = JSON.parse(calls[2].body).createTransactionRequest.transactionRequest;
  assert.equal(refund.transactionType, "refundTransaction");
  assert.equal(refund.payment.creditCard.cardNumber, "1111");
  assert.deepEqual(Object.keys(refund), ["transactionType", "amount", "payment", "refTransId"]);

  await worker.fetch(
    new Request("https://local/api/void", {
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
  const catalog = await (await worker.fetch(new Request("https://local/api/catalog"), env)).json();
  assert.equal(catalog.merchant, "Harbor and Co.");
  assert.equal(catalog.products[0].id, "notes");
});
