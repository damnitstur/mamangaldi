'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { InstantSearch, useSearchBox, Configure, useHits, useInstantSearch, Index, PoweredBy } from 'react-instantsearch'
import { liteClient as algoliasearch } from 'algoliasearch/lite'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Badge } from '@/components/ui/badge'

import { Search as SearchIcon, Image as ImageIcon, CornerDownLeft, X } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { getImageUrl } from '@/app/lib/image-utils'
import { cn } from '@/lib/utils'

const ALGOLIA_APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || ''
const ALGOLIA_SEARCH_API_KEY = process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_API_KEY || ''
const ALGOLIA_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_INDEX_NAME || 'villas'
const ALGOLIA_GALLERY_INDEX_NAME = process.env.NEXT_PUBLIC_ALGOLIA_GALLERY_INDEX_NAME || 'gallery'

interface AlgoliaSearchProps {
  isOpen: boolean
  onClose: () => void
}

// ─── Shared Hit Components ───────────────────────────────────────────────────

function VillaHit({ hit, locale, onClose }: { hit: any; locale: string; onClose: () => void }) {
  const imageUrl = getImageUrl(hit.thumbnail || hit.thumbUrl || '')
  return (
    <Link href={`/villa/${hit.slug || hit.id}`} onClick={onClose}>
      <div className="p-3 hover:bg-accent rounded-lg transition-colors cursor-pointer flex gap-3 items-center">
        <div className="relative w-16 h-12 bg-muted rounded-md overflow-hidden flex-shrink-0">
          <img
            src={imageUrl}
            alt={hit.name}
            loading="lazy"
            decoding="async"
            className="object-cover w-full h-full"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/fallback.webp';
            }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm text-foreground truncate">{hit.name}</h3>
          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{hit.description}</p>
          {hit.location && <p className="text-[10px] text-muted-foreground mt-0.5">{hit.location}</p>}
        </div>
      </div>
    </Link>
  )
}

function GalleryHit({ hit, locale, onClose }: { hit: any; locale: string; onClose: () => void }) {
  const t = useTranslations('searchDialog')
  const imageUrl = getImageUrl(hit.thumbUrl || '')
  return (
    <Link href={`/gallery?villa=${hit.villaId || hit.id}&category=${hit.category}`} onClick={onClose}>
      <div className="p-3 hover:bg-accent rounded-lg transition-colors cursor-pointer flex gap-3 items-center">
        <div className="relative w-16 h-12 bg-muted rounded-md overflow-hidden flex-shrink-0">
          <img
            src={imageUrl}
            alt={hit.altText || hit.categoryLabel}
            className="object-cover w-full h-full"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/fallback.webp';
            }}
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <ImageIcon className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
            <h3 className="font-medium text-sm text-foreground truncate">{t('photoSection')} {hit.categoryLabel}</h3>
          </div>
          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{hit.villaName}</p>
          <Badge variant="secondary" className="mt-1 text-[10px] py-0 px-1.5 h-4 inline-flex items-center">{hit.categoryLabel}</Badge>
        </div>
      </div>
    </Link>
  )
}

// ─── Algolia Mode Components ─────────────────────────────────────────────────

function AlgoliaErrorWatcher({ onError }: { onError: () => void }) {
  const { status, error } = useInstantSearch()

  useEffect(() => {
    if (status === 'error' || error) {
      console.warn('[AlgoliaSearch] Runtime error detected, switching to local fallback:', error)
      onError()
    }
  }, [status, error, onError])

  return null
}

function AlgoliaSearchInput() {
  const t = useTranslations('searchDialog')
  const { query, refine } = useSearchBox()
  const [inputValue, setInputValue] = useState(query)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setInputValue(query)
  }, [query])

  const handleChange = (value: string) => {
    setInputValue(value)
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      refine(value)
    }, 150)
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  return (
    <CommandInput
      value={inputValue}
      onValueChange={handleChange}
      placeholder={t('searchPlaceholder')}
    />
  )
}

