import assert from "node:assert/strict";
import test from "node:test";
import { linkSnippet, paymentUrl, readLinkId, SANDBOX_PAYMENT_PAGE } from "../src/link.js";

test("the payment link is the sandbox catalog page for this Link ID", () => {
  const href = paymentUrl("abc12345-demo");
  assert.equal(href, `${SANDBOX_PAYMENT_PAGE}?LinkId=abc12345-demo`);
  const html = linkSnippet(href);
  assert.equal(html.includes(`href="${href}"`), true);
  assert.match(html, /target="_blank"/);
  assert.equal(html.includes("x_login"), false);
  assert.equal(html.includes("LinkId") && html.includes("<form"), false);
});

test("a short link id is rejected", () => {
  assert.equal(readLinkId("short"), "");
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
