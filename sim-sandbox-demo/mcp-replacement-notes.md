# SIM sandbox replacement notes

Notes only. This file does not change the Worker, and no payment was sent.

The current app is the `sim-sandbox-demo` Cloudflare Worker. It signs an Authorize.Net SIM form. The browser posts that form to the Authorize.Net sandbox hosted payment page. A later replacement locks to **Unified Checkout**. Authentication for that later replacement is **JWT only**. Ask which JWT form to use: P12 certificate, shared secret key pair, or REST Client SDK. No form is assumed. HTTP Signature is out. There is no dual run.

`.dev.vars` was not opened. No secret values are recorded here.

## Current checkout

`POST /api/sim-checkout` in `src/index.js` builds a hosted form. The browser posts that form to the gateway. The page does not collect card data.

Shown facts from this folder:

| Fact | What the code shows |
| --- | --- |
| Amount | Taken from the priced cart at checkout. Not a fixed demo amount. |
| Currency | `USD` (`x_currency_code`) |
| Country | `US` (`x_country`) |
| Language | `javascript` |
| Transaction type | `AUTH_CAPTURE` (`x_type`) |
| Email | Checkout collects email and sends `x_email` |
| Billing | Checkout collects billing name, street, city, state, and ZIP |
| Invoice | `x_invoice_num` is an order invoice number |

Needed to start, and still unanswered:

- `jwt_form`
- `locale`
- `origin`
- `checkout_layout`

Do not fill those from a sample, a usual option, or silence. Do not copy a demo amount, origin, locale, or sample merchant value into a replacement.

## Auth

JWT only. Ask which form. The three forms stay available: P12 certificate, shared secret key pair, and REST Client SDK. `shared_secret` is a JWT form. It is not assumed.

HTTP Signature is out. Do not sign a later VAS call with the Authorize.Net Signature Key.

## Destination

SIM locks to Unified Checkout. Flex only when Unified Checkout cannot do the job shown in the code. This folder does not show that case.

A later session call, after the open questions are answered, is `POST /uc/v1/sessions` on the VAS SMB Sandbox host. This note does not write that replacement and does not send the request.

## Hosts stay separate

| System | Host | Use |
| --- | --- | --- |
| Authorize.Net sandbox | `https://test.authorize.net/gateway/transact.dll` | Current SIM form `action` only. |
| VAS SMB Sandbox | `https://apitest.visaacceptance.com` | Later Unified Checkout session, after the open questions are answered. |
| VAS SMB Production | `https://api.visaacceptance.com` | Out of scope for this sandbox demo. |

Do not point the SIM gateway at a VAS host. Do not post a Unified Checkout session to `test.authorize.net`.

## Not in this pass

- No Unified Checkout implementation
- No payment, capture, refund, or void
- No answered `jwt_form`, `locale`, `origin`, or `checkout_layout`
- No dual run that keeps the SIM form beside Unified Checkout