function AlgoliaResultsList({ onClose, locale }: { onClose: () => void; locale: string }) {
  const { hits: villaHits, results: villaResults } = useHits()
  const t = useTranslations('searchDialog')

  const hasQuery = villaResults?.query
  const hasVillaResults = villaHits.length > 0

  if (!villaResults) {
    return <CommandEmpty>{t('loading')}</CommandEmpty>
  }

  if (!hasVillaResults && !hasQuery) {
    return <CommandEmpty>{t('startTyping')}</CommandEmpty>
  }

  return (
    <>
      {hasVillaResults && (
        <CommandGroup heading={t('villaSection')}>
          {villaHits.map((hit) => (
            <CommandItem
              key={hit.objectID}
              value={hit.name}
              className="p-0 border-b border-border/20 last:border-b-0"
            >
              <VillaHit hit={hit} locale={locale} onClose={onClose} />
            </CommandItem>
          ))}
        </CommandGroup>
      )}

      {/* Gallery results */}
      <Index indexName={ALGOLIA_GALLERY_INDEX_NAME}>
        <GalleryResultsWrapper onClose={onClose} locale={locale} />
      </Index>
    </>
  )
}

function GalleryResultsWrapper({ onClose, locale }: { onClose: () => void; locale: string }) {
  const { hits } = useHits()
  const t = useTranslations('searchDialog')

  if (hits.length === 0) return null

  return (
    <CommandGroup heading={t('photoSection')}>
      {hits.map((hit) => (
        <CommandItem
          key={hit.objectID}
          value={hit.villaName + ' ' + hit.categoryLabel}
          className="p-0 border-b border-border/20 last:border-b-0"
        >
          <GalleryHit hit={hit} locale={locale} onClose={onClose} />
        </CommandItem>
      ))}
    </CommandGroup>
  )
}

// ─── Local Fallback Components ───────────────────────────────────────────────

