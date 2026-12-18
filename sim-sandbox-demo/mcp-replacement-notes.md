# SIM sandbox → Unified Checkout replacement notes

Notes only. This file does not change the Worker, and no payment was sent.

The current app is a Cloudflare Worker (`sim-unified-checkout-demo`) that signs an Authorize.Net SIM form and lets the browser post it to the Authorize.Net sandbox hosted payment page. The replacement target is **Unified Checkout** on **VAS SMB sandbox**, with the server using the **REST shared secret** (HTTP Signature) to mint a capture-context JWT. The browser receives only that session JWT.

`.dev.vars` was not opened. No secret values are recorded here.

## Current checkout

`POST /api/sim-checkout` in `src/index.js` builds a hosted form. The browser in `public/index.html` posts that form to the gateway. The page does not collect card data.

| Piece | Current value |
| --- | --- |
| Worker route | `POST /api/sim-checkout` |
| Health route | `GET /api/health` |
| Amount | `DEMO_AMOUNT`, default `1.00` (page label is USD) |
| Gateway var | `SIM_GATEWAY_URL` |
| Allowed gateway | `https://test.authorize.net/gateway/transact.dll` |
| Form `action` | That same Authorize.Net sandbox URL |
| Auth material | `ANET_API_LOGIN_ID`, `ANET_SIGNATURE_KEY` (names only) |
| Fingerprint | `src/fingerprint.js`: hex-decode the Signature Key, HMAC-SHA-512 over `login^sequence^timestamp^amount^` |
| Relay | `x_relay_response=FALSE`. There is no `x_relay_url` and no return handler. The page tells the shopper to confirm the sale in the Authorize.Net sandbox merchant interface. |

Signed form fields today:

- `x_login`
- `x_version` = `3.1`
- `x_show_form` = `PAYMENT_FORM`
- `x_method` = `CC`
- `x_type` = `AUTH_CAPTURE`
- `x_amount`
- `x_fp_sequence`
- `x_fp_timestamp`
- `x_fp_hash`
- `x_relay_response` = `FALSE`

`wrangler.jsonc` publishes only `DEMO_AMOUNT` and `SIM_GATEWAY_URL`. Secrets stay out of that file.

## MCP calls

Called on `anet-vas-smb-mcp`, in order:

| # | Call | Result |
| --- | --- | --- |
| 1 | `map_anet_concept` `SIM` | SIM/DPM lock to Unified Checkout or Flex. This demo stays on Unified Checkout. |
| 2 | `get_field_map` `SIM` | Field table below. |
| 3 | `get_integration_flow` `uc`, `sandbox` | Flow `uc_capture_complete` on `https://apitest.visaacceptance.com`. |
| 4 | `get_auth_guidance` `shared_secret` | Rejected. Accepted modes: `http_signature`, `jwt`, `oauth`, `partner_solution_key`, `overview`, `both`. |
| 5 | `get_host_inventory` | Not on this server. |
| 6 | `get_response_code_guide` | Not on this server. |
| 7 | `get_api_sample` `uc_session`, `sandbox` | Placeholder `POST /uc/v1/sessions` sample. |
| 8 | `draft_integration_blueprint` hosted, sandbox, `shared_secret`, payments, `modify_existing` | Rejected. Accepted auth modes: `jwt`, `http_signature`, `both`. |
| 9 | `suggest_code_changes` hosted, `shared_secret`, node, `sim`, `modify_existing` | Rejected. Same auth modes. |

`shared_secret` is not a mode the live tools accept. The follow-up calls used `http_signature`, which this server titles **REST Shared Secret (HTTP Signature)**:

- `get_auth_guidance` `http_signature`
- `draft_integration_blueprint` hosted, sandbox, `http_signature`, payments, `modify_existing` → blueprint `hosted_sim_dpm_to_uc_flex`
- `suggest_code_changes` hosted, `http_signature`, payments, node, `sim`, `modify_existing`

Merchant JWT (P12) was not selected. HTTP Signature here is the sandbox shared-secret path. The capture-context **session JWT** is the browser credential Unified Checkout accepts. It is not the merchant signing key, and it is not the Authorize.Net Signature Key.

