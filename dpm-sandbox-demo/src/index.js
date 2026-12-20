import {
  fingerprintPayload,
  newSequence,
  signSimFingerprint,
  unixTimestampSeconds,
} from "./fingerprint.js";
import {
  buildWholesaleOrder,
  catalogPayload,
  newInvoice,
  readCart,
  readCustomer,
  signedOrderFields,
} from "./order.js";

const SANDBOX_GATEWAY = "https://test.authorize.net/gateway/transact.dll";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "dpm",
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

    if (url.pathname === "/api/dpm-fingerprint" && request.method === "POST") {
      return dpmFingerprint(request, env);
    }

    if (url.pathname === "/receipt") {
      return receipt(request);
    }

    if (url.pathname === "/cancelled") {
      return page(
        "Order cancelled",
        "<p>No payment was sent. Your cart is still saved.</p><p><a href=\"/checkout\">Back to checkout</a></p>",
      );
    }

    return env.ASSETS.fetch(request);
  },
};

async function dpmFingerprint(request, env) {
  if (!secretsReady(env)) {
    return json(
      {
        error: "Sandbox secrets are not configured",
        required: ["ANET_API_LOGIN_ID", "ANET_SIGNATURE_KEY"],
      },
      503,
    );
  }

  const gateway = gatewayUrl(env);
  if (gateway !== SANDBOX_GATEWAY) {
    return json({ error: "This demo posts only to the Authorize.Net sandbox gateway URL" }, 500);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: "Request body must be JSON" }, 400);
  }

  const parsed = readCustomer(body);
  if (parsed.error) {
    return json({ error: parsed.error }, 400);
  }

  const cart = readCart(body);
  if (cart.error) {
    return json({ error: cart.error }, 400);
  }
  const order = cart.order;
  const loginId = String(env.ANET_API_LOGIN_ID).trim();
  const sequence = newSequence();
  const timestamp = unixTimestampSeconds();
  const payload = fingerprintPayload(loginId, sequence, timestamp, order.amount, order.currency);
  const fingerprint = await signSimFingerprint(env.ANET_SIGNATURE_KEY, payload);
  const invoice = newInvoice();
  const origin = new URL(request.url).origin;

  console.log(
    JSON.stringify({
      event: "dpm_fingerprint_prepared",
      sequence,
      amount: order.amount,
      invoice,
      gateway,
      returnToStore: body.returnToStore === true,
    }),
  );

  return json({
    action: gateway,
    amount: order.amount,
    invoice,
    fields: signedOrderFields({
      loginId,
      sequence,
      timestamp,
      fingerprint,
      order,
      customer: parsed.customer,
      invoice,
      showPaymentForm: false,
      returnToStore: readReturn(body, origin),
    }),
  });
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

function readReturn(body, origin) {
  if (body.returnToStore !== true) {
    return null;
  }
  const method = String(body.receiptMethod || "POST").toUpperCase() === "GET" ? "GET" : "POST";
  return {
    method,
    url: `${origin}/receipt`,
    cancelUrl: `${origin}/cancelled`,
  };
}

async function receipt(request) {
  const fields = request.method === "POST" ? await formFields(request) : Object.fromEntries(new URL(request.url).searchParams);
  const responseCode = fields.x_response_code || "";
  const approved = responseCode === "1";
  const rows = [
    ["Invoice", fields.x_invoice_num],
    ["Amount", fields.x_amount],
    ["Response code", responseCode],
    ["Reason", fields.x_response_reason_text],
    ["Transaction ID", fields.x_trans_id],
  ];
  const body = rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`)
    .join("");
  return page(
    approved ? "Order confirmation" : "Return from payment",
    `<p>${approved ? "Thank you. Authorize.Net approved this payment." : "This is the store return page."} Keep the invoice for your records.</p><table>${body}</table><p><a href="/">Continue shopping</a></p>`,
  );
}

async function formFields(request) {
  const form = await request.formData();
  const fields = {};
  for (const [name, value] of form.entries()) {
    if (typeof value === "string" && name.startsWith("x_") && !/card|password|key/i.test(name)) {
      fields[name] = value.slice(0, 200);
    }
  }
  return fields;
}

function secretsReady(env) {
  return Boolean(String(env.ANET_API_LOGIN_ID || "").trim() && String(env.ANET_SIGNATURE_KEY || "").trim());
}

function gatewayUrl(env) {
  return String(env.DPM_GATEWAY_URL || SANDBOX_GATEWAY).trim();
}

function page(title, inner) {
  return new Response(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)} · Harbor and Co.</title><link rel="stylesheet" href="/store.css"></head><body><header class="site-header"><div class="wrap"><a class="brand" href="/">Harbor and Co.</a><nav class="nav"><a href="/">Shop</a><a href="/cart">Cart</a><a href="/checkout">Checkout</a></nav></div></header><main class="wrap"><h1>${escapeHtml(title)}</h1>${inner}</main><footer class="site-footer"><div class="wrap"><p>Harbor and Co. · 18 Pier Street, Seattle WA 98101</p></div></footer></body></html>`,
    { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
