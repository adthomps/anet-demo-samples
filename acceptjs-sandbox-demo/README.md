# Accept.js sandbox demo

Accept.js runs **locally**. Wrangler serves this page on your machine. The page loads `https://jstest.authorize.net/v1/Accept.js`, tokenizes the card in the browser, and sends only opaque data to the local Worker. The Worker charges that token at `https://apitest.authorize.net/xml/v1/request.api`. Checkout can send `authCaptureTransaction` or `authOnlyTransaction`. The confirmation page can then send `priorAuthCaptureTransaction`, `refundTransaction`, or `voidTransaction`. The Worker never receives the card number. A refund uses the last four digits and expiration saved in the browser receipt. No deploy is required.

## The order

The site is a Harbor and Co. shop: catalog, product, cart, checkout, confirmation, and error pages. Add field notes × 3 and kraft mailers × 1 to match the recorded wholesale order. That cart is **37.94 USD**. The Worker charges the token with `order.invoiceNumber`, `lineItems`, `tax`, `shipping`, `customer`, `billTo`, and `shipTo`. The catalog lives in `src/order.js`. `npm test` checks the total and the request sent to the gateway with a stubbed network call.


Secrets, from the sandbox Merchant Interface **API Credentials & Keys**:

- `ANET_API_LOGIN_ID` — API Login ID
- `ANET_PUBLIC_CLIENT_KEY` — Public Client Key
- `ANET_TRANSACTION_KEY` — Transaction Key. The prompt does not echo it.

Do not paste secrets into chat or commit `.dev.vars`.

## Start

From this folder, in PowerShell. Node.js 22.19 or newer (`node -v`).

1. Enter the sandbox values:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\enter-sandbox-secrets.ps1
```

2. Confirm the names are set (values are not printed):

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check-secret-names.ps1
```

3. Install dependencies if `node_modules` is missing:

```powershell
npm install
```

4. Start the local server:

```powershell
npx wrangler dev
```

5. Open the URL Wrangler prints, usually `http://127.0.0.1:8787`. If port `8787` is taken, stop the other demo or run `npx wrangler dev --port 8788`.
6. Open `/api/health` on that same origin. `secretsConfigured` must be `true`.
7. Add items to the cart, open **Checkout**, enter an Authorize.Net sandbox test card, expiration `MM/YY`, and card code, then choose **Pay now**.
8. An approved sale opens the confirmation page with the invoice and transaction id. Confirm it in the sandbox merchant interface.
9. Use **Authorize only** when you want a later **Capture**. After an approved sale, the confirmation page can **Refund** or **Void**. Those follow-on calls stay on Authorize.Net sandbox.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then the same `npm install` and `npx wrangler dev`.
