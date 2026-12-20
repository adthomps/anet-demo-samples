"""Scores the inventory scanner against the Harbor and Co. demo samples.

Each sample folder carries expected-findings.json. This test gathers the
folder the same way the MCP does, runs inventory_anet_integration, and checks
the product, CIM/ARB companions, and the Authorize.Net refund note.

Known scanner gaps are listed in KNOWN_GAPS so the suite stays green while the
scanner is fixed. When a gap is fixed, its test fails until the entry is
removed, so the list cannot go stale.

Set ANET_SAMPLES_DIR to score another copy. Stdlib unittest. No network, no secrets.
"""

from __future__ import annotations

import json
import os
import re
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
if str(SRC) not in sys.path:
    sys.path.insert(0, str(SRC))

from anet_vas_smb_mcp.tools import InventoryToolHandler, SupervisedToolHandler  # noqa: E402

SAMPLES = Path(os.environ.get("ANET_SAMPLES_DIR", ROOT / "samples" / "anet-demos"))

# (sample, check) pairs the scanner gets wrong today, with the reason.
KNOWN_GAPS: dict[tuple[str, str], str] = {
    ("sim-sandbox-demo", "product"): "SIM docs and receipt fields read as DPM card-field evidence",
    ("aim-sandbox-demo", "product"): "server-side x_card_num to transact.dll reads as DPM",
    ("anet-api-sandbox-demo", "product"): "JSON createTransactionRequest is ANET API; scanner currently names AIM or DPM",
    ("accept-customer-sandbox-demo", "product"): "the word invoice makes it Invoicing",
    ("simplecheckout-button-sandbox-demo", "product"): "a test asserting x_tran_key is absent reads as AIM",
}


def sample_dirs() -> list[Path]:
    if not SAMPLES.is_dir():
        return []
    return sorted(p for p in SAMPLES.iterdir() if (p / "expected-findings.json").is_file())


def inventory(folder: Path) -> str:
    files, meta = SupervisedToolHandler().collect_excerpts(str(folder))
    if meta.get("error"):
        raise AssertionError(f"gather failed for {folder.name}: {meta.get('error')}")
    return InventoryToolHandler().inventory_anet_integration(files)


def score(folder: Path) -> dict[str, tuple[bool, str]]:
    expected = json.loads((folder / "expected-findings.json").read_text(encoding="utf-8"))["expected"]
    out = inventory(folder)
    found = re.search(r"Detected product: `([^`]+)`", out)
    product = found.group(1) if found else ""
    results: dict[str, tuple[bool, str]] = {}
    if expected.get("product"):
        results["product"] = (product == expected["product"], f"expected {expected['product']}, got {product}")
    for bad in expected.get("product_must_not_be", []):
        results["product"] = (product != bad, f"must not be {bad}, got {product}")
    for companion in ("CIM", "ARB"):
        want = companion in expected.get("companions", [])
        got = f"`{companion}` moves to" in out
        results[f"companion:{companion}"] = (want == got, f"expected {companion}={'yes' if want else 'no'}")
    if expected.get("anet_refund_note"):
        results["refund_note"] = ("refunded, voided, or captured on Authorize.Net" in out, "refund-on-ANET note missing")
    if expected.get("cim_arb_ack"):
        results["cim_arb_ack"] = ("official PCI-compliant data transfer" in out, "CIM/ARB data-transfer note missing")
    return results


@unittest.skipUnless(sample_dirs(), f"no samples at {SAMPLES}")
class SampleScoreTests(unittest.TestCase):
    def test_samples(self) -> None:
        rows = []
        for folder in sample_dirs():
            for check, (ok, why) in score(folder).items():
                gap = KNOWN_GAPS.get((folder.name, check))
                rows.append((folder.name, check, ok, gap))
                with self.subTest(sample=folder.name, check=check):
                    if gap:
                        self.assertFalse(ok, f"fixed: remove KNOWN_GAPS entry ({gap})")
                    else:
                        self.assertTrue(ok, why)
        passed = sum(1 for *_, ok, _ in rows if ok)
        print(f"\nsample score: {passed}/{len(rows)} checks pass, {len(KNOWN_GAPS)} known gaps", file=sys.stderr)


if __name__ == "__main__":
    unittest.main()
