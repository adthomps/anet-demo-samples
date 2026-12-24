# AIM sandbox demo

AIM runs **locally**. Wrangler serves this page on your machine. The page sends the card to the local Worker. The Worker posts a name-value `AUTH_CAPTURE` to `https://test.authorize.net/gateway/transact.dll` and shows the response code and transaction id. Checkout can also send `AUTH_ONLY`. The confirmation page can then `PRIOR_AUTH_CAPTURE`, `CREDIT`, or `VOID` that transaction id. AIM is that name-value API. The JSON `createTransactionRequest` demo is ANET API, not AIM. No deploy is required.

## The order

The site is a Harbor and Co. shop: catalog, product, cart, checkout, confirmation, and error pages. Add field notes × 3 and kraft mailers × 1 to match the recorded wholesale order for Avery Nguyen, orders@example.com, Harbor and Co. receiving, 18 Pier Street, Seattle WA 98101. That cart is 30.50, tax at 8% is 2.44, freight is 5.00, and the total is **37.94 USD** with an invoice that starts with `HC`. `/api/order` still returns that default cart. The Worker sends the line items (`x_line_item`), tax, freight, invoice, and the billing and shipping address with the sale. The catalog lives in `src/order.js`, copied into each folder so this demo runs on its own. `npm test` checks the total and the request sent to the gateway with a stubbed network call.


Secrets, from the sandbox Merchant Interface **API Credentials & Keys**:

- `ANET_API_LOGIN_ID` — API Login ID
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
7. Add items to the cart, open **Checkout**, enter an Authorize.Net sandbox test card, expiration `MMYY`, and card code, then choose **Pay now**.
8. An approved sale opens the confirmation page with the invoice and transaction id. A decline opens the checkout problem page. Confirm the sale in the sandbox merchant interface.
9. Use **Authorize only** when you want a later **Capture**. After an approved sale, the confirmation page can **Refund** or **Void**. Those follow-on calls stay on Authorize.Net sandbox.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then the same `npm install` and `npx wrangler dev`.
