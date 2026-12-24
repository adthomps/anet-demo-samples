# Authorize.Net sandbox function demos

Each folder is one product and **runs locally**. `npx wrangler dev` serves the page on this machine. Nothing has to be deployed. The Worker (or the browser, for SIM and DPM) then calls Authorize.Net **sandbox** hosts over the internet. Use a sandbox merchant account and sandbox test cards only.

## One merchant, one order

Every demo is Harbor and Co. Each folder is still its own payment method with its own Worker, `.dev.vars`, and Wrangler project, so any one function can be recorded alone. The order and page styling are copied into each folder, not shared.

- **The wholesale shop** (SIM, DPM, AIM, ANET API, Accept.js, Accept Hosted): Harbor and Co. catalog, cart, checkout, confirmation, and error pages. The default recorded cart is still Avery Nguyen, orders@example.com, Harbor and Co. receiving, 18 Pier Street, Seattle WA 98101. Field notes 3 × 8.00 and kraft mailers 1 × 6.50 = 30.50, tax 8% = 2.44, freight 5.00, **total 37.94 USD**, invoice starting `HC`. `/api/order` still returns that default cart so existing tests stay stable. A shopper cart is priced on the server from `src/order.js`.
- **Avery's account** (Accept Customer): saved cards and shipping for the same customer. The 37.94 order is shown as already paid and is not charged again.
- **The catalog item** (Simple Checkout button, link, QR code): a Harbor and Co. shop and product page for one fixed-price item. Authorize.Net charges the price and shipping saved on the item. Rename the sandbox item from "Dummy Product" in the Merchant Interface first. See each Simple Checkout README.

## Recording order

1. Wholesale checkout through SIM or DPM.
2. The same order through AIM, ANET API, Accept.js, and Accept Hosted.
3. Avery's account (Accept Customer).
4. The catalog button, link, and QR code, as the way a buyer pays without an account.

## Running

Run **one demo at a time**. Wrangler uses port `8787` unless you pass `--port`.

Node.js **22.19 or newer** is required (`node -v`). Wrangler 4.175 will refuse older 22.x builds. Open a new terminal if `node -v` still shows an older version after the Node upgrade.

| Folder | Local command | Then |
| --- | --- | --- |
| [sim-sandbox-demo](sim-sandbox-demo) | `npx wrangler dev` | Harbor and Co. wholesale checkout, then the hosted payment form. Total is 37.94 USD |
| [dpm-sandbox-demo](dpm-sandbox-demo) | `npx wrangler dev` | Same wholesale order. Card fields post from the browser to Authorize.Net |
| [simplecheckout-button-sandbox-demo](simplecheckout-button-sandbox-demo) | `npx wrangler dev` | Catalog card with the Simple Checkout button. Link ID only. No API login or key |
| [simplecheckout-link-sandbox-demo](simplecheckout-link-sandbox-demo) | `npx wrangler dev` | Same catalog card with the payment link `CatalogPayment.aspx?LinkId=` on `scotest.authorize.net` |
| [simplecheckout-qrcode-sandbox-demo](simplecheckout-qrcode-sandbox-demo) | `npx wrangler dev` | Same catalog card with a QR image of that payment link, drawn locally |
| [aim-sandbox-demo](aim-sandbox-demo) | `npx wrangler dev` | Same wholesale order. Enter a sandbox card and choose **Pay 37.94**; the Worker posts the AIM sale |
| [anet-api-sandbox-demo](anet-api-sandbox-demo) | `npx wrangler dev` | Same wholesale order. **Pay 37.94** sends JSON ANET API `createTransactionRequest` with line items, tax, and freight |
| [acceptjs-sandbox-demo](acceptjs-sandbox-demo) | `npx wrangler dev` | Same wholesale order. Accept.js tokenizes, then the Worker charges 37.94. Confirmation can capture, refund, or void |
| [accept-hosted-sandbox-demo](accept-hosted-sandbox-demo) | `npx wrangler dev --local-protocol https` | Same wholesale order in the hosted iframe, with a **Pay 37.94** button. Accept the local certificate warning. Confirmation can capture, refund, or void |
| [accept-customer-sandbox-demo](accept-customer-sandbox-demo) | `npx wrangler dev` | Harbor and Co. account page: saved cards and shipping. No charge. Needs `ANET_CUSTOMER_PROFILE_ID` |

Each folder has its own `.dev.vars`. The SIM file does not work in the other folders. Signature Key demos and Transaction Key demos use different values from **API Credentials & Keys**.

| Folders | What the secret script asks for |
| --- | --- |
| SIM, DPM | API Login ID and Signature Key (hex) |
| AIM, ANET API, Accept Hosted | API Login ID and Transaction Key |
| Accept.js | API Login ID, Public Client Key, and Transaction Key |
| Accept Customer | API Login ID, Transaction Key, and an existing numeric customer profile ID |
| Simple Checkout button, link, and QR code | Simple Checkout Link ID only. No API login or key. The link and QR use `https://scotest.authorize.net/payment/CatalogPayment.aspx?LinkId=` |

SIM and DPM can send the shopper back to this machine. Leave that checkbox off unless you add this origin's `/receipt` and `/cancelled` URLs in the sandbox Merchant Interface under **Payments → Payment Settings → Transaction Response URLs → Receipt Page**. Simple Checkout return behavior is set on the item in the merchant interface.

Each folder's `README.md` has the health check and what to click.

Shared start, from that folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\enter-sandbox-secrets.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\check-secret-names.ps1
npm install
npx wrangler dev
```

Open the URL Wrangler prints, then open `/api/health` on that same origin. API demos must show `secretsConfigured: true`. The Simple Checkout demos must show `linkIdConfigured: true`. Do not commit `.dev.vars`.

## Using these as MCP test samples

The folder doubles as a test set for the ANET to VAS SMB MCP scanner.

- Each demo has `expected-findings.json`: the Authorize.Net product the scanner should name, CIM or ARB companions, and the notes it must raise, such as refunds staying on Authorize.Net. AIM is `transact.dll`. ANET API is XML or JSON `createTransactionRequest`. SOAP is for ARB and CIM. Accept Customer is named Accept Customer, keeps CIM, and locks to TMS REST manage with no charge. A later VAS replacement is JWT only: P12 certificate, shared secret key pair, or REST Client SDK. Ask which form. HTTP Signature is out.
- `npm test` at this level runs every demo's own tests, one folder at a time. Nothing is installed or shared between folders.
- `npm run check:secrets` lists any local `.dev.vars` (they stay out of Git) and fails if a credential value appears in a file that would be shared.
- `npm run pack` builds a clean copy in `dist/anet-demos/` with no `.dev.vars`, `node_modules`, `.wrangler`, or archives, writes `MANIFEST.json` with each file's SHA-256, and runs the secret check on the copy. That copy is what goes to GitHub.

Scan each folder on its own. The shop pages are merchant HTML. The method lives in the Worker, form posts, script URLs, and field names listed in that folder's `expected-findings.json`. AIM, ANET API, Accept.js, and Accept Hosted also show follow-on capture, refund, and void on Authorize.Net. The MCP still asks for JWT form, locale, origin, checkout layout, and Simple Checkout amount mode unless the scan shows those facts or the user answers them. A sample value is not an answer.

Not covered yet: ARB, Silent Post, Relay Response, eCheck, Apple Pay / Google Pay, and ISV plugins (for example WooCommerce). Add a small demo for each before scoring those findings.
