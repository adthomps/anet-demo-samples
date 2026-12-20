# Simple Checkout QR code

Harbor and Co. draws a black-and-white QR image for this sandbox payment link:

`https://scotest.authorize.net/payment/CatalogPayment.aspx?LinkId=` plus the Link ID.

## Catalog card

The site is a Harbor and Co. shop and product page for one fixed-price item. The product page shows the QR code. The button, link, and QR code demos use the same card, copied into each folder as `src/catalog.js`, so each still runs on its own. The card is display only. Authorize.Net charges the price, shipping, and any tax saved on the item, and this demo never adds tax or freight of its own.

Set the card in `wrangler.jsonc` under `vars` so it matches the item:

- `ANET_SIMPLE_CHECKOUT_ITEM_NAME`, default `Field notes, set of 3`
- `ANET_SIMPLE_CHECKOUT_ITEM_DESCRIPTION`
- `ANET_SIMPLE_CHECKOUT_ITEM_PRICE`, two decimals with no currency sign, for example `24.00`. Leave it empty and the card says the price is shown at checkout.

**Your step in the sandbox Merchant Interface:** the live item is still "Dummy Product" at 25.00 plus 1.00 shipping. Under **Payments → Simple Checkout**, rename it to the Harbor and Co. item (for example "Field notes, set of 3") and set its price and shipping. The Link ID stays the same, so the button, link, and QR code all open that renamed item. Then set the same name and price in `wrangler.jsonc` in all three folders.


The image is generated in this Worker with the MIT library uqr 0.0.3, stored at `src/vendor/uqr.mjs`. The URL is not sent to a QR website. There is no API Login ID, Transaction Key, or Signature Key.

In the sandbox Merchant Interface: **Payments → Simple Checkout → the item → Copy Website Button HTML**. Copy the `LinkId` value from that snippet.

## Start

From this folder. Node.js 22.19 or newer. Use the Wrangler installed in this folder (`npm install`) so `npx wrangler` is 4.175 or newer.

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\enter-sandbox-secrets.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\check-secret-names.ps1
npm install
npx wrangler dev
```

Open the URL Wrangler prints. `GET /api/health` must show `linkIdConfigured: true`. The page shows `/qr.svg`. Scan it with a phone on the same network, or open the printed address. Pay with a sandbox test card and confirm the sale in the merchant interface.
