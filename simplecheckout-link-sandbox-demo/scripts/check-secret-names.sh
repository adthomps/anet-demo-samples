#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="$root/.dev.vars"

if [[ ! -f "$target" ]]; then
  echo ".dev.vars is missing."
  exit 1
fi

if grep -Eq '^ANET_SIMPLE_CHECKOUT_LINK_ID="?[^"[:space:]]' "$target"; then
  echo "ANET_SIMPLE_CHECKOUT_LINK_ID is set."
else
  echo "ANET_SIMPLE_CHECKOUT_LINK_ID is missing."
  exit 1
fi
