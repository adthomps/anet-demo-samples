#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="$root/.dev.vars"

echo "Enter Authorize.Net sandbox values for this folder only."
echo "Values are written to .dev.vars and are not printed."

read -r -p "Sandbox API Login ID: " login
read -r -s -p "Sandbox Transaction Key: " transaction_key
echo
read -r -p "Sandbox customer profile ID: " profile_id

login="$(printf '%s' "$login" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
transaction_key="$(printf '%s' "$transaction_key" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
profile_id="$(printf '%s' "$profile_id" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"

if [[ -z "$login" || -z "$transaction_key" || -z "$profile_id" ]]; then
  echo "API Login ID, Transaction Key, and customer profile ID are required." >&2
  exit 1
fi

umask 077
cat > "$target" <<EOF
# Local sandbox secrets. Do not commit this file.
ANET_API_LOGIN_ID="$login"
ANET_TRANSACTION_KEY="$transaction_key"
ANET_CUSTOMER_PROFILE_ID="$profile_id"
EOF

echo "Wrote .dev.vars. The secret values were not displayed."