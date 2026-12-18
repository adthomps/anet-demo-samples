$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root ".dev.vars"

Write-Host "Enter Authorize.Net sandbox values for this folder only."
Write-Host "Values are written to .dev.vars and are not printed."

$login = Read-Host "Sandbox API Login ID"
$secureKey = Read-Host "Sandbox Transaction Key" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
try {
    $transactionKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}
$profileId = Read-Host "Sandbox customer profile ID"

if ([string]::IsNullOrWhiteSpace($login) -or [string]::IsNullOrWhiteSpace($transactionKey) -or [string]::IsNullOrWhiteSpace($profileId)) {
    throw "API Login ID, Transaction Key, and customer profile ID are required."
}

$lines = @(
    "# Local sandbox secrets. Do not commit this file.",
    "ANET_API_LOGIN_ID=`"$($login.Trim())`"",
    "ANET_TRANSACTION_KEY=`"$($transactionKey.Trim())`"",
    "ANET_CUSTOMER_PROFILE_ID=`"$($profileId.Trim())`""
)
Set-Content -Path $target -Value $lines -Encoding utf8
Write-Host "Wrote .dev.vars. The secret values were not displayed."