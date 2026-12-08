#!/bin/bash

# =============================================================================
# BUNDLE OPTIMIZATION VERIFICATION & TESTING SCRIPT
# =============================================================================
# 
# Script ini membantu verify bahwa bundle optimization sudah bekerja
# dengan baik dan @react-pdf/renderer benar-benar terpisah di chunk
#
# Usage: bash VERIFY_BUNDLE_OPTIMIZATION.sh
#
# =============================================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}=== Bundle Optimization Verification ===${NC}\n"

# =============================================================================
# Step 1: Clean Build
# =============================================================================
echo -e "${YELLOW}[1/6] Cleaning and building...${NC}"
rm -rf dist/
npm run build

if [ $? -ne 0 ]; then
  echo -e "${RED}❌ Build failed!${NC}"
  exit 1
fi
echo -e "${GREEN}✅ Build successful${NC}\n"

# =============================================================================
# Step 2: Check Bundle Structure
# =============================================================================
echo -e "${YELLOW}[2/6] Analyzing bundle structure...${NC}"
echo "Assets created:"
ls -lh dist/assets/

# Find specific chunks
echo -e "\n${BLUE}Looking for PDF export chunk...${NC}"
PDF_CHUNK=$(ls dist/assets/ | grep -i "pdf\|feature" || echo "")

if [ -n "$PDF_CHUNK" ]; then
  echo -e "${GREEN}✅ Found PDF feature chunk: $PDF_CHUNK${NC}"
else
  echo -e "${YELLOW}⚠️  Warning: No obvious PDF feature chunk found${NC}"
  echo "   This might be OK if bundled with other features, but check below"
fi

echo ""

# =============================================================================
# Step 3: Check Main Bundle Size
# =============================================================================
echo -e "${YELLOW}[3/6] Checking main bundle size...${NC}"
MAIN_SIZE=$(ls -l dist/assets/index-*.js | awk '{print $5}')
MAIN_SIZE_MB=$(echo "scale=2; $MAIN_SIZE / 1024 / 1024" | bc)

echo "Main bundle (index-*.js): ${MAIN_SIZE} bytes (${MAIN_SIZE_MB} MB)"

if (( $(echo "$MAIN_SIZE < 1500000" | bc -l) )); then
  echo -e "${GREEN}✅ Main bundle is under 1.5MB (good!)${NC}"
elif (( $(echo "$MAIN_SIZE < 2500000" | bc -l) )); then
  echo -e "${YELLOW}⚠️  Main bundle between 1.5-2.5MB${NC}"
else
  echo -e "${RED}❌ Main bundle is still > 2.5MB!${NC}"
  echo "   PDF library might still be bundled in main chunk"
  echo "   See: dist/assets/index-*.js"
fi

echo ""

# =============================================================================
# Step 4: Search for @react-pdf in Main Bundle
# =============================================================================
echo -e "${YELLOW}[4/6] Checking if @react-pdf exists in main bundle...${NC}"

MAIN_JS=$(ls dist/assets/index-*.js)
if grep -q "@react-pdf\|buildDocument" "$MAIN_JS" 2>/dev/null; then
  echo -e "${RED}❌ Found @react-pdf references in main bundle!${NC}"
  echo "   This means code splitting might not be working"
  echo "   Check EmailDrawer and other components"
  echo ""
  echo "   Sample of matches:"
  grep -o ".{0,50}@react-pdf.{0,50}" "$MAIN_JS" | head -5
else
  echo -e "${GREEN}✅ No @react-pdf references in main bundle${NC}"
fi

echo ""

# =============================================================================
# Step 5: List All Chunks and Their Sizes
# =============================================================================
echo -e "${YELLOW}[5/6] Complete bundle breakdown:${NC}"
echo ""
printf "%-40s %15s\n" "Chunk Name" "Size (KB)"
printf "%-40s %15s\n" "$(printf '=%.0s' {1..40})" "$(printf '=%.0s' {1..15})"

cd dist/assets/
for file in *.js; do
  SIZE_KB=$(echo "scale=1; $(stat -f%z "$file" 2>/dev/null || stat -c%s "$file") / 1024" | bc)
  printf "%-40s %12s KB\n" "$file" "$SIZE_KB"
done
cd - > /dev/null

echo ""

# =============================================================================
# Step 6: Generate Build Report
# =============================================================================
echo -e "${YELLOW}[6/6] Generating detailed build report...${NC}"

cat > BUNDLE_REPORT.txt << 'EOF'
# Bundle Optimization Report
Generated: $(date)

## Summary
- Main bundle size: ${MAIN_SIZE_MB}MB (target: <1.5MB)
- PDF chunk separated: $([ -n "$PDF_CHUNK" ] && echo "YES" || echo "NO")
- @react-pdf in main: $(grep -q "@react-pdf" "$MAIN_JS" && echo "YES (❌ BAD)" || echo "NO (✅ GOOD)")

## Recommendations

### If @react-pdf is still in main bundle:
1. Check if EmailDrawer is lazy-loaded
2. Verify useLazyPdfExport is being used
3. Search for static imports of PDF components

### If main bundle > 2MB:
1. Analyze unused dependencies
2. Check for duplicate code
3. Use rollup-plugin-visualizer for detailed view

### Next Steps:
1. Install visualizer: npm install -D rollup-plugin-visualizer
2. Add to vite.config.ts:
   import { visualizer } from 'rollup-plugin-visualizer';
   plugins: [..., visualizer({ open: true })]
3. Run build and analyze interactive chart
EOF

echo -e "${GREEN}✅ Report saved to BUNDLE_REPORT.txt${NC}"
echo ""

# =============================================================================
# Final Status
# =============================================================================
echo -e "${BLUE}=== Verification Complete ===${NC}"
echo ""
echo "Next steps:"
echo "1. Review the bundle breakdown above"
echo "2. Check if PDF chunk is separated"
echo "3. If not, trace imports using: grep -r '@react-pdf' src/"
echo "4. Install visualizer for interactive analysis"
echo "5. Deploy to staging and monitor actual download sizes"
echo ""

# =============================================================================
# Test Commands
# =============================================================================
echo -e "${YELLOW}Useful commands for further analysis:${NC}"
echo ""
echo "# View all @react-pdf imports:"
echo "  grep -r '@react-pdf' src/ --include='*.ts' --include='*.tsx'"
echo ""
echo "# Search for InvoicePdfService imports (should only be in modules/pdf-export):"
echo "  grep -r 'InvoicePdfService' src/ --include='*.ts' --include='*.tsx'"
echo ""
echo "# Analyze bundle with visualizer:"
echo "  npm install -D rollup-plugin-visualizer"
echo "  npm run build  # Then open dist/stats.html"
echo ""
echo "# Check chunk sizes:"
echo "  du -h dist/assets/\*.js | sort -h"
echo ""
