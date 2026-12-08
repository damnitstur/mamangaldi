/**
 * useVillaEmailMeta
 *
 * Fetches the simplified villa metadata JSON from the Next.js API
 * (which reads from R2 CDN index.json). Used exclusively for email template
 * rendering in EmailDrawer to enrich invoices with villa thumbnail, detail URL,
 * and specs (capacity, bedrooms, bathrooms).
 *
 * The hook:
 * - Fetches once per browser session (module-level cache)
 * - Exposes a lookup function: getVillaEmailMeta(propertyId)
 * - Gracefully returns null if villa not found or API unavailable
 */

import { useEffect, useRef } from 'react'

export interface VillaEmailMeta {
  id:         number | string
  name:       string
  slug:       string
  thumbnail:  string | null
  detail_url: string
  capacity:   number | null
  bedrooms:   number | null
  bathrooms:  number | null
}

// Module-level cache — survives component remounts within the same session
let _cache: VillaEmailMeta[] | null = null
let _fetchPromise: Promise<VillaEmailMeta[]> | null = null

// Relative URL — nginx admin server block proxies /api/villas → nextjs container
// No env var needed, works on any domain (admin.villapuncak.store, localhost, etc.)
const VILLA_EMAIL_META_URL = '/api/villas/email-meta'

async function fetchVillaEmailMeta(): Promise<VillaEmailMeta[]> {
  if (_cache) return _cache
  if (_fetchPromise) return _fetchPromise

  _fetchPromise = fetch(VILLA_EMAIL_META_URL, {
    headers: { Accept: 'application/json' },
  })
    .then((res) => {
      if (!res.ok) throw new Error(`email-meta fetch failed: ${res.status}`)
      return res.json()
    })
    .then((json) => {
      const data: VillaEmailMeta[] = json.data ?? []
      _cache = data
      _fetchPromise = null
      return data
    })
    .catch((err) => {
      console.warn('[useVillaEmailMeta] fetch error (non-fatal):', err)
      _fetchPromise = null
      return []
    })

  return _fetchPromise
}

/** Pre-fetch call — call this early (e.g. on EmailDrawer open) to warm cache */
export function prefetchVillaEmailMeta(): void {
  fetchVillaEmailMeta()
}

/**
 * Hook: returns a lookup function once the data is ready.
 * @example
 *   const getVillaEmailMeta = useVillaEmailMeta()
 *   const meta = getVillaEmailMeta(invoice.property_id)
 */
export function useVillaEmailMeta() {
  const cacheRef = useRef<VillaEmailMeta[] | null>(_cache)

  useEffect(() => {
    if (cacheRef.current) return // already loaded

    fetchVillaEmailMeta().then((data) => {
      cacheRef.current = data
    })
  }, [])

  return function getVillaEmailMeta(propertyId: number | string | null | undefined): VillaEmailMeta | null {
    if (!propertyId) return null
    const idStr = String(propertyId)
    const list = cacheRef.current ?? _cache
    return list?.find((v) => String(v.id) === idStr) ?? null
  }
}

/**
 * Utility: enrich an invoice object with villa email meta fields.
 * Returns a new invoice object (original untouched).
 *
 * @example
 *   const enrichedInvoice = await enrichInvoiceWithVillaMeta(invoice)
 *   renderToStaticMarkup(<InvoiceEmailTemplate invoice={enrichedInvoice} />)
 */
export async function enrichInvoiceWithVillaMeta(invoice: any): Promise<any> {
  const propertyId = invoice?.property_id
  if (!propertyId) return invoice

  const list = await fetchVillaEmailMeta()
  const meta = list.find((v) => String(v.id) === String(propertyId))
  if (!meta) return invoice

  return {
    ...invoice,
    villa_image_url: meta.thumbnail   ?? invoice.villa_image_url,
    villa_detail_url: meta.detail_url ?? invoice.villa_detail_url,
    villa_capacity:  meta.capacity    ?? invoice.villa_capacity,
    villa_bedrooms:  meta.bedrooms    ?? invoice.villa_bedrooms,
    villa_bathrooms: meta.bathrooms   ?? invoice.villa_bathrooms,
  }
}
