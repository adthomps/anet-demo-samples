# Accept Customer sandbox demo

Accept Customer runs **locally**. Wrangler serves this page on your machine. The Worker calls `getHostedProfilePageRequest` and the browser posts the token to `https://test.authorize.net/customer/manage`. This demo does **not** charge a card. No deploy is required.

A scan should name **Accept Customer**, keep CIM as the companion, lock TMS REST manage, invent no charge, and wait for `jwt_form` and `cim_arb_manual_move_ack`.

You need a customer profile that already exists in the sandbox account. In the sandbox Merchant Interface, create a customer profile (Customer Information Manager) and copy its numeric profile ID.

Secrets:

- `ANET_API_LOGIN_ID` — API Login ID
- `ANET_TRANSACTION_KEY` — Transaction Key. The prompt does not echo it.
- `ANET_CUSTOMER_PROFILE_ID` — that existing sandbox profile ID

Do not paste secrets into chat or commit `.dev.vars`.

## Start

From this folder, in PowerShell. Node.js 22.19 or newer (`node -v`).

1. Enter the sandbox values, including the profile ID:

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
6. Open `/api/health` on that same origin. `secretsConfigured` and `customerProfileConfigured` must be `true`.
7. The page is the Harbor and Co. account for Avery Nguyen, with the recent paid order, saved cards, and shipping. **Review saved cards**, **Add a card**, and **Add a shipping address** each open the Authorize.Net hosted profile form. Saving a card uses test validation and does not capture the 37.94 USD order. Choose **Return to your account** on that form to come back.

Linux or macOS: `bash ./scripts/enter-sandbox-secrets.sh`, then `bash ./scripts/check-secret-names.sh`, then the same `npm install` and `npx wrangler dev`.
