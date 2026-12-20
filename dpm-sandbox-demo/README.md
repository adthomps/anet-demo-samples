# DPM sandbox demo

Direct Post runs **locally**. Wrangler serves this page on your machine. You type the card here. The browser posts the card fields and the signed fingerprint straight to `https://test.authorize.net/gateway/transact.dll`. The Worker never receives the card. No deploy is required.

Secrets, from the sandbox Merchant Interface **API Credentials & Keys**:

- `ANET_API_LOGIN_ID` — API Login ID
- `ANET_SIGNATURE_KEY` — Signature Key (hex). The prompt does not echo it.

Do not paste secrets into chat or commit `.dev.vars`.

## Start

From this folder, in PowerShell. Node.js 22.19 or newer (`node -v`).

1. Enter the two sandbox values:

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
6. Open `/api/health` on that same origin. `secretsConfigured` must be `true` and `gateway` must be `https://test.authorize.net/gateway/transact.dll`.
7. The site is the same Harbor and Co. shop as the SIM demo. Add field notes × 3 and kraft mailers × 1 for the recorded **37.94** USD cart. On checkout, enter a sandbox test card, expiration `MMYY`, and card code, then choose **Pay now**. The card posts from the browser to Authorize.Net with the signed order fields.
8. Authorize.Net shows its receipt. Confirm the sale in the sandbox merchant interface.

Leave **Return the shopper to this store** unchecked unless `/receipt` and `/cancelled` are on the sandbox Receipt Link list.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then the same `npm install` and `npx wrangler dev`.
