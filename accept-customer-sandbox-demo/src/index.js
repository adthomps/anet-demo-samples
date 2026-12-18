const SANDBOX_API = "https://apitest.authorize.net/xml/v1/request.api";
const SANDBOX_FORMS = {
  manage: "https://test.authorize.net/customer/manage",
  addPayment: "https://test.authorize.net/customer/addPayment",
  addShipping: "https://test.authorize.net/customer/addShipping",
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        apiUrl: apiUrl(env),
        manageUrl: SANDBOX_FORMS.manage,
        secretsConfigured: secretsReady(env),
        customerProfileConfigured: Boolean(String(env.ANET_CUSTOMER_PROFILE_ID || "").trim()),
      });
    }

    if (url.pathname === "/api/profile-token" && request.method === "POST") {
      return profileToken(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

async function profileToken(request, env) {
  if (!secretsReady(env)) {
    return json(
      {
        error: "Sandbox secrets are not configured",
        required: ["ANET_API_LOGIN_ID", "ANET_TRANSACTION_KEY", "ANET_CUSTOMER_PROFILE_ID"],
      },
      503,
    );
  }

  const endpoint = apiUrl(env);
  if (endpoint !== SANDBOX_API) {
    return json({ error: "This demo calls only the Authorize.Net sandbox API" }, 500);
  }

  let body = {};
  if (request.headers.get("content-type")?.includes("application/json")) {
    try {
      body = await request.json();
    } catch {
      return json({ error: "Request body must be JSON" }, 400);
    }
  }
  const form = SANDBOX_FORMS[body.form] ? body.form : "manage";
  const action = SANDBOX_FORMS[form];
  const customerProfileId = String(env.ANET_CUSTOMER_PROFILE_ID).trim();
  const origin = new URL(request.url).origin;

  const apiBody = {
    getHostedProfilePageRequest: {
      merchantAuthentication: {
        name: String(env.ANET_API_LOGIN_ID).trim(),
        transactionKey: String(env.ANET_TRANSACTION_KEY).trim(),
      },
      customerProfileId,
      hostedProfileSettings: {
        setting: [
          {
            settingName: "hostedProfileReturnUrl",
            settingValue: `${origin}/`,
          },
          {
            settingName: "hostedProfileReturnUrlText",
            settingValue: "Return to your account",
          },
          {
            settingName: "hostedProfileValidationMode",
            settingValue: "testMode",
          },
          {
            settingName: "hostedProfileBillingAddressOptions",
            settingValue: JSON.stringify({ show: true, required: true }),
          },
          {
            settingName: "hostedProfilePaymentOptions",
            settingValue: JSON.stringify({ showCreditCard: true, showBankAccount: false }),
          },
          {
            settingName: "hostedProfileManageOptions",
            settingValue: JSON.stringify({ showPayment: true, showShipping: true }),
          },
        ],
      },
    },
  };

  console.log(
    JSON.stringify({
      event: "accept_customer_token_requested",
      form,
      apiUrl: endpoint,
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
        error: "getHostedProfilePageRequest failed",
        messages,
      },
      502,
    );
  }

  return json({
    token: result.token,
    action,
    form,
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

function secretsReady(env) {
  return Boolean(
    String(env.ANET_API_LOGIN_ID || "").trim() &&
      String(env.ANET_TRANSACTION_KEY || "").trim() &&
      String(env.ANET_CUSTOMER_PROFILE_ID || "").trim(),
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