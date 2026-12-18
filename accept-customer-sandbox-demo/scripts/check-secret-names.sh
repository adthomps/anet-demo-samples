#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
target="$root/.dev.vars"

if [[ ! -f "$target" ]]; then
  echo ".dev.vars is missing."
  exit 1
fi

for required in ANET_API_LOGIN_ID ANET_TRANSACTION_KEY ANET_CUSTOMER_PROFILE_ID; do
  if grep -Eq "^${required}=\"?[^\"[:space:]]" "$target"; then
    echo "$required is set."
  else
    echo "$required is missing."
    exit 1
  fi
done