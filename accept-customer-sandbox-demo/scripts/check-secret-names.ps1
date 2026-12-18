$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$target = Join-Path $root ".dev.vars"

if (-not (Test-Path $target)) {
    Write-Host ".dev.vars is missing."
    exit 1
}

$names = @{}
Get-Content $target | ForEach-Object {
    if ($_ -match '^\s*#' -or $_ -notmatch '=') { return }
    $name, $value = $_.Split('=', 2)
    $names[$name.Trim()] = -not [string]::IsNullOrWhiteSpace($value.Trim().Trim('"'))
}

foreach ($required in @("ANET_API_LOGIN_ID", "ANET_TRANSACTION_KEY", "ANET_CUSTOMER_PROFILE_ID")) {
    if ($names.ContainsKey($required) -and $names[$required]) {
        Write-Host "$required is set."
    } else {
        Write-Host "$required is missing."
        exit 1
    }
}