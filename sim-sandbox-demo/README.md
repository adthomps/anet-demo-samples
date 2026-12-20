# SIM sandbox test folder

This folder is the clean SIM test. Copy it onto the laptop, outside the guidance MCP repository, so sandbox secrets stay on the laptop and do not enter that repo. Laptop steps are in `LAPTOP.md`.

The Worker signs the SIM fingerprint with the sandbox Signature Key. The browser never receives that key. The form posts to `https://test.authorize.net/gateway/transact.dll`.

From **API Credentials & Keys**, the script stores:

- `ANET_API_LOGIN_ID` — API Login ID
- `ANET_SIGNATURE_KEY` — Signature Key, the hex string. This is not the Transaction Key.

Enter secrets only in this folder. Do not paste them into chat, the guidance repo, or a pull request.

## Enter the sandbox secrets

On Windows, from this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\enter-sandbox-secrets.ps1
```

The script writes `.dev.vars`. That file is ignored by git. The Signature Key prompt does not echo the value.

On Linux or macOS:

```bash
bash ./scripts/enter-sandbox-secrets.sh
```

Confirm the names are present without printing the values:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\check-secret-names.ps1
```

## Run the local SIM page

This demo runs on your machine. Wrangler serves the page locally. The signed form posts to the Authorize.Net sandbox. No deploy is required. Node.js 22.19 or newer is required (`node -v`).

From this folder:

1. Enter secrets with the script above, then confirm the names with `scripts\check-secret-names.ps1`.
2. Install dependencies if `node_modules` is missing: `npm install`
3. Start the local server:

```powershell
npx wrangler dev
```

4. Open the `http://localhost` or `http://127.0.0.1` URL Wrangler prints (usually port `8787`). If that port is already in use, stop the other demo or run `npx wrangler dev --port 8788`.
5. Open `/api/health` on that same origin. `secretsConfigured` must be `true`.
6. The site is a Harbor and Co. shop: catalog, cart, and checkout. Add field notes × 3 and kraft mailers × 1 for the recorded **37.94** USD cart, then continue to the hosted form and pay with an Authorize.Net sandbox test card.
7. Confirm the sale in the Authorize.Net sandbox merchant interface.

Leave **Return the shopper to this store** unchecked unless this origin's `/receipt` and `/cancelled` URLs are on the sandbox Receipt Link list. Checked, the form sets `x_receipt_link_method` to GET or POST. Unchecked, Authorize.Net shows its own receipt.

## MCP scan

Keep the guidance MCP repository separate. Point Codex, Claude, Grok, or Cursor at this folder and call `anet-vas-smb-mcp`. The MCP reads this folder. It does not need the secret values.

Later steps, including the Unified Checkout replacement, are in `RUNBOOK.md`.
