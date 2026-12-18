#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="$root/.dev.vars"

echo "Enter the sandbox Simple Checkout Link ID for this folder only."
echo "This is not an API Login ID or a key. The value is written to .dev.vars and is not printed."

read -r -p "Sandbox Simple Checkout Link ID: " link_id
link_id="$(printf '%s' "$link_id" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"

if [[ ! "$link_id" =~ ^[A-Za-z0-9-]{8,80}$ ]]; then
  echo "Link ID must be 8 to 80 letters, numbers, or hyphens." >&2
  exit 1
fi

umask 077
cat > "$target" <<EOF
# Local sandbox Simple Checkout button. Do not commit this file.
ANET_SIMPLE_CHECKOUT_LINK_ID="$link_id"
EOF

echo "Wrote .dev.vars. The Link ID was not displayed."
