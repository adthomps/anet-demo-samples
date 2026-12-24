import { buildWholesaleOrder, catalogPayload, newInvoice, readCart, readCustomer } from "./order.js";
import { aimFollowOnFields, aimOrderFields } from "./request.js";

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
      return aimSale(request, env, "AUTH_CAPTURE");
    }

    if (url.pathname === "/api/aim-auth-only" && request.method === "POST") {
      return aimSale(request, env, "AUTH_ONLY");
    }

    if (url.pathname === "/api/aim-capture" && request.method === "POST") {
      return aimFollowOn(request, env, "PRIOR_AUTH_CAPTURE");
    }

    if (url.pathname === "/api/aim-refund" && request.method === "POST") {
      return aimFollowOn(request, env, "CREDIT");
    }

    if (url.pathname === "/api/aim-void" && request.method === "POST") {
      return aimFollowOn(request, env, "VOID");
    }

    return env.ASSETS.fetch(request);
  },
};

async function aimSale(request, env, saleType) {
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

  const orderFields = aimOrderFields(order, invoice).map(([name, value]) =>
    name === "x_type" ? [name, saleType] : [name, value],
  );
  const fields = merchantFields(env, [
    ...orderFields,
    ["x_card_num", cardNum],
    ["x_exp_date", expDate],
    ["x_card_code", cardCode],
  ]);

  console.log(
    JSON.stringify({
      event: saleType === "AUTH_ONLY" ? "aim_auth_only_requested" : "aim_sale_requested",
      amount,
      invoice,
      gateway: gatewayUrl(env),
    }),
  );

  const parsed = await postAim(env, fields);
  return json({
    ok: parsed.ok,
    amount,
    invoice,
    saleType,
    cardLast4: cardNum.slice(-4),
    expiration: expDate,
    responseCode: parsed.responseCode,
    transId: parsed.transId,
    responseReasonText: parsed.responseReasonText,
  });
}

async function aimFollowOn(request, env, type) {
  const ready = sandboxReady(env);
  if (ready) return ready;

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Request body must be JSON" }, 400);
  }

  const transId = String(payload.transId || "").trim();
  const amount = String(payload.amount || "").trim();
  const cardLast4 = String(payload.cardLast4 || "").trim();
  if (!/^\d+$/.test(transId)) {
    return json({ error: "transId is required" }, 400);
  }
  if ((type === "PRIOR_AUTH_CAPTURE" || type === "CREDIT") && !/^\d+\.\d{2}$/.test(amount)) {
    return json({ error: "amount is required" }, 400);
  }
  if (type === "CREDIT" && !/^\d{4}$/.test(cardLast4)) {
    return json({ error: "cardLast4 is required" }, 400);
  }

  const fields = merchantFields(env, aimFollowOnFields({ type, transId, amount, cardLast4 }));
  console.log(
    JSON.stringify({
      event: "aim_follow_on_requested",
      type,
      transId,
      gateway: gatewayUrl(env),
    }),
  );
  const parsed = await postAim(env, fields);
  return json({
    ok: parsed.ok,
    type,
    amount: type === "VOID" ? undefined : amount,
    transId: parsed.transId || transId,
    responseCode: parsed.responseCode,
    responseReasonText: parsed.responseReasonText,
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
  if (gatewayUrl(env) !== SANDBOX_GATEWAY) {
    return json({ error: "This demo posts only to the Authorize.Net sandbox gateway URL" }, 500);
  }
  return null;
}

function merchantFields(env, extra) {
  return new URLSearchParams([
    ["x_login", String(env.ANET_API_LOGIN_ID).trim()],
    ["x_tran_key", String(env.ANET_TRANSACTION_KEY).trim()],
    ["x_version", "3.1"],
    ["x_delim_data", "TRUE"],
    ["x_delim_char", "|"],
    ["x_relay_response", "FALSE"],
    ...extra,
  ]);
}

async function postAim(env, fields) {
  const gatewayResponse = await fetch(gatewayUrl(env), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: fields.toString(),
  });
  const parsed = parseAimResponse(await gatewayResponse.text());
  return { ...parsed, ok: gatewayResponse.ok && parsed.responseCode === "1" };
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