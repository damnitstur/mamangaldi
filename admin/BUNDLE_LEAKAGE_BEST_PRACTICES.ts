/**
 * BEST PRACTICES: Preventing Bundle Leakage in React + Vite
 * 
 * Lessons learned dari masalah 2.5MB @react-pdf/renderer di main bundle
 */

/**
 * ❌ ANTI-PATTERN 1: Static imports yang pull besar dependencies
 * 
 * Masalah: Semua yang import service ini, akan pull @react-pdf/renderer
 */
export class BAD_InvoicePdfService {
  // PROBLEM: Static import dari library besar
  import { pdf } from '@react-pdf/renderer'; // ← @react-pdf/renderer langsung bundled
}

/**
 * ✅ PATTERN 1: Dynamic import dengan caching
 * 
 * Keuntungan:
 * - Library hanya di-load saat dibutuhkan
 * - Import di-cache untuk panggilan berikutnya
 * - Tidak blocking app startup
 */
export class GOOD_InvoicePdfService {
  private static pdfRendererCache: any = null;

  static async getPdfRenderer() {
    if (this.pdfRendererCache) {
      return this.pdfRendererCache;
    }
    // Dynamic import memicu code splitting di Vite
    const { pdf } = await import('@react-pdf/renderer');
    this.pdfRendererCache = pdf;
    return pdf;
  }
}

/**
 * ❌ ANTI-PATTERN 2: Eager imports di barrel exports
 * 
 * Masalah: Saat import InvoiceTable, juga import InvoicePdfSection yang 2.5MB
 */
export const BAD_InvoiceComponentsBarrel = `
// src/components/Invoice/index.ts
export { InvoiceTable } from './InvoiceTable';
export { InvoicePreview } from './InvoicePreview';
export { InvoicePdfDocument } from './PdfDocument'; // ← Ini pull @react-pdf/renderer!
export * from './PdfDocument/sections'; // ← Semua sections import @react-pdf/renderer!
`;

/**
 * ✅ PATTERN 2: Selective exports atau dynamic imports
 * 
 * Keuntungan:
 * - Importing non-PDF components tidak trigger PDF library
 * - PDF components hanya di-load saat di-import langsung
 */
export const GOOD_InvoiceComponentsBarrel = `
// src/components/Invoice/index.ts
export { InvoiceTable } from './InvoiceTable';
export { InvoicePreview } from './InvoicePreview';

// PDF components: Don't export from barrel
// Users should import directly: import { InvoicePdfDocument } from '@/components/Invoice/PdfDocument'

// Atau gunakan dynamic import jika diperlukan di barrel:
// export const InvoicePdfDocument = lazy(() => import('./PdfDocument'));
`;

/**
 * ❌ ANTI-PATTERN 3: Service layer yang expose heavy libraries
 * 
 * Masalah: Component → Service → Heavy Library (chain bundling)
 */
export const BAD_ServiceArch = `
// src/services/InvoicePdfService.ts
import { pdf } from '@react-pdf/renderer'; // ← Immediately available

export class InvoicePdfService {
  static generate(doc) { return pdf(doc); } // Available immediately
}

// src/components/EmailDrawer.tsx
import { InvoicePdfService } from '@/services'; // ← Everything bundled!
`;

/**
 * ✅ PATTERN 3: Feature modules dengan lazy boundaries
 * 
 * Keuntungan:
 * - Service dapat diakses dari hook yang lazy-loaded
 * - Library hanya di-load saat feature di-gunakan
 * - Clear separation of optional features
 */
export const GOOD_FeatureModuleArch = `
// src/modules/pdf-export/InvoicePdfService.ts
export class InvoicePdfService {
  private static async getPdfRenderer() {
    const { pdf } = await import('@react-pdf/renderer'); // Dynamic!
    return pdf;
  }
}

// src/modules/pdf-export/useLazyPdfExport.ts
export const useLazyPdfExport = () => {
  const generateAndUploadPdf = async (...) => {
    const api = await import('./index'); // Entire feature module lazy!
    return api.InvoicePdfService.generateAndUploadPdf(...);
  };
  return { generateAndUploadPdf };
};

// src/components/EmailDrawer.tsx
const { generateAndUploadPdf } = useLazyPdfExport(); // Hook, not import
// Library only loads when this hook's function is called
`;

/**
 * ❌ ANTI-PATTERN 4: Pre-bundling optional dependencies
 * 
 * Masalah: optimizeDeps include library yang besar dan jarang digunakan
 */
export const BAD_ViteConfig = `
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    include: [
      'react',
      '@react-pdf/renderer', // ← Pre-bundles heavy library!
      'react-phone-input-2',
    ],
  },
});
`;

/**
 * ✅ PATTERN 4: Selective pre-bundling
 * 
 * Keuntungan:
 * - Only pre-bundle frequently used dependencies
 * - Heavy optional libraries are loaded on-demand
 * - Smaller initial esbuild bundle
 */
