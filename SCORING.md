# Scoring the MCP scanner

Each demo folder has `expected-findings.json`: the Authorize.Net product the scanner should name, any CIM or ARB companion, the notes it must raise, and any follow-on fields the gathered excerpts must show. AIM is the name-value `transact.dll` API. ANET API is XML or JSON `createTransactionRequest`. SOAP is for ARB and CIM. Accept Customer is named Accept Customer, keeps CIM, and locks to TMS REST manage with no charge. A later VAS replacement is JWT only.

`mcp/test_samples.py` scores the scanner against these files. Copy it into the MCP repo's `tests/` folder (or run it from there) and point it at this checkout:

```bash
ANET_SAMPLES_DIR=/path/to/anet-demo-samples python -m unittest tests.test_samples -v
```

With the MCP 0.8.0 scanner that names AIM for `transact.dll`, ANET API for XML or JSON `createTransactionRequest`, and Accept Customer for `getHostedProfilePageRequest`, all 59 checks pass. `KNOWN_GAPS` in the test is empty. SOAP stays on ARB and CIM. AIM, ANET API, Accept.js, and Accept Hosted scoring also checks that gathered excerpts show capture, refund, and void. JWT form, locale, origin, checkout layout, and Simple Checkout amount mode stay unanswered unless the scan shows them or the user answers.

Each demo now has merchant shop pages. Score the payment method from the Worker, form posts, script URLs, and the field names in `expected-findings.json`, not from the catalog chrome.

Not covered yet: ARB, Silent Post, Relay Response, eCheck, Apple Pay / Google Pay, and ISV plugins such as WooCommerce.

Before any push, run `npm run check:secrets`. `.dev.vars` files never belong here.
