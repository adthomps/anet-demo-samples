$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root ".dev.vars"

Write-Host "Enter Authorize.Net sandbox values for this folder only."
Write-Host "Values are written to .dev.vars and are not printed."

$login = Read-Host "Sandbox API Login ID"
$publicKey = Read-Host "Sandbox Public Client Key"
$secureKey = Read-Host "Sandbox Transaction Key" -AsSecureString
$bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
try {
    $transactionKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
}
finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
}

if ([string]::IsNullOrWhiteSpace($login) -or [string]::IsNullOrWhiteSpace($publicKey) -or [string]::IsNullOrWhiteSpace($transactionKey)) {
    throw "API Login ID, Public Client Key, and Transaction Key are required."
}

$lines = @(
    "# Local sandbox secrets. Do not commit this file.",
    "ANET_API_LOGIN_ID=`"$($login.Trim())`"",
    "ANET_PUBLIC_CLIENT_KEY=`"$($publicKey.Trim())`"",
    "ANET_TRANSACTION_KEY=`"$($transactionKey.Trim())`""
)
Set-Content -Path $target -Value $lines -Encoding utf8
Write-Host "Wrote .dev.vars. The secret values were not displayed."