$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root ".dev.vars"

Write-Host "Enter the sandbox Simple Checkout Link ID for this folder only."
Write-Host "This is not an API Login ID or a key. The value is written to .dev.vars and is not printed."

$linkId = Read-Host "Sandbox Simple Checkout Link ID"
$linkId = $linkId.Trim()
if ($linkId -notmatch '^[A-Za-z0-9-]{8,80}$') {
    throw "Link ID must be 8 to 80 letters, numbers, or hyphens."
}

$lines = @(
    "# Local sandbox Simple Checkout button. Do not commit this file.",
    "ANET_SIMPLE_CHECKOUT_LINK_ID=`"$linkId`""
)
Set-Content -Path $target -Value $lines -Encoding utf8
Write-Host "Wrote .dev.vars. The Link ID was not displayed."
