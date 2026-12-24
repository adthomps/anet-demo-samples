import { buildWholesaleOrder, catalogPayload, newInvoice, readCart, readCustomer } from "./order.js";
import { followOnTransactionRequest, orderTransactionRequest } from "./request.js";

const SANDBOX_API = "https://apitest.authorize.net/xml/v1/request.api";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "anet-api",
        apiUrl: apiUrl(env),
        secretsConfigured: secretsReady(env),
        orderAmount: buildWholesaleOrder().amount,
      });
    }

    if (url.pathname === "/api/order" && request.method === "GET") {
      return json(buildWholesaleOrder());
    }

    if (url.pathname === "/api/catalog" && request.method === "GET") {
      return json(catalogPayload());
    }

    if (url.pathname === "/api/quote" && request.method === "POST") {
      return quoteCart(request);
    }

    if (url.pathname === "/api/charge" && request.method === "POST") {
      return charge(request, env, "authCaptureTransaction");
    }

    if (url.pathname === "/api/auth-only" && request.method === "POST") {
      return charge(request, env, "authOnlyTransaction");
    }

    if (url.pathname === "/api/capture" && request.method === "POST") {
      return followOn(request, env, "priorAuthCaptureTransaction");
    }

    if (url.pathname === "/api/refund" && request.method === "POST") {
      return followOn(request, env, "refundTransaction");
    }

    if (url.pathname === "/api/void" && request.method === "POST") {
      return followOn(request, env, "voidTransaction");
    }

    return env.ASSETS.fetch(request);
  },
};

async function charge(request, env, transactionType) {
  const ready = sandboxReady(env);
  if (ready) return ready;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Request body must be JSON" }, 400);
  }

  const cart = readCart(payload);
  if (cart.error) {
    return json({ error: cart.error }, 400);
  }
  const parsedCustomer = readCustomer(payload);
  if (parsedCustomer.error) {
    return json({ error: parsedCustomer.error }, 400);
  }
  const order = { ...cart.order, customer: parsedCustomer.customer };
  const amount = order.amount;
  const invoice = newInvoice();

  const cardNum = String(payload.cardNumber || "").replace(/\s+/g, "");
  const expDate = String(payload.expiration || "").trim();
  const cardCode = String(payload.cardCode || "").trim();
  if (!cardNum || !expDate || !cardCode) {
    return json({ error: "cardNumber, expiration, and cardCode are required" }, 400);
  }

  const apiBody = createTransactionBody(
    env,
    orderTransactionRequest(
      order,
      invoice,
      { creditCard: { cardNumber: cardNum, expirationDate: expDate, cardCode } },
      transactionType,
    ),
  );

  console.log(
    JSON.stringify({
      event: transactionType === "authOnlyTransaction" ? "anet_api_auth_only_requested" : "anet_api_charge_requested",
      amount,
      invoice,
      apiUrl: apiUrl(env),
    }),
  );

  const result = await postApi(env, apiBody);
  const tx = result?.transactionResponse || {};
  const messages = result?.messages || {};

  return json({
    ok: messages.resultCode === "Ok" && tx.responseCode === "1",
    amount,
    invoice,
    saleType: transactionType,
    cardLast4: cardNum.slice(-4),
    expiration: expDate,
    resultCode: messages.resultCode,
    responseCode: tx.responseCode,
    transId: tx.transId,
    authCode: tx.authCode,
    responseReasonDescription: tx.errors?.[0]?.errorText || tx.messages?.[0]?.description,
  });
}

async function followOn(request, env, transactionType) {
  const ready = sandboxReady(env);
  if (ready) return ready;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Request body must be JSON" }, 400);
  }

  const refTransId = String(payload.transId || "").trim();
  const amount = String(payload.amount || "").trim();
  const cardLast4 = String(payload.cardLast4 || "").trim();
  const expirationDate = String(payload.expiration || "").trim();
  if (!/^\d+$/.test(refTransId)) {
    return json({ error: "transId is required" }, 400);
  }
  if ((transactionType === "priorAuthCaptureTransaction" || transactionType === "refundTransaction") && !/^\d+\.\d{2}$/.test(amount)) {
    return json({ error: "amount is required" }, 400);
  }
  if (transactionType === "refundTransaction" && (!/^\d{4}$/.test(cardLast4) || !expirationDate)) {
    return json({ error: "cardLast4 and expiration are required" }, 400);
  }

  const apiBody = createTransactionBody(
    env,
    followOnTransactionRequest({ transactionType, amount, refTransId, cardLast4, expirationDate }),
  );
  console.log(
    JSON.stringify({
      event: "anet_api_follow_on_requested",
      transactionType,
      transId: refTransId,
      apiUrl: apiUrl(env),
    }),
  );
  const result = await postApi(env, apiBody);
  const tx = result?.transactionResponse || {};
  const messages = result?.messages || {};
  return json({
    ok: messages.resultCode === "Ok" && tx.responseCode === "1",
    transactionType,
    amount: transactionType === "voidTransaction" ? undefined : amount,
    transId: tx.transId || refTransId,
    resultCode: messages.resultCode,
    responseCode: tx.responseCode,
    responseReasonDescription: tx.errors?.[0]?.errorText || tx.messages?.[0]?.description,
  });
}

function sandboxReady(env) {
  if (!secretsReady(env)) {
    return json(
      {
        error: "Sandbox secrets are not configured",
        required: ["ANET_API_LOGIN_ID", "ANET_TRANSACTION_KEY"],
      },
      503,
    );
  }
  if (apiUrl(env) !== SANDBOX_API) {
    return json({ error: "This demo calls only the Authorize.Net sandbox JSON API" }, 500);
  }
  return null;
}

function createTransactionBody(env, transactionRequest) {
  return {
    createTransactionRequest: {
      merchantAuthentication: {
        name: String(env.ANET_API_LOGIN_ID).trim(),
        transactionKey: String(env.ANET_TRANSACTION_KEY).trim(),
      },
      transactionRequest,
    },
  };
}

async function postApi(env, apiBody) {
  const apiResponse = await fetch(apiUrl(env), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(apiBody),
  });
  return readGatewayJson(apiResponse);
}

async function readGatewayJson(response) {
  const text = (await response.text()).replace(/^\uFEFF/, "");
  try {
    return JSON.parse(text);
  } catch {
    return { messages: { resultCode: "Error", message: [{ text: "Unreadable sandbox response" }] } };
  }
}

async function quoteCart(request) {
  let payload = {};
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Request body must be JSON" }, 400);
  }
  const cart = readCart(payload);
  if (cart.error) {
    return json({ error: cart.error }, 400);
  }
  return json(cart.order);
}

function secretsReady(env) {
  return Boolean(
    String(env.ANET_API_LOGIN_ID || "").trim() && String(env.ANET_TRANSACTION_KEY || "").trim(),
  );
}

function apiUrl(env) {
  return String(env.ANET_API_URL || SANDBOX_API).trim();
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}