`get_host_inventory` and `get_response_code_guide` are absent, so this note does not add a host catalog or a payment response-code table. Hosts below are only the Authorize.Net URL in this repo and the Visa Acceptance hosts named by the successful tools.

## Hosts stay separate

| System | Host | Use |
| --- | --- | --- |
| Authorize.Net sandbox | `https://test.authorize.net/gateway/transact.dll` | Current SIM form `action` only. |
| Visa Acceptance sandbox / CAS | `https://apitest.visaacceptance.com` | Unified Checkout session and any later VAS call for this demo. HTTP Signature `host` header: `apitest.visaacceptance.com`. |
| Visa Acceptance production | `https://api.visaacceptance.com` | Out of scope for this sandbox demo. Named only so it is not mixed in. |

Do not point `SIM_GATEWAY_URL` at a Visa Acceptance host. Do not post `POST /uc/v1/sessions` to `test.authorize.net`. Do not put `test.authorize.net` in `targetOrigins`. One request uses one system.

Visa Acceptance paths named by the tools, all on `https://apitest.visaacceptance.com` for this demo:

- `POST /uc/v1/sessions` — create the capture context. This is the SIM replacement.
- `GET /flex/v2/public-keys/{kid}` — verify a transient-token JWT if the server completes payment later.
- `POST /pts/v2/payments` — only if Unified Checkout did not auto-complete capture. Body shape was not requested and is not invented here.

No other Visa Acceptance URL was returned. Do not add script CDN hosts, webhook endpoints, or capture-context response fields that these calls did not name. The flow says the browser loads `clientLibrary` from the session; the session sample says the body is a capture-context JWT string. The library URL has to come from that sandbox session response when the replacement is built.

## Field replacement

| SIM field in this demo | Unified Checkout replacement |
| --- | --- |
| Form POST to `https://test.authorize.net/gateway/transact.dll` | Server `POST https://apitest.visaacceptance.com/uc/v1/sessions`, then `VAS.UnifiedCheckout(sessionJWT)` in the browser. |
| `x_login` | Retired. Merchant ID goes on server headers (`v-c-merchant-id`), never in the browser form. |
| `x_fp_hash`, `x_fp_sequence`, `x_fp_timestamp`, Signature Key HMAC-SHA-512 | Retired. Do not recompute the SIM fingerprint. Server signs the session call with HTTP Signature (HmacSHA256) over `host`, `v-c-date`, `request-target`, `digest`, and `v-c-merchant-id`. |
| `x_amount` (`DEMO_AMOUNT`, `1.00`) | `data.orderInformation.amountDetails.totalAmount`. String amount. Keep `1.00` for this demo. The sample's `21.00` is a placeholder, not this checkout's amount. |
| Currency (page says USD; the SIM payload does not send `x_currency_code`) | `data.orderInformation.amountDetails.currency` = `USD`. |
| `x_version`, `x_show_form`, `x_method`, `x_type` | Retired with the SIM form. No replacement field was named. `x_type=AUTH_CAPTURE` means the later build must follow the flow's completion rule: use the Unified Checkout result when capture is auto-completed; otherwise the server calls `POST /pts/v2/payments` with `tokenInformation.transientTokenJwt`. |
| `x_relay_response=FALSE` | There is no relay page to port. Add a return route on this Worker and confirm with a server lookup of the VAS payment id. A browser redirect is not proof of capture. Webhooks (`unifiedCheckout`, `uc.orders.transactionresults`) stay optional unless fulfillment cannot wait for the shopper to return. |

`x_invoice_num` / `x_po_num` and DPM card fields are not present in this demo. Do not add them.

## Sandbox session shape

From `get_api_sample` `uc_session` / `sandbox`. Placeholders only. This MCP call does not send the request.

`POST https://apitest.visaacceptance.com/uc/v1/sessions`

```json
{
  "targetOrigins": [
    "https://merchant.example"
  ],
  "country": "US",
  "locale": "en_US",
  "data": {
    "orderInformation": {
      "amountDetails": {
        "totalAmount": "21.00",
        "currency": "USD"
      }
    }
  }
}
```

