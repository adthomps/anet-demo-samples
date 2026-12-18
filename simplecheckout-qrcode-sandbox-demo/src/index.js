import { catalogItem } from "./catalog.js";
import { renderSVG } from "./vendor/uqr.mjs";
import { paymentUrl, readLinkId } from "./link.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const linkId = readLinkId(env.ANET_SIMPLE_CHECKOUT_LINK_ID);
    const href = linkId ? paymentUrl(linkId) : "";

    if (url.pathname === "/api/health") {
      return json({
        ok: true,
        sandbox: true,
        product: "simple-checkout-qrcode",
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
        image: "/qr.svg",
      });
    }

    if (url.pathname === "/qr.svg") {
      if (!href) {
        return new Response("Sandbox Simple Checkout Link ID is not configured", {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
        });
      }
      return new Response(renderSVG(href, { pixelSize: 8, ecc: "M", border: 2 }), {
        headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-store" },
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
