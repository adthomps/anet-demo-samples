# Simple Checkout button

Harbor and Co. shows the Website Button HTML from sandbox Simple Checkout. The form is named `PrePage`, posts `LinkId` to `https://scotest.authorize.net/payment/CatalogPayment.aspx`, and opens in a new tab. There is no API Login ID, Transaction Key, or Signature Key.

## Catalog card

The site is a Harbor and Co. shop and product page for one fixed-price item. The product page shows the Buy Now! button. The button, link, and QR code demos use the same card, copied into each folder as `src/catalog.js`, so each still runs on its own. The card is display only. Authorize.Net charges the price, shipping, and any tax saved on the item, and this demo never adds tax or freight of its own.

Set the card in `wrangler.jsonc` under `vars` so it matches the item:

- `ANET_SIMPLE_CHECKOUT_ITEM_NAME`, default `Field notes, set of 3`
- `ANET_SIMPLE_CHECKOUT_ITEM_DESCRIPTION`
- `ANET_SIMPLE_CHECKOUT_ITEM_PRICE`, two decimals with no currency sign, for example `24.00`. Leave it empty and the card says the price is shown at checkout.

**Your step in the sandbox Merchant Interface:** the live item is still "Dummy Product" at 25.00 plus 1.00 shipping. Under **Payments → Simple Checkout**, rename it to the Harbor and Co. item (for example "Field notes, set of 3") and set its price and shipping. The Link ID stays the same, so the button, link, and QR code all open that renamed item. Then set the same name and price in `wrangler.jsonc` in all three folders.


In the sandbox Merchant Interface: **Payments → Simple Checkout → the item → Copy Website Button HTML**. Copy the `LinkId` value from that snippet.

## Start

From this folder. Node.js 22.19 or newer.

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\enter-sandbox-secrets.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\check-secret-names.ps1
npm install
npx wrangler dev
```

Open the URL Wrangler prints. `GET /api/health` must show `linkIdConfigured: true`. Open the featured item and choose **Buy Now!**. The price is the one saved on that Simple Checkout item. Pay with a sandbox test card and confirm the sale in the merchant interface.

The redirect after payment is the one configured on the button, not a URL from this page.
