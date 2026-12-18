import { catalogItem } from "./catalog.js";
import { SANDBOX_BUTTON_ACTION, buttonSnippet, readLinkId } from "./button.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const linkId = readLinkId(env.ANET_SIMPLE_CHECKOUT_LINK_ID);

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "simple-checkout-button",
        action: SANDBOX_BUTTON_ACTION,
        linkIdConfigured: Boolean(linkId),
      });
    }

    if (url.pathname === "/api/button" && request.method === "GET") {
      if (!linkId) {
        return json(
          {
            error: "Sandbox Simple Checkout Link ID is not configured",
            required: ["ANET_SIMPLE_CHECKOUT_LINK_ID"],
          },
          503,
        );
      }
      const item = catalogItem(env);
      return json({
        action: SANDBOX_BUTTON_ACTION,
        linkId,
        item,
        itemName: item.name,
        html: buttonSnippet(linkId),
      });
    }

    return env.ASSETS.fetch(request);
  },
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}
