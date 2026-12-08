import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Loader2,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Tag,
  Building2,
  Check,
  ArrowDown,
  Sparkles,
} from 'lucide-react'
import { villaApiClient, Villa } from '@/api/VillaApiClient'
import { useAuth } from '@/context/AuthContext'
import { AdminLayout } from '@/components/layouts/AdminLayout'
import { PriceInput } from '@/components/PriceInput'
import { DiscountsSection } from '@/components/DiscountsSection'
import { Discount } from '@/types/Katalog'
import { formatRupiah } from '@/utils/formatters'
import titles from '@/config/titles.json'

const API_BASE = '/api/v1/admin'

function getAuthHeaders() {
  const token = localStorage.getItem('auth_token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

interface FormSnapshot {
  priceWeekday: number
  priceFriday: number
  priceWeekend: number
  discounts: string
}

export default function PricingPage() {
  const navigate = useNavigate()
  const { user, isLoading: authLoading } = useAuth()
  const formRef = useRef<HTMLDivElement>(null)

  // Data State
  const [villas, setVillas] = useState<Villa[]>([])
  const [selectedVilla, setSelectedVilla] = useState<Villa | null>(null)

  // Form State for Selected Villa
  const [priceWeekday, setPriceWeekday] = useState<number>(0)
  const [priceFriday, setPriceFriday] = useState<number>(0)
  const [priceWeekend, setPriceWeekend] = useState<number>(0)
  const [discounts, setDiscounts] = useState<Discount[]>([])
  const [pricingRules, setPricingRules] = useState<any[]>([])
  const [initialFormSnapshot, setInitialFormSnapshot] = useState<FormSnapshot | null>(null)

  // UI State
  const [loading, setLoading] = useState(false)
  const [formLoading, setFormLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Pagination & Filter State
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchValue, setSearchValue] = useState('')
  const [debouncedSearchValue, setDebouncedSearchValue] = useState('')

  useEffect(() => {
    if (!authLoading && !user) navigate('/login')
  }, [user, authLoading, navigate])

  // Debounce Search Value
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchValue(searchValue)
      setPage(1)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchValue])

  // Load villas on page or search change
  useEffect(() => {
    if (!authLoading && user) {
      loadVillas()
    }
  }, [authLoading, user, page, debouncedSearchValue])

  const loadVillas = async () => {
    try {
      setLoading(true)
      setError('')
      const filters: Record<string, any> = {}
      if (debouncedSearchValue) {
        filters['nama_villa'] = debouncedSearchValue
      }

      const response = await villaApiClient.getVillas(page, 20, filters)
      const items = response.data.items || []
      setVillas(items)

      if (response.data.pagination) {
        setTotalPages(response.data.pagination.last_page)
        setPage(response.data.pagination.current_page)
      }

      // If no villa currently selected, automatically select the first villa
      if (items.length > 0) {
        setSelectedVilla((prev) => {
          if (!prev) {
            handleSelectVilla(items[0], false)
            return items[0]
          }
          // Refresh reference if exists
          const found = items.find((item) => item.id === prev.id)
          return found || prev
        })
      }
    } catch (err: any) {
      setError(titles.general.failedToLoad + ': ' + (err.response?.data?.message || err.message))
    } finally {
      setLoading(false)
    }
  }

  const handleSelectVilla = async (villa: Villa, shouldScroll = true) => {
    setSelectedVilla(villa)
    setError('')
    try {
      setFormLoading(true)
      const res = await axios.get(`${API_BASE}/villas/${villa.id}/pricing`, {
        headers: getAuthHeaders(),
      })
      const data = res.data?.data
      const weekday =
        data?.price_weekday ??
        villa.public_base_price?.price_weekday ??
        villa.base_price?.price_weekday ??
        Number(villa.harga_minggu_kamis ?? 0)
      const friday =
        data?.price_friday ??
        villa.public_base_price?.price_friday ??
        villa.base_price?.price_friday ??
        Number(villa.harga_jumat ?? 0)
      const weekend =
        data?.price_weekend ??
        villa.public_base_price?.price_weekend ??
        villa.base_price?.price_weekend ??
        Number(villa.harga_sabtu ?? 0)
      const disc = data?.discounts || data?.diskon || villa.discounts || villa.diskon || []
      const rules = data?.pricing_rules || data?.pricingRules || []
 
      setPriceWeekday(weekday)
      setPriceFriday(friday)
      setPriceWeekend(weekend)
      setDiscounts(disc)
      setPricingRules(rules)

      setInitialFormSnapshot({
        priceWeekday: weekday,
        priceFriday: friday,
        priceWeekend: weekend,
        discounts: JSON.stringify(disc),
      })
    } catch {
      // Fallback to local villa object
      const weekday =
        villa.public_base_price?.price_weekday ??
        villa.base_price?.price_weekday ??
        Number(villa.harga_minggu_kamis ?? 0)
      const friday =
        villa.public_base_price?.price_friday ??
        villa.base_price?.price_friday ??
        Number(villa.harga_jumat ?? 0)
      const weekend =
        villa.public_base_price?.price_weekend ??
        villa.base_price?.price_weekend ??
        Number(villa.harga_sabtu ?? 0)
      const disc = villa.discounts || villa.diskon || []
      const rules = []
 
      setPriceWeekday(weekday)
      setPriceFriday(friday)
      setPriceWeekend(weekend)
      setDiscounts(disc)
      setPricingRules(rules)

      setInitialFormSnapshot({
        priceWeekday: weekday,
        priceFriday: friday,
        priceWeekend: weekend,
        discounts: JSON.stringify(disc),
      })
    } finally {
      setFormLoading(false)
      if (shouldScroll && formRef.current) {
        formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
    }
  }

  const isFormModified = useMemo(() => {
    if (!initialFormSnapshot) return false
    if (priceWeekday !== initialFormSnapshot.priceWeekday) return true
    if (priceFriday !== initialFormSnapshot.priceFriday) return true
    if (priceWeekend !== initialFormSnapshot.priceWeekend) return true
    if (JSON.stringify(discounts) !== initialFormSnapshot.discounts) return true
    return false
  }, [priceWeekday, priceFriday, priceWeekend, discounts, initialFormSnapshot])

  const handleResetForm = () => {
    if (!initialFormSnapshot) return
    setPriceWeekday(initialFormSnapshot.priceWeekday)
    setPriceFriday(initialFormSnapshot.priceFriday)
    setPriceWeekend(initialFormSnapshot.priceWeekend)
    try {
      setDiscounts(JSON.parse(initialFormSnapshot.discounts))
    } catch {
      setDiscounts([])
    }
  }

  const handleSavePricing = async () => {
    if (!selectedVilla) return
    try {
      setSaving(true)
      setError('')

      const res = await axios.put(
        `${API_BASE}/villas/${selectedVilla.id}/pricing`,
        {
          price_weekday: priceWeekday,
          price_friday: priceFriday,
          price_weekend: priceWeekend,
          discounts: discounts,
          pricing_rules: pricingRules,
        },
        { headers: getAuthHeaders() }
      )

      const savedData = res.data?.data ?? res.data
      const newWeekday = savedData.price_weekday ?? priceWeekday
      const newFriday = savedData.price_friday ?? priceFriday
      const newWeekend = savedData.price_weekend ?? priceWeekend
      const newDiscounts = savedData.discounts ?? discounts
      const newRules = savedData.pricing_rules ?? savedData.pricingRules ?? pricingRules
      setPricingRules(newRules)

      // Update selectedVilla state
      setSelectedVilla((prev) =>
        prev
          ? {
            ...prev,
            public_base_price: {
              price_weekday: newWeekday,
              price_friday: newFriday,
              price_weekend: newWeekend,
            },
            discounts: newDiscounts,
            diskon: newDiscounts,
            pricing: {
              ...(prev as any).pricing,
              weekday: newWeekday,
              friday: newFriday,
              weekend: newWeekend,
              discounts: newDiscounts,
              pricing_rules: newRules,
            },
          }
          : null
      )

      // Update snapshot
      setInitialFormSnapshot({
        priceWeekday: newWeekday,
        priceFriday: newFriday,
        priceWeekend: newWeekend,
        discounts: JSON.stringify(newDiscounts),
      })

      // Update in villas array
      setVillas((prev) =>
        prev.map((v) => {
          if (v.id === selectedVilla.id) {
            return {
              ...v,
              harga_minggu_kamis: newWeekday,
              harga_jumat: newFriday,
              harga_sabtu: newWeekend,
              public_base_price: {
                price_weekday: newWeekday,
                price_friday: newFriday,
                price_weekend: newWeekend,
              },
              discounts: newDiscounts,
              diskon: newDiscounts,
            }
          }
          return v
        })
      )

      setSuccess(`Pengaturan harga dan diskon untuk "${selectedVilla.nama_villa}" berhasil disimpan!`)
      setTimeout(() => setSuccess(''), 5000)
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        Object.values(err.response?.data?.errors || {})
          .flat()
          .join(', ') ||
        err.message
      setError('Gagal menyimpan harga: ' + msg)
    } finally {
      setSaving(false)
    }
  }

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
          <p className="text-sm text-muted-foreground animate-pulse">{titles.general.loading}</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  return (
    <AdminLayout
      title="Pengaturan Harga & Diskon"
      rightContent={
        <Button variant="outline" size="sm" onClick={loadVillas} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {titles.general.refresh}
        </Button>
      }
    >
      <div className="flex flex-1 flex-col gap-6 pb-12">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {success && (
          <Alert className="border-green-500 bg-green-500/10 text-green-600">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {/* 1. TABEL NAMA VILLA */}
        <div className="space-y-3">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Cari villa berdasarkan nama..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="w-full sm:w-64"
              />
              {loading && (
                <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border bg-card shadow-xs overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[30%]">Nama Villa</TableHead>
                  <TableHead className="w-[18%]">Minggu - Kamis</TableHead>
                  <TableHead className="w-[18%]">Jumat</TableHead>
                  <TableHead className="w-[18%]">Sabtu (Weekend)</TableHead>
                  <TableHead className="w-[16%] text-center">Diskon Promo</TableHead>
                  <TableHead className="w-[10%] text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && villas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center">
                      <div className="flex items-center justify-center gap-2 text-muted-foreground">
                        <Loader2 className="h-5 w-5 animate-spin" />
                        <span>{titles.general.loading}...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : villas.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      Tidak ada data villa ditemukan.
                    </TableCell>
                  </TableRow>
                ) : (
                  villas.map((villa) => {
                    const isSelected = selectedVilla?.id === villa.id
                    const weekday =
                      villa.public_base_price?.price_weekday ??
                      villa.base_price?.price_weekday ??
                      Number(villa.harga_minggu_kamis ?? 0)
                    const friday =
                      villa.public_base_price?.price_friday ??
                      villa.base_price?.price_friday ??
                      Number(villa.harga_jumat ?? 0)
                    const weekend =
                      villa.public_base_price?.price_weekend ??
                      villa.base_price?.price_weekend ??
                      Number(villa.harga_sabtu ?? 0)
                    const discList = villa.discounts || villa.diskon || []
                    const activeDiscountsCount = discList.length

                    return (
                      <TableRow
                        key={villa.id}
                        onClick={() => handleSelectVilla(villa)}
                        className={`cursor-pointer transition-colors ${isSelected
                          ? 'bg-primary/5 border-l-4 border-l-primary font-medium hover:bg-primary/10'
                          : 'hover:bg-muted/50'
                          }`}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`p-2 rounded-md ${isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                                }`}
                            >
                              <Building2 className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-semibold text-foreground flex items-center gap-2">
                                {villa.nama_villa}
                                {isSelected && (
                                  <Badge variant="default" className="text-[10px] px-1.5 py-0 h-4">
                                    Aktif Dipilih
                                  </Badge>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground">/{villa.slug}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {formatRupiah(weekday)}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {formatRupiah(friday)}
                        </TableCell>
                        <TableCell className="font-mono text-sm">
                          {formatRupiah(weekend)}
                        </TableCell>
                        <TableCell className="text-center">
                          {activeDiscountsCount > 0 ? (
                            <Badge
                              variant="secondary"
                              className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20 text-xs"
                            >
                              <Sparkles className="w-3 h-3 mr-1" />
                              {activeDiscountsCount} Promo
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={isSelected ? 'default' : 'outline'}
                            onClick={(e) => {
                              e.stopPropagation()
                              handleSelectVilla(villa)
                            }}
                            className="h-8 px-3"
                          >
                            {isSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5 mr-1" />
                                Dipilih
                              </>
                            ) : (
                              'Atur Harga'
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>

            {/* Pagination Section */}
            <div className="flex items-center justify-between py-3.5 px-4 border-t bg-muted/20">
              <div className="text-xs text-muted-foreground">
                Showing {villas.length} villa
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1 || loading}
                  className="h-8 text-xs"
                >
                  Prev
                </Button>
                <span className="text-xs font-medium px-2">
                  page {page} dari {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages || loading}
                  className="h-8 text-xs"
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* 2. FORMULIR PENGATURAN HARGA & DISKON (DIPINDAHKAN DARI FORM KATALOG) */}
        <div ref={formRef} className="space-y-4 pt-2">
          {selectedVilla ? (
            <div className="space-y-4">
              {/* Form Title Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-4 rounded-lg bg-card border">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg bg-primary/10 text-primary">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold">
                      <span className="text-primary">{selectedVilla.nama_villa}</span>
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  {isFormModified && (
                    <Badge variant="outline" className="border-amber-500/30 text-amber-600 bg-amber-500/10 text-xs">
                      Ada perubahan belum disimpan
                    </Badge>
                  )}
                  {formLoading && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Memuat data harga...
                    </div>
                  )}
                </div>
              </div>

              {/* Harga Dasar Menginap (Base Price) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Tag className="w-4 h-4 text-primary" />
                    Harga Dasar Menginap (Base Price)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <PriceInput
                      value={priceWeekday}
                      onChange={(val) => setPriceWeekday(val)}
                      label="Harga Minggu - Kamis (Weekday)"
                      disabled={formLoading || saving}
                    />
                    <PriceInput
                      value={priceFriday}
                      onChange={(val) => setPriceFriday(val)}
                      label="Harga Hari Jumat"
                      disabled={formLoading || saving}
                    />
                    <PriceInput
                      value={priceWeekend}
                      onChange={(val) => setPriceWeekend(val)}
                      label="Harga Hari Sabtu (Weekend)"
                      disabled={formLoading || saving}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Diskon Promo (DiscountsSection) */}
              <DiscountsSection
                discounts={discounts}
                hargaMingguKamis={priceWeekday.toString()}
                hargaJumat={priceFriday.toString()}
                hargaSabtu={priceWeekend.toString()}
                onUpdate={(newDiscounts) => setDiscounts(newDiscounts)}
              />

              {/* Aturan Musim (High Season) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    Aturan Musim (High Season)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pricingRules.map((rule, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-6 gap-2 border rounded-lg p-3">
                      <Input
                        placeholder="Nama (mis. Libur Natal)"
                        value={rule.name || ''}
                        onChange={(e) => {
                          const updated = [...pricingRules];
                          updated[index] = { ...updated[index], name: e.target.value };
                          setPricingRules(updated);
                        }}
                      />
                      <Input
                        type="date"
                        value={rule.start_date || ''}
                        onChange={(e) => {
                          const updated = [...pricingRules];
                          updated[index] = { ...updated[index], start_date: e.target.value };
                          setPricingRules(updated);
                        }}
                      />
                      <Input
                        type="date"
                        value={rule.end_date || ''}
                        onChange={(e) => {
                          const updated = [...pricingRules];
                          updated[index] = { ...updated[index], end_date: e.target.value };
                          setPricingRules(updated);
                        }}
                      />
                      <select
                        className="border rounded px-2"
                        value={rule.adjustment_type || 'percentage'}
                        onChange={(e) => {
                          const updated = [...pricingRules];
                          updated[index] = { ...updated[index], adjustment_type: e.target.value };
                          setPricingRules(updated);
                        }}
                      >
                        <option value="percentage">Persentase (%)</option>
                        <option value="fixed_amount">Nominal (Rp)</option>
                        <option value="fixed_price">Harga Tetap (Rp)</option>
                      </select>
                      <Input
                        type="number"
                        placeholder="Nilai"
                        value={rule.adjustment_value ?? 0}
                        onChange={(e) => {
                          const updated = [...pricingRules];
                          updated[index] = { ...updated[index], adjustment_value: Number(e.target.value) || 0 };
                          setPricingRules(updated);
                        }}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setPricingRules(pricingRules.filter((_, i) => i !== index))}
                        className="text-destructive"
                      >
                        Hapus
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() =>
                      setPricingRules([
                        ...pricingRules,
                        {
                          name: 'Musim Libur',
                          start_date: '',
                          end_date: '',
                          adjustment_type: 'percentage',
                          adjustment_value: 20,
                          priority: 10,
                        },
                      ])
                    }
                  >
                    Tambah Aturan Musim
                  </Button>
                  <p className="text-xs text-muted-foreground">
                    Aturan ini akan menaikkan/menyesuaikan harga pada rentang tanggal tertentu (mis. musim liburan).
                  </p>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 p-4 ">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetForm}
                  disabled={saving || !isFormModified || formLoading}
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Reset
                </Button>
                <Button
                  type="button"
                  onClick={handleSavePricing}
                  disabled={saving || !isFormModified || formLoading}
                  className="bg-primary hover:bg-primary/90 min-w-[170px]"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Simpan
                    </>
                  )}
                </Button>
              </div>
            </div>
          ) : (
            <Card className="p-8 text-center border-dashed">
              <div className="flex flex-col items-center justify-center gap-2">
                <Building2 className="w-8 h-8 text-muted-foreground/60" />
                <p className="text-sm font-medium text-muted-foreground">
                  Pilih salah satu villa di tabel atas untuk mulai mengatur harga dan promo diskon.
                </p>
              </div>
            </Card>
          )}
        </div>
      </div>
    </AdminLayout>
  )
}
