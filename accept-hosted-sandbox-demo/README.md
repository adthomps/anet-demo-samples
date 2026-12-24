# Accept Hosted sandbox demo

Accept Hosted runs **locally**, with one extra flag. Wrangler serves this page on your machine. The Worker calls `getHostedPaymentPageRequest` on `https://apitest.authorize.net/xml/v1/request.api` and the page posts the token into an iframe at `https://test.authorize.net/payment/payment`. Checkout can request `authCaptureTransaction` or `authOnlyTransaction`. The confirmation page can then send `priorAuthCaptureTransaction`, `refundTransaction`, or `voidTransaction`. This store never sees the full card number. A refund uses the last four digits from the hosted response when they are present, and asks for last four and expiration when they are not.

Authorize.Net requires the iframe communicator page to be **https**. Use the local HTTPS command below and accept the browser certificate warning. No deploy is required.

## The order

The site is a Harbor and Co. shop: catalog, product, cart, checkout, confirmation, and error pages. Add field notes × 3 and kraft mailers × 1 to match the recorded wholesale order at **37.94 USD**. The form token request carries the cart, line items, tax, freight, and address. `hostedPaymentButtonOptions` sets the form's button to **Pay** plus the cart total and `hostedPaymentOrderOptions` shows the Harbor and Co. order on the form. The catalog lives in `src/order.js`. `npm test` checks the default 37.94 request with a stubbed network call.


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
7. Add items to the cart, open **Checkout**, and choose **Continue to secure payment**. The Authorize.Net payment form loads in the iframe. Complete it with a sandbox test card.
8. An approved sale opens the confirmation page with the invoice and transaction id. Confirm the sale in the sandbox merchant interface.
9. Use **Authorize only** when you want a later **Capture**. After an approved sale, the confirmation page can **Refund** or **Void**. If the hosted response did not include the last four digits or expiration, enter them before **Refund**. Those follow-on calls stay on Authorize.Net sandbox.

Plain `npx wrangler dev` (http) can still request a token, but the hosted form's communicator will not accept an `http://` page. Use the HTTPS command for the full iframe.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then `npm install` and `npx wrangler dev --local-protocol https`.