export const GOOD_ViteConfig = `
// vite.config.ts
export default defineConfig({
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'react-phone-input-2',
      // DON'T include @react-pdf/renderer here
      // Let it be lazy-loaded on demand
    ],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'feature-pdf-export': ['@react-pdf/renderer'], // Explicit chunking
        },
      },
    },
  },
});
`;

/**
 * ❌ ANTI-PATTERN 5: Shared utilities yang expose heavy dependencies
 * 
 * Masalah: Utility yang "semua orang import" mengakibatkan library tersebar
 */
export const BAD_SharedUtilsArch = `
// src/utils/invoiceHelpers.ts
import { InvoicePdfService } from '@/services';

export function getInvoiceSummary(invoice) {
  // Some helper...
  return InvoicePdfService.generate(...); // ← Utility menjadi entry point ke PDF lib
}

// src/components/InvoiceList.tsx
import { getInvoiceSummary } from '@/utils'; // ← Trigger PDF lib bundle!
`;

/**
 * ✅ PATTERN 5: Clear feature boundaries
 * 
 * Keuntungan:
 * - Utilities don't leak heavy dependencies
 * - Feature modules are explicitly imported
 * - Clear data flow
 */
export const GOOD_SharedUtilsArch = `
// src/utils/invoiceHelpers.ts
export function getInvoiceSummary(invoice) {
  // Only lightweight operations
  return { id: invoice.id, total: invoice.total };
}

// src/components/InvoiceList.tsx
import { getInvoiceSummary } from '@/utils'; // ← Lightweight

// src/components/EmailDrawer.tsx (inside feature module)
import { useLazyPdfExport } from '@/modules/pdf-export'; // ← Explicit heavy dependency
const result = await generateAndUploadPdf(...); // ← Lazy loaded
`;

/**
 * 🎯 RULES TO PREVENT BUNDLE LEAKAGE
 * 
 * 1. **Identify optional features** (rarely used, heavy)
 *    → PDF export, advanced charts, video editor, etc.
 *    → Keep them in modules/feature-*
 * 
 * 2. **Use dynamic imports for optional features**
 *    → import('@/modules/feature') instead of import from '@/modules/feature'
 *    → Use async functions and hooks
 * 
 * 3. **Keep utilities lightweight**
 *    → Utilities should NOT import feature modules
 *    → Keep data transformation separate from feature logic
 * 
 * 4. **Be selective with barrel exports**
 *    → Don't export everything from a folder
 *    → Don't export heavy components from generic barrels
 *    → Example: don't export PDF components from components/Invoice/index.ts
 * 
 * 5. **Configure vite explicitly**
 *    → Use manualChunks for important dependencies
 *    → Don't pre-bundle optional heavy libraries
 *    → Group related libraries together
 * 
 * 6. **Test your bundle regularly**
 *    → npm run build && npm run analyze
 *    → Use rollup-plugin-visualizer
 *    → Monitor chunk sizes in CI/CD
 */

/**
 * 📋 CHECKLIST: Is Your App Following Best Practices?
 * 
 * [ ] Optional features in separate modules/feature-* folders
 * [ ] Feature modules use dynamic imports
 * [ ] Feature hooks (useLazyFeatureName) are the entry points
 * [ ] Utilities don't import feature modules
 * [ ] Barrel exports are selective, not "*"
 * [ ] Heavy libraries (>500KB) not pre-bundled in optimizeDeps
 * [ ] Manual chunks configured for major libraries
 * [ ] Bundle analyzed regularly (visualizer)
 * [ ] No circular dependencies between core and features
 * [ ] TypeScript doesn't trigger unnecessary imports
 */

/**
 * 📊 DEPENDENCY WEIGHT CATEGORIES
 * 
 * Lightweight (<50KB):
 * - lodash-es, date-fns, clsx, classnames
 * - Pre-bundle OK, include in main bundle
 * 
 * Medium (50-500KB):
 * - axios, react-query, zustand, jotai
 * - Pre-bundle OK, separate chunk recommended
 * 
 * Heavy (>500KB):
 * - @react-pdf/renderer (2.5MB)
 * - plotly.js (3MB)
 * - monaco-editor (5MB+)
 * - pdf.js (1MB+)
 * - DON'T pre-bundle, use dynamic import + lazy chunk
 */

export default {
  BAD_InvoicePdfService,
  GOOD_InvoicePdfService,
  BAD_InvoiceComponentsBarrel,
  GOOD_InvoiceComponentsBarrel,
  BAD_ServiceArch,
  GOOD_ServiceArch,
  BAD_ViteConfig,
  GOOD_ViteConfig,
  BAD_SharedUtilsArch,
  GOOD_SharedUtilsArch,
};
