# Accept Hosted sandbox demo

Accept Hosted runs **locally**, with one extra flag. Wrangler serves this page on your machine. The Worker calls `getHostedPaymentPageRequest` on `https://apitest.authorize.net/xml/v1/request.api` and the page posts the token into an iframe at `https://test.authorize.net/payment/payment`.

Authorize.Net requires the iframe communicator page to be **https**. Use the local HTTPS command below and accept the browser certificate warning. No deploy is required.

## The order

The page is Harbor and Co. taking one wholesale order, the same one as SIM, DPM, and Avery's account page: Avery Nguyen, orders@example.com, Harbor and Co. receiving, 18 Pier Street, Seattle WA 98101. Field notes 3 × 8.00 and kraft mailers 1 × 6.50 come to 30.50, tax at 8% is 2.44, freight is 5.00, and the total is **37.94 USD** with an invoice that starts with `HC`. The form token request carries the same order, line items, tax, freight, and address, so the hosted form opens filled in. `hostedPaymentButtonOptions` sets the form's button to **Pay 37.94** and `hostedPaymentOrderOptions` shows the Harbor and Co. order on the form. The order lives in `src/order.js`, which is a copy in each folder so this demo runs on its own. `DEMO_AMOUNT` is no longer used. `npm test` checks the total and the request sent to the gateway with a stubbed network call.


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

4. Start the local server with HTTPS:

```powershell
npx wrangler dev --local-protocol https
```

5. Open the `https://localhost` or `https://127.0.0.1` URL Wrangler prints (usually port `8787`). Accept the certificate warning. If port `8787` is taken, stop the other demo or add `--port 8788`.
6. Open `/api/health` on that same origin. `secretsConfigured` must be `true`.
7. Choose **Continue to secure payment**. The Authorize.Net payment form loads in the iframe below the order. Complete it with a sandbox test card and choose **Pay 37.94** in the form.
8. The page shows a paid line with the invoice and transaction id. Confirm the sale in the sandbox merchant interface.

Plain `npx wrangler dev` (http) can still request a token, but the hosted form's communicator will not accept an `http://` page. Use the HTTPS command for the full iframe.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then `npm install` and `npx wrangler dev --local-protocol https`.
