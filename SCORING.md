# Scoring the MCP scanner

Each demo folder has `expected-findings.json`: the Authorize.Net product the scanner should name, any CIM or ARB companion, and the notes it must raise. AIM is the name-value `transact.dll` API. ANET API is XML or JSON `createTransactionRequest`. SOAP is for ARB and CIM.

`mcp/test_samples.py` scores the scanner against these files. Copy it into the MCP repo's `tests/` folder (or run it from there) and point it at this checkout:

```bash
ANET_SAMPLES_DIR=/path/to/anet-demo-samples python -m unittest tests.test_samples -v
```

Baseline on 2026-12-18 (MCP main at 4d7f5fb): 36 of 41 checks pass. The five wrong products are listed in `KNOWN_GAPS` in the test:

| Sample | Expected | Scanner says |
| --- | --- | --- |
| sim-sandbox-demo | SIM | DPM |
| aim-sandbox-demo | AIM | DPM |
| anet-api-sandbox-demo | ANET API | DPM |
| accept-customer-sandbox-demo | CIM companion, not Invoicing | Invoicing |
| simplecheckout-button-sandbox-demo | Simple Checkout | AIM |

Each demo now has merchant shop pages. Score the payment method from the Worker, form posts, script URLs, and the field names in `expected-findings.json`, not from the catalog chrome.

Not covered yet: ARB, Silent Post, Relay Response, eCheck, Apple Pay / Google Pay, and ISV plugins such as WooCommerce.

Before any push, run `npm run check:secrets`. `.dev.vars` files never belong here.