When this demo is built, replace the placeholder amount with `DEMO_AMOUNT` (`1.00`) and replace `https://merchant.example` with the https origin of this Worker's own page. `country` `US` and `locale` `en_US` match this English USD page. The response body is a capture-context JWT string, not card data. Pass that JWT to `VAS.UnifiedCheckout`. If the session is stale, mint a new one. The transient token from submit expires in about 15 minutes.

Required session inputs named by the flow: `targetOrigins` (https), `country`, `locale`, `data.orderInformation.amountDetails.totalAmount`, and `currency`.

## Auth to use

REST – Shared Secret key, HTTP Signature, server only.

- Env names: `VAS_SMB_MERCHANT_ID`, `VAS_SMB_API_KEY_ID`, `VAS_SMB_SECRET_KEY`, `VAS_SMB_RUN_ENVIRONMENT=https://apitest.visaacceptance.com`
- Algorithm: `HmacSHA256`
- Decode the Base64 shared secret before HMAC
- POST headers: `host`, `v-c-date`, `digest`, `v-c-merchant-id`, `signature`
- Signed headers for POST: `host v-c-date request-target digest v-c-merchant-id`
- `v-c-date` is RFC 1123 GMT, within about 5 minutes of UTC
- Digest: `SHA-256=` + Base64(SHA-256 of the exact body bytes)
- Sandbox host header: `host: apitest.visaacceptance.com`

Do not reuse `ANET_API_LOGIN_ID` or `ANET_SIGNATURE_KEY` as these values. The SIM key is hex HMAC-SHA-512 material. The VAS secret is a Base64 shared secret for HmacSHA256. Do not log either secret. Do not put the shared secret, the P12, or the session-signing key in `public/index.html`.

HTTP Signature is accepted for this sandbox POC. The auth guidance says to plan a merchant JWT (P12) migration by September 2026. That migration is not part of this mapping.

Auth 401 causes named by the tool (these are signature failures, not a payment response-code guide):

- Clock skew beyond about 5 minutes
- Digest computed on different bytes than the body that was sent
- Signed host does not match the URL host
- `request-target` path mismatch or trailing slash
- Mixing `Date` and `v-c-date`
- Shared secret not Base64-decoded
- Sandbox key used against the production host, or the reverse

## Later code changes (do not build now)

Modify the existing Worker. Keep the SIM path until a sandbox Unified Checkout path is proven. Suggested split from the tools: leave `POST /api/sim-checkout` and the sandbox SIM gateway check in place, and add a Worker route `POST /checkout/session` that creates the Unified Checkout context. That route is this app's route. The Visa Acceptance call inside it is `POST /uc/v1/sessions`.

| File | Later change |
| --- | --- |
| `src/index.js` | Keep the SIM checkout behind the current dual-run path. Add a server-only session call to `https://apitest.visaacceptance.com/uc/v1/sessions`. Return the capture-context JWT. Do not return the shared secret. |
| `src/fingerprint.js` | Leave it on the SIM path only. Do not use it to sign Visa Acceptance requests. |
| `public/index.html` | Stop building the hidden SIM form for the new path. Load the client library from the session and call `VAS.UnifiedCheckout(sessionJWT)`. The button must not post to `test.authorize.net` on the Unified Checkout path. |
| `wrangler.jsonc` | Keep `DEMO_AMOUNT`. Keep `SIM_GATEWAY_URL` on the Authorize.Net sandbox URL for the old path. Add the VAS sandbox base URL as a non-secret var. Do not put `VAS_SMB_SECRET_KEY` or the other secrets in `vars`. |

Node signing note from `suggest_code_changes`: one server helper should set `v-c-date`, `Digest`, `host`, `v-c-merchant-id`, and `Signature`. The browser bundle never sees the secret.

The hosted suggestion list also mentions Pay by Link and Invoicing. This repo is SIM only. Those products are out of this replacement.

## Not in this pass

- No Unified Checkout implementation
- No payment, capture, refund, or void
- No response-code table (`get_response_code_guide` is not on this server)
- No host beyond the three rows above (`get_host_inventory` is not on this server)
- No `POST /pts/v2/payments` body (sample was not requested)
- No production host, production keys, or merchant JWT / P12
