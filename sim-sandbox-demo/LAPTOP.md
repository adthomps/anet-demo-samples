# Run this demo on the laptop

Everything runs on the laptop except the Cloudflare `https` address Unified Checkout needs.

The laptop runs the SIM page, the MCP scan, the Unified Checkout replacement code, the sandbox tests, and the screen recording. Cloudflare is used only to give the local Unified Checkout page a public `https` origin.

## Laptop folder

Copy this folder onto the laptop, outside the guidance MCP repository. One place that stays separate is:

```text
C:\path\to\sim-sandbox-demo
```

The guidance MCP repository stays at:

```text
C:\path\to\APT ANET to VAS SMB MCP API
```

## What the laptop needs

- Node.js and npm
- Python 3.10 or newer, with the guidance MCP installed from `docs/run-and-test.md`
- Codex, Claude, Grok, or Cursor, with `anet-vas-smb-mcp` connected
- A browser
- The Authorize.Net sandbox account and the VAS SMB sandbox account

SIM needs no Cloudflare account. `npx wrangler dev` runs the SIM page on the laptop.

## Local SIM run

Open PowerShell in the laptop SIM folder:

```powershell
npm install
npm test
powershell -ExecutionPolicy Bypass -File .\scripts\enter-sandbox-secrets.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\check-secret-names.ps1
npx wrangler dev
```

Enter the sandbox API Login ID and Signature Key only in that local prompt. Do not paste them into chat.

Open the local URL Wrangler prints. Complete one SIM sandbox sale. Confirm it in the Authorize.Net sandbox merchant interface.

## Local MCP scan

In the chosen client, read this laptop folder and call the guidance MCP. The MCP runs from the guidance repository on the same laptop. Save the notes in this folder, then write the Unified Checkout replacement here.

## Cloudflare, only for Unified Checkout

Unified Checkout `targetOrigins` must be `https` and must match the page origin.

Keep the replacement running on the laptop and give that local page an `https` address:

```powershell
npx wrangler dev --tunnel
```

Use the printed `https://....trycloudflare.com` URL as the Unified Checkout origin. The Worker code and the sandbox secrets stay on the laptop. The tunnel URL changes if the tunnel restarts, so create a new session after a restart.

Deploy a Worker only if the recording needs a stable public URL.

## Local proof

Confirm the Unified Checkout approval and decline at `https://cte.acceptance.visa.com/`. Record the SIM sale, the MCP calls, the Unified Checkout sale, and the portals from the laptop.
