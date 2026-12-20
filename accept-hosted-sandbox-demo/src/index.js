import { buildWholesaleOrder, catalogPayload, newInvoice, readCart, readCustomer } from "./order.js";
import { orderTransactionRequest } from "./request.js";

const SANDBOX_API = "https://apitest.authorize.net/xml/v1/request.api";
const SANDBOX_PAYMENT_FORM = "https://test.authorize.net/payment/payment";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "accept-hosted",
        apiUrl: apiUrl(env),
        paymentFormUrl: paymentFormUrl(env),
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

    if (url.pathname === "/api/hosted-token" && request.method === "POST") {
      return hostedToken(request, env);
    }

    if (url.pathname === "/IFrameCommunicator.html") {
      return env.ASSETS.fetch(new Request(new URL("/IFrameCommunicator", request.url), request));
    }

    return env.ASSETS.fetch(request);
  },
};

async function hostedToken(request, env) {
  if (!secretsReady(env)) {
    return json(
      {
        error: "Sandbox secrets are not configured",
        required: ["ANET_API_LOGIN_ID", "ANET_TRANSACTION_KEY"],
      },
      503,
    );
  }

  const endpoint = apiUrl(env);
  const paymentForm = paymentFormUrl(env);
  if (endpoint !== SANDBOX_API || paymentForm !== SANDBOX_PAYMENT_FORM) {
    return json({ error: "This demo uses only Authorize.Net sandbox hosted payment URLs" }, 500);
  }

  let payload = {};
  if (request.headers.get("content-type")?.includes("application/json")) {
    try {
      payload = await request.json();
    } catch {
      return json({ error: "Request body must be JSON" }, 400);
    }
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

  const origin = new URL(request.url).origin;
  const communicatorUrl = `${origin}/IFrameCommunicator.html`;

  const apiBody = {
    getHostedPaymentPageRequest: {
      merchantAuthentication: {
        name: String(env.ANET_API_LOGIN_ID).trim(),
        transactionKey: String(env.ANET_TRANSACTION_KEY).trim(),
      },
      transactionRequest: orderTransactionRequest(order, invoice, null),
      hostedPaymentSettings: {
        setting: [
          {
            settingName: "hostedPaymentReturnOptions",
            settingValue: JSON.stringify({ showReceipt: false }),
          },
          {
            settingName: "hostedPaymentButtonOptions",
            settingValue: JSON.stringify({ text: `Pay ${amount}` }),
          },
          {
            settingName: "hostedPaymentOrderOptions",
            settingValue: JSON.stringify({ show: true, merchantName: order.merchant }),
          },
          {
            settingName: "hostedPaymentIFrameCommunicatorUrl",
            settingValue: JSON.stringify({ url: communicatorUrl }),
          },
        ],
      },
    },
  };

  console.log(
    JSON.stringify({
      event: "accept_hosted_token_requested",
      amount,
      invoice,
      apiUrl: endpoint,
      paymentFormUrl: paymentForm,
    }),
  );

  const apiResponse = await fetch(endpoint, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(apiBody),
  });

  const result = await readGatewayJson(apiResponse);
  const messages = result?.messages || {};
  if (messages.resultCode !== "Ok" || !result.token) {
    return json(
      {
        error: "getHostedPaymentPageRequest failed",
        messages,
      },
      502,
    );
  }

  return json({
    token: result.token,
    amount,
    invoice,
    action: paymentForm,
    communicatorUrl,
  });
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

function paymentFormUrl(env) {
  return String(env.ACCEPT_HOSTED_FORM_URL || SANDBOX_PAYMENT_FORM).trim();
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