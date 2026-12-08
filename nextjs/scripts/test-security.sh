#!/bin/bash
# Production Security Testing Script
# Usage: ./scripts/test-security.sh https://yourdomain.com

if [ -z "$1" ]; then
  echo "Usage: $0 <url>"
  echo "Example: $0 https://yourdomain.com"
  exit 1
fi

URL=$1

echo "🔒 Testing Security Headers for: $URL"
echo "================================================"

# Test headers
echo ""
echo "📋 Response Headers:"
curl -s -I "$URL" | grep -E "X-|Strict-Transport|Content-Security|Server|Powered" || echo "No security headers found"

echo ""
echo "🚫 Checking for dangerous headers:"

# Should NOT contain X-Powered-By
if curl -s -I "$URL" | grep -q "X-Powered-By"; then
    echo "❌ FAIL: X-Powered-By header visible"
else
    echo "✅ PASS: X-Powered-By header hidden"
fi

# Should NOT be able to access .env
echo ""
echo "🔐 Checking for exposed files:"

files=(".env" ".env.local" ".env.production" ".git" ".git/config" "node_modules" "package.json" "next.config.js" "next.config.ts")

for file in "${files[@]}"; do
    response=$(curl -s -o /dev/null -w "%{http_code}" "$URL/$file")
    if [ "$response" = "404" ] || [ "$response" = "403" ]; then
        echo "✅ PASS: $file blocked (HTTP $response)"
    else
        echo "⚠️  WARNING: $file might be accessible (HTTP $response)"
    fi
done

echo ""
echo "🔍 Checking source map files:"
# Get first JS file and check for .map
first_js=$(curl -s "$URL" | grep -oP '/_next/static/[^/]+/[^"]+\.js' | head -1)
if [ -n "$first_js" ]; then
    map_file="${first_js}.map"
    response=$(curl -s -o /dev/null -w "%{http_code}" "$URL$map_file")
    if [ "$response" = "404" ]; then
        echo "✅ PASS: Source maps disabled"
    else
        echo "❌ FAIL: Source map file accessible (HTTP $response): $map_file"
    fi
fi

echo ""
echo "🌐 SSL/TLS Test:"
echo | openssl s_client -servername ${URL#*://} -connect ${URL#*://}:443 2>/dev/null | grep -E "subject=|issuer=" | head -2

echo ""
echo "✨ Security tests completed!"
