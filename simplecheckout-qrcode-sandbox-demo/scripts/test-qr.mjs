import assert from "node:assert/strict";
import test from "node:test";
import { renderSVG } from "../src/vendor/uqr.mjs";
import { paymentUrl, readLinkId } from "../src/link.js";

test("the QR image is drawn locally from the sandbox payment link", () => {
  const href = paymentUrl("abc12345-demo");
  assert.equal(readLinkId("abc12345-demo"), "abc12345-demo");
  const svg = renderSVG(href, { pixelSize: 8, ecc: "M", border: 2 });
  assert.match(svg, /^<svg /);
  assert.equal(svg.includes("abc12345-demo"), false);
  assert.equal(svg.includes("x_login"), false);
});

test("the catalog card is one fixed-price item with no tax or freight of its own", async () => {
  const { catalogItem } = await import("../src/catalog.js");
  const item = catalogItem({});
  assert.equal(item.merchant, "Harbor and Co.");
  assert.equal(item.name, "Field notes, set of 3");
  assert.equal(item.price, "");
  assert.equal("tax" in item || "freight" in item || "shipping" in item, false);
  assert.equal(catalogItem({ ANET_SIMPLE_CHECKOUT_ITEM_PRICE: "24.00" }).price, "24.00");
  assert.equal(catalogItem({ ANET_SIMPLE_CHECKOUT_ITEM_PRICE: "$24" }).price, "");
});
