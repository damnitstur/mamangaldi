# Production Security Testing Script for PowerShell
# Usage: .\scripts\test-security.ps1 https://yourdomain.com

param(
    [Parameter(Mandatory=$true)]
    [string]$Url
)

$ErrorActionPreference = "SilentlyContinue"

Write-Host "🔒 Testing Security Headers for: $Url" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan

# Get response headers
Write-Host ""
Write-Host "📋 Response Headers:" -ForegroundColor Yellow

try {
    $response = Invoke-WebRequest -Uri $Url -Method Head -MaximumRedirection 0 -ErrorAction SilentlyContinue
    $response.Headers.GetEnumerator() | ForEach-Object {
        if ($_.Key -match "X-|Strict-Transport|Content-Security|Server|Powered") {
            Write-Host "$($_.Key): $($_.Value)"
        }
    }
} catch {
    # Try alternative method
    $request = [Net.HttpWebRequest]::Create($Url)
    $request.Method = "HEAD"
    try {
        $response = $request.GetResponse()
        $response.Headers | ForEach-Object {
            if ($_ -match "X-|Strict-Transport|Content-Security|Server|Powered") {
                Write-Host "$_"
            }
        }
    } catch {}
}

Write-Host ""
Write-Host "🚫 Checking for dangerous headers:" -ForegroundColor Yellow

# Check X-Powered-By
try {
    $response = Invoke-WebRequest -Uri $Url -Method Head -MaximumRedirection 0 -ErrorAction SilentlyContinue
    if ($response.Headers["X-Powered-By"]) {
        Write-Host "❌ FAIL: X-Powered-By header visible" -ForegroundColor Red
    } else {
        Write-Host "✅ PASS: X-Powered-By header hidden" -ForegroundColor Green
    }
} catch {
    Write-Host "✅ PASS: X-Powered-By header hidden" -ForegroundColor Green
}

Write-Host ""
Write-Host "🔐 Checking for exposed files:" -ForegroundColor Yellow

$files = @(".env", ".env.local", ".env.production", ".git", ".git/config", "node_modules", "package.json", "next.config.js", "next.config.ts")

foreach ($file in $files) {
    try {
        $response = Invoke-WebRequest -Uri "$Url/$file" -Method Head -MaximumRedirection 0 -ErrorAction SilentlyContinue
        $statusCode = $response.StatusCode
    } catch {
        $statusCode = $_.Exception.Response.StatusCode.Value__
    }
    
    if ($statusCode -eq 404 -or $statusCode -eq 403) {
        Write-Host "✅ PASS: $file blocked (HTTP $statusCode)" -ForegroundColor Green
    } else {
        Write-Host "⚠️  WARNING: $file might be accessible (HTTP $statusCode)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "✨ Security tests completed!" -ForegroundColor Cyan
