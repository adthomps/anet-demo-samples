# End-to-end local demo and test

This folder is outside the guidance MCP repository. Enter sandbox secrets only here.

Run this folder on the local machine. Complete the SIM sandbox sale, scan the folder with the guidance MCP, and stop at the open questions. A later Unified Checkout replacement is out of this notes pass.

A Cloudflare tunnel or a deployed `workers.dev` Worker is a testing aid when a later Unified Checkout page needs a public `https` origin. GitHub publish comes after the local test works.

Sandbox only. No production keys. No production charges. This MCP does not send a payment.

## Where each piece runs

| Piece | Where it runs |
| --- | --- |
| SIM page and fingerprint signing | Local `wrangler dev` |
| MCP scan and notes | Local Codex, Claude, Grok, or Cursor |
| Optional later Unified Checkout page | Local Worker, with an `https` origin |
| Optional `https` helper | Cloudflare Quick Tunnel, or this Worker on `workers.dev` |
| Sandbox payments | Authorize.Net sandbox for the current SIM sale |
| Portal proof | Authorize.Net sandbox merchant interface |

## 1. Prepare the local machine

1. Install the guidance MCP from the MCP repository docs.
2. Connect one current `anet-vas-smb-mcp` server. Call `get_guidance_identity` first and quote the JWT-only auth paragraph.
3. Enter the Authorize.Net sandbox API Login ID and Signature Key with `scripts/enter-sandbox-secrets.ps1` on Windows, or `scripts/enter-sandbox-secrets.sh` on Linux or macOS. The Signature Key is the hex string from **API Credentials & Keys**.
4. Confirm the secret names with `scripts/check-secret-names.ps1` or `scripts/check-secret-names.sh`. Do not print the values. Do not commit `.dev.vars`.
5. From this folder, run `npm install` and `npm test`.
6. Start `npx wrangler dev`.
7. Open `/api/health`. Pass: `secretsConfigured` is `true`.

Do not paste secret values into chat, the pull request, or the repository.

## 2. Run the SIM sandbox sale

1. Open the local page.
2. Choose **Continue to sandbox payment form**.
3. Complete the Authorize.Net hosted form with sandbox test payment data from the official testing material. Do not use a real card.
4. Confirm the approval in the Authorize.Net sandbox merchant interface.

The form posts to `https://test.authorize.net/gateway/transact.dll`. If Authorize.Net returns response code 99, generate a new form and check that the Signature Key is the current sandbox hex key.

## 3. Scan this folder

Open this folder in Codex, Claude, Grok, or Cursor. Ask the assistant to call the MCP tools in this order:

1. `get_guidance_identity`
2. `gather_anet_excerpts` for this folder only. Keep `scan_id`.
3. `write_discovery_report`
4. `map_anet_concept` with `SIM`
5. Ask the open questions and wait
6. `draft_move_plan`
7. Lookup tools the plan names
8. `get_code_template` with `uc_session` after language and `jwt_form` are answered
9. `draft_integration_blueprint` with focus `SIM`
10. `suggest_code_changes`
11. `check_replacement`

Do not start with `map_anet_concept`. Do not call `get_host_inventory`. Do not assume `shared_secret`. Do not use focus `payments`. Do not answer `jwt_form`, `locale`, `origin`, or `checkout_layout` from a sample.

Save notes as `mcp-replacement-notes.md`. The MCP does not rewrite this folder by itself. Do not paste secrets into the notes. Do not write the Unified Checkout replacement in this pass. Do not send a payment.

Prompt:

```text
Read this SIM folder. It is a sandbox Authorize.Net SIM Worker.
Call get_guidance_identity first and quote the JWT-only auth paragraph.
Then gather this folder only and keep scan_id.
Follow the current tool order. Ask the open questions and wait.
SIM locks to Unified Checkout. JWT only. HTTP Signature is out. There is no dual run.
Do not invent jwt_form, locale, origin, or checkout_layout.
Write notes only to mcp-replacement-notes.md.
Do not write the replacement. Do not send a payment.
```

Pass checks:

- Identity quotes JWT only and names the three JWT forms.
- SIM maps to Unified Checkout.
- Open questions stay open until answered.
- JWT is required. HTTP Signature is out.
- There is no dual run.

## 4. Later Unified Checkout origin

A later replacement needs an `https` origin that matches the page. `http://localhost` is not a valid Unified Checkout origin. Do not invent that origin in the notes.

## 5. Publish after the local test works

1. Push this folder to GitHub.
2. Connect the repository to Cloudflare Workers Builds.
3. Set the Workers Builds root directory to `sim-sandbox-demo`.
4. Deploy command: `npx wrangler deploy`.
5. Add the sandbox secrets on the Worker.
6. Confirm the deployed page runs the same checkout that already passed locally.

Keep this Worker separate from any Worker that serves Authorize.Net production traffic.