function LocalSearchFallback({ onClose, locale }: { onClose: () => void; locale: string }) {
  const [query, setQuery] = useState('')
  const [villaResults, setVillaResults] = useState<any[]>([])
  const [galleryResults, setGalleryResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const t = useTranslations('searchDialog')

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 100)
    return () => clearTimeout(timer)
  }, [])

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setVillaResults([])
      setGalleryResults([])
      setHasSearched(false)
      return
    }

    setIsSearching(true)
    setHasSearched(true)

    try {
      const [villasRes, galleryRes] = await Promise.all([
        fetch(`/api/villas/static?search=${encodeURIComponent(searchQuery)}&per_page=10`),
        fetch(`/api/gallery/static?search=${encodeURIComponent(searchQuery)}&per_page=10`),
      ])

      if (villasRes.ok) {
        const data = await villasRes.json()
        setVillaResults(data.data || [])
      }

      if (galleryRes.ok) {
        const data = await galleryRes.json()
        setGalleryResults(data.data || [])
      }
    } catch (err) {
      console.error('[LocalSearchFallback] Search error:', err)
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleValueChange = useCallback((value: string) => {
    setQuery(value)

    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => performSearch(value), 300)
  }, [performSearch])

  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [])

  const hasResults = villaResults.length > 0 || galleryResults.length > 0

  return (
    <Command shouldFilter={false} className="border-0 bg-transparent flex flex-col size-full">
      <CommandInput
        ref={inputRef}
        value={query}
        onValueChange={handleValueChange}
        placeholder={t('searchPlaceholder')}
      />
      <CommandList className="flex-1 overflow-y-auto mt-2">
        {isSearching && <CommandEmpty>{t('loading')}</CommandEmpty>}

        {!isSearching && !hasSearched && (
          <CommandEmpty>{t('startTyping')}</CommandEmpty>
        )}

        {!isSearching && hasSearched && !hasResults && (
          <CommandEmpty>{t('noResults', { query })}</CommandEmpty>
        )}

        {!isSearching && hasResults && (
          <>
            {villaResults.length > 0 && (
              <CommandGroup heading={t('villaSection')}>
                {villaResults.map((villa: any) => (
                  <CommandItem
                    key={villa.id}
                    value={villa.name}
                    className="p-0 border-b border-border/20 last:border-b-0"
                  >
                    <VillaHit
                      hit={{
                        objectID: villa.id,
                        slug: villa.slug,
                        id: villa.id,
                        name: villa.name,
                        description: villa.description,
                        location: villa.location?.maps_text || '',
                        thumbnail: villa.thumbnail,
                      }}
                      locale={locale}
                      onClose={onClose}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {galleryResults.length > 0 && (
              <CommandGroup heading={t('photoSection')}>
                {galleryResults.map((img: any) => (
                  <CommandItem
                    key={img.id || img.objectID}
                    value={img.villaName + ' ' + (img.categoryLabel || img.category)}
                    className="p-0 border-b border-border/20 last:border-b-0"
                  >
                    <GalleryHit
                      hit={{
                        objectID: img.id,
                        villaId: img.villas?.id || img.villaId || img.id,
                        category: img.category,
                        categoryLabel: img.categoryLabel || img.category,
                        villaName: img.villaName || img.villas?.name || '',
                        thumbUrl: img.thumbUrl,
                        imageUrl: img.imageUrl || img.url,
                      }}
                      locale={locale}
                      onClose={onClose}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </>
        )}
      </CommandList>
    </Command>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function AlgoliaSearch({ isOpen, onClose }: AlgoliaSearchProps) {
  const params = useParams()
  const locale = (params?.locale as string) || 'id'
  const t = useTranslations('searchDialog')
  const [isMounted, setIsMounted] = useState(false)
  const [algoliaFailed, setAlgoliaFailed] = useState(false)

  const hasEnvVars = !!(ALGOLIA_APP_ID && ALGOLIA_SEARCH_API_KEY)

  const searchClient = useMemo(() => {
    if (!isOpen || !hasEnvVars) return null
    return algoliasearch(ALGOLIA_APP_ID, ALGOLIA_SEARCH_API_KEY)
  }, [isOpen, hasEnvVars])

  useEffect(() => {
    setIsMounted(true)
  }, [])

  useEffect(() => {
    if (isOpen && hasEnvVars) {
      setAlgoliaFailed(false)
    }
  }, [isOpen, hasEnvVars])

  const handleAlgoliaError = useCallback(() => {
    setAlgoliaFailed(true)
  }, [])

  if (!isMounted) {
    return null
  }

  const useLocalFallback = !hasEnvVars || algoliaFailed || !searchClient

  if (useLocalFallback) {
    return (
      <CommandDialog
        open={isOpen}
        onOpenChange={onClose}
        title={t('title')}
        description={t('subtitle')}
        className="lg:max-w-2xl overflow-hidden flex flex-col h-[500px] max-h-[85vh] p-0"
      >
        <LocalSearchFallback onClose={onClose} locale={locale} />
      </CommandDialog>
    )
  }

  return (
    <CommandDialog
      open={isOpen}
      onOpenChange={onClose}
      title={t('title')}
      description={t('subtitle')}
    >
      <InstantSearch
        searchClient={searchClient}
        indexName={ALGOLIA_INDEX_NAME}
        future={{ preserveSharedStateOnUnmount: true }}
        routing={false}
      >
        <AlgoliaErrorWatcher onError={handleAlgoliaError} />

        <Command shouldFilter={false} className="border-0 bg-transparent flex flex-col size-full">
          <AlgoliaSearchInput />

          <CommandList className="flex-1 overflow-y-auto mt-2">
            <AlgoliaResultsList onClose={onClose} locale={locale} />
          </CommandList>

          {/* Footer: Keyboard hints (kiri) + TurLgc × Algolia branding (kanan) */}
          <div className="px-4 flex  py-1.5 border-t bg-popover flex items-center justify-between">
            {/* Keyboard hints dengan Lucide icons */}
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <kbd className="inline-flex items-center justify-center w-5 h-5 rounded border border-border/60 bg-muted/50">
                  <CornerDownLeft className="h-2.5 w-2.5" />
                </kbd>
                open
              </span>
              <span className="flex items-center gap-1">
                <kbd className="inline-flex items-center justify-center w-5 h-5 rounded border border-border/60 bg-muted/50">
                  <X className="h-2.5 w-2.5" />
                </kbd>
                close
              </span>
            </div>

            {/* TurLgc × Algolia branding */}
            <div className="flex flex-col items-center text-xs text-muted-foreground">
              <div className='flex text-xs gap-1 w-full tracking-tight'>
                <span className="text-muted-foreground/60">Build by </span>
                <a href="https://itstur.tech/tur" target="_blank" rel="noopener noreferrer" className="font-semibold hover:underline">TurEGC</a>
              </div>
              <div className="[&_.ais-PoweredBy-link]:flex !p-0 !m-0 [&_.ais-PoweredBy-link]:items-center [&_.ais-PoweredBy-link]:gap-1 [&_.ais-PoweredBy-link]:text-[11px] [&_.ais-PoweredBy-link]:text-muted-foreground [&_.ais-PoweredBy-link:hover]:text-foreground [&_.ais-PoweredBy-link]:transition-colors [&_.ais-PoweredBy-logo]:h-3 [&_.ais-PoweredBy-logo]:w-auto">
                <PoweredBy
                  classNames={{
                    root: cn('flex items-center !p-0 !m-0'),
                    link: '',
                    logo: '',
                  }}
                />
              </div>
            </div>
          </div>
        </Command>
      </InstantSearch>
    </CommandDialog>
  )
}
