import assert from "node:assert/strict";
import test from "node:test";
import { SANDBOX_BUTTON_ACTION, buttonSnippet, readLinkId } from "../src/button.js";

test("button html posts a Link ID and does not include an API login or key", () => {
  const html = buttonSnippet("abc12345-demo");
  assert.equal(SANDBOX_BUTTON_ACTION, "https://scotest.authorize.net/payment/CatalogPayment.aspx");
  assert.match(html, /name="PrePage"/);
  assert.match(html, /target="_blank"/);
  assert.match(html, /<button type="submit"[^>]*>Buy Now!<\/button>/);
  assert.match(html, new RegExp(`action="${SANDBOX_BUTTON_ACTION}"`));
  assert.match(html, /name="LinkId" value="abc12345-demo"/);
  assert.equal(html.includes("x_login"), false);
  assert.equal(html.includes("x_tran_key"), false);
  assert.equal(html.includes("SIGNATURE"), false);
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
