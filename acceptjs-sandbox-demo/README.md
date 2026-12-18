# Accept.js sandbox demo

Accept.js runs **locally**. Wrangler serves this page on your machine. The page loads `https://jstest.authorize.net/v1/Accept.js`, tokenizes the card in the browser, and sends only opaque data to the local Worker. The Worker charges that token at `https://apitest.authorize.net/xml/v1/request.api`. The Worker never receives the card number. No deploy is required.

## The order

The page is Harbor and Co. taking one wholesale order, the same one as SIM, DPM, and Avery's account page: Avery Nguyen, orders@example.com, Harbor and Co. receiving, 18 Pier Street, Seattle WA 98101. Field notes 3 × 8.00 and kraft mailers 1 × 6.50 come to 30.50, tax at 8% is 2.44, freight is 5.00, and the total is **37.94 USD** with an invoice that starts with `HC`. The Worker charges the token with `order.invoiceNumber`, `lineItems`, `tax`, `shipping`, `customer`, `billTo`, and `shipTo`. The order lives in `src/order.js`, which is a copy in each folder so this demo runs on its own. `DEMO_AMOUNT` is no longer used. `npm test` checks the total and the request sent to the gateway with a stubbed network call.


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
7. Enter an Authorize.Net sandbox test card, expiration `MM/YY`, and card code, then choose **Pay 37.94**.
8. The page shows a paid line with the invoice and transaction id, and `responseCode` and `transId` under **Gateway response**. `responseCode` `1` is approved. Confirm it in the sandbox merchant interface.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then the same `npm install` and `npx wrangler dev`.
