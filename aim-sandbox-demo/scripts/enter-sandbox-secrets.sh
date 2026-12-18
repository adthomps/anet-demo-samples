#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="$root/.dev.vars"

echo "Enter Authorize.Net sandbox values for this folder only."
echo "Values are written to .dev.vars and are not printed."

read -r -p "Sandbox API Login ID: " login
read -r -s -p "Sandbox Transaction Key: " transaction_key
echo

login="$(printf '%s' "$login" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
transaction_key="$(printf '%s' "$transaction_key" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"

if [[ -z "$login" || -z "$transaction_key" ]]; then
  echo "Both the API Login ID and the Transaction Key are required." >&2
  exit 1
fi

umask 077
cat > "$target" <<EOF
# Local sandbox secrets. Do not commit this file.
ANET_API_LOGIN_ID="$login"
ANET_TRANSACTION_KEY="$transaction_key"
EOF

echo "Wrote .dev.vars. The secret values were not displayed."