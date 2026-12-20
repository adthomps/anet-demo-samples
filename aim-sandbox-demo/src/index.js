import { buildWholesaleOrder, catalogPayload, newInvoice, readCart, readCustomer } from "./order.js";
import { aimOrderFields } from "./request.js";

const SANDBOX_GATEWAY = "https://test.authorize.net/gateway/transact.dll";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "aim",
        gateway: gatewayUrl(env),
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

    if (url.pathname === "/api/aim-sale" && request.method === "POST") {
      return aimSale(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

async function aimSale(request, env) {
  if (!secretsReady(env)) {
    return json(
      {
        error: "Sandbox secrets are not configured",
        required: ["ANET_API_LOGIN_ID", "ANET_TRANSACTION_KEY"],
      },
      503,
    );
  }

  const gateway = gatewayUrl(env);
  if (gateway !== SANDBOX_GATEWAY) {
    return json({ error: "This demo posts only to the Authorize.Net sandbox gateway URL" }, 500);
  }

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

  const fields = new URLSearchParams([
    ["x_login", String(env.ANET_API_LOGIN_ID).trim()],
    ["x_tran_key", String(env.ANET_TRANSACTION_KEY).trim()],
    ["x_version", "3.1"],
    ["x_delim_data", "TRUE"],
    ["x_delim_char", "|"],
    ["x_relay_response", "FALSE"],
    ...aimOrderFields(order, invoice),
    ["x_card_num", cardNum],
    ["x_exp_date", expDate],
    ["x_card_code", cardCode],
  ]);

  console.log(
    JSON.stringify({
      event: "aim_sale_requested",
      amount,
      invoice,
      gateway,
    }),
  );

  const gatewayResponse = await fetch(gateway, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: fields.toString(),
  });

  const raw = await gatewayResponse.text();
  const parsed = parseAimResponse(raw);

  return json({
    ok: gatewayResponse.ok && parsed.responseCode === "1",
    amount,
    invoice,
    responseCode: parsed.responseCode,
    transId: parsed.transId,
    responseReasonText: parsed.responseReasonText,
  });
}

function parseAimResponse(raw) {
  const parts = String(raw).replace(/^\uFEFF/, "").trim().split("|");
  return {
    responseCode: parts[0] || "",
    responseReasonText: parts[3] || "",
    transId: parts[6] || "",
  };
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

function gatewayUrl(env) {
  return String(env.AIM_GATEWAY_URL || SANDBOX_GATEWAY).trim();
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