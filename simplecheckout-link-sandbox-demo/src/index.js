import { catalogItem } from "./catalog.js";
import { linkSnippet, paymentUrl, readLinkId } from "./link.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const linkId = readLinkId(env.ANET_SIMPLE_CHECKOUT_LINK_ID);
    const href = linkId ? paymentUrl(linkId) : "";

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "simple-checkout-link",
        linkIdConfigured: Boolean(linkId),
      });
    }

    if (url.pathname === "/api/link" && request.method === "GET") {
      if (!href) {
        return json(
          {
            error: "Sandbox Simple Checkout Link ID is not configured",
            required: ["ANET_SIMPLE_CHECKOUT_LINK_ID"],
          },
          503,
        );
      }
      return json({
        url: href,
        item: catalogItem(env),
        itemName: catalogItem(env).name,
        html: linkSnippet(href),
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
