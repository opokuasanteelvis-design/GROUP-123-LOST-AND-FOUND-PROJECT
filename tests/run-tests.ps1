# QuadFind Automated Project Verification Test Runner
# Usage: powershell -NoProfile -ExecutionPolicy Bypass -File tests/run-tests.ps1
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$passed = 0
$failed = 0

function Assert-Test($id, $name, $cond, $detail) {
  if ($cond) {
    $script:passed++
    Write-Output ("[PASS] {0} - {1} ({2})" -f $id, $name, $detail)
  } else {
    $script:failed++
    Write-Output ("[FAIL] {0} - {1} ({2})" -f $id, $name, $detail)
  }
}

$pages = @('index.html', 'browse.html', 'report.html', 'my-claims.html', 'promo.html')
$allPagesExist = ($pages | Where-Object { -not (Test-Path (Join-Path $root $_)) }).Count -eq 0
Assert-Test 'CLI-01' 'All core HTML pages exist' $allPagesExist ($pages -join ', ')

$requiredScripts = @('js/config.js', 'js/email-service.js', 'js/storage.js', 'js/ui.js')
$appPages = @('index.html', 'browse.html', 'report.html', 'my-claims.html')
$scriptsWired = $true
foreach ($p in $appPages) {
  $txt = Get-Content (Join-Path $root $p) -Raw
  foreach ($s in $requiredScripts) {
    if ($txt -notmatch [regex]::Escape($s)) { $scriptsWired = $false }
  }
}
Assert-Test 'CLI-02' 'All app pages load config, email-service, storage, and ui scripts' $scriptsWired '4 app pages checked'

$sqlPath = Join-Path $root 'sql\schema.sql'
$sql = if (Test-Path $sqlPath) { Get-Content $sqlPath -Raw } else { '' }
$hasTables = ($sql -match 'qf_users') -and ($sql -match 'qf_items') -and ($sql -match 'qf_claims')
Assert-Test 'CLI-03' 'PostgreSQL schema defines qf_users, qf_items, and qf_claims' $hasTables 'sql/schema.sql'

$storage = Get-Content (Join-Path $root 'js\storage.js') -Raw
$noSeed = ($storage -notmatch 'AirPods Pro') -and ($storage -notmatch 'Hydro Flask')
Assert-Test 'CLI-04' 'No hardcoded trial/seed items remain in storage.js' $noSeed 'clean initial state'

$ui = Get-Content (Join-Path $root 'js\ui.js') -Raw
$hasOtpAndAvatar = ($ui -match 'generateOtpCode') -and ($ui -match 'cropAvatar') -and ($ui -match 'sendOtpEmail')
Assert-Test 'CLI-05' 'OTP verification, profile avatar cropper, and EmailJS call present in ui.js' $hasOtpAndAvatar 'js/ui.js'

$hasAssets = (Test-Path (Join-Path $root 'assets\logo-mark.png')) -and (Test-Path (Join-Path $root 'assets\site-bg.jpg'))
Assert-Test 'CLI-06' 'Brand logo mark and background assets exist' $hasAssets 'assets/logo-mark.png, assets/site-bg.jpg'

$hasSmartMatches = ($storage -match 'findMatches') -and ($storage -match 'getPendingIncomingCount')
Assert-Test 'CLI-07' 'Smart Lost/Found matcher and pending claim counter exist in storage.js' $hasSmartMatches 'js/storage.js'

$hasShareAndBadge = ($ui -match 'getWhatsAppShareUrl') -and ($ui -match 'copyItemLink') -and ($ui -match 'nav-notif-badge')
Assert-Test 'CLI-08' 'One-click share helpers and incoming claim notification badge exist in ui.js' $hasShareAndBadge 'js/ui.js'

$smsClient = if (Test-Path (Join-Path $root 'js\sms-service.js')) { Get-Content (Join-Path $root 'js\sms-service.js') -Raw } else { '' }
$smsApi = if (Test-Path (Join-Path $root 'api\send-sms.mjs')) { Get-Content (Join-Path $root 'api\send-sms.mjs') -Raw } else { '' }
$hasArkeselSms = ($smsClient -match 'sendNewClaimAlert') -and ($smsClient -match 'sendClaimApprovedAlert') -and ($smsApi -match 'sms\.arkesel\.com/api/v2/sms/send')
Assert-Test 'CLI-09' 'Arkesel claim and pickup SMS service and Vercel API route wired' $hasArkeselSms 'js/sms-service.js, api/send-sms.mjs'

Write-Output ("`nSummary: {0} passed, {1} failed" -f $passed, $failed)
if ($failed -gt 0) { exit 1 }
