import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PriceInput } from '@/components/PriceInput'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { X, Plus } from 'lucide-react'
import { Discount } from '@/types/Katalog'
import { formatRupiah } from '@/utils/formatters'
import { useTitles } from '@/hooks/useTitles'

interface DiscountsSectionProps {
  discounts: Discount[]
  hargaMingguKamis: string
  hargaJumat: string
  hargaSabtu: string
  onUpdate: (discounts: Discount[]) => void
}

export function DiscountsSection({
  discounts,
  hargaMingguKamis,
  hargaJumat,
  hargaSabtu,
  onUpdate,
}: DiscountsSectionProps) {
  const titles = useTitles()
  const handleAdd = () => {
    onUpdate([
      ...discounts,
      {
        discount_type: 'percentage',
        discount: 0,
      },
    ])
  }

  const handleRemove = (index: number) => {
    onUpdate(discounts.filter((_, i) => i !== index))
  }

  const handleChange = (index: number, field: keyof Discount, value: any) => {
    const updated = [...discounts]
    updated[index] = { ...updated[index], [field]: value }
    onUpdate(updated)
  }

  const getBasePrice = (date: string, dayType: 'menggunakan-range' | 'single' = 'single') => {
    const baseHargaMingguKamis = parseInt(hargaMingguKamis) || 0
    const baseHargaJumat = parseInt(hargaJumat) || 0
    const baseHargaSabtu = parseInt(hargaSabtu) || 0

    if (!date) return baseHargaMingguKamis

    try {
      const dateObj = new Date(date)
      const dayOfWeek = dateObj.getDay()

      if (dayOfWeek === 5) {
        return baseHargaJumat || baseHargaMingguKamis
      } else if (dayOfWeek === 6) {
        return baseHargaSabtu || baseHargaMingguKamis
      } else {
        return baseHargaMingguKamis
      }
    } catch {
      return baseHargaMingguKamis
    }
  }

  const calculateDiscount = (
    basePrice: number,
    discount: number,
    discountType: string
  ) => {
    if (discountType === 'percentage') {
      return {
        amount: basePrice * (discount / 100),
        finalPrice: basePrice * (1 - discount / 100),
      }
    } else {
      return {
        amount: discount,
        finalPrice: basePrice - discount,
      }
    }
  }

  return (
    <Card variant='clean'>
      <CardHeader>
        <CardTitle>{titles.pages.villas.form.sections.pricing}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {discounts.map((disc, index) => {
            const dateToCheck = disc.start_date || disc.date
            const basePrice = getBasePrice(dateToCheck || '')
            const calc = calculateDiscount(basePrice, disc.discount, disc.discount_type)

            return (
              <div key={index} className="border rounded-lg p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-sm">{titles.pages.villas.form.discounts.discount} #{index + 1}</h4>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemove(index)}
                  >
                    <X className="h-4 w-4 text-destructive" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label>{titles.pages.villas.form.discounts.startDate}</Label>
                    <Input
                      type="date"
                      value={disc.start_date || ''}
                      onChange={(e) =>
                        handleChange(index, 'start_date', e.target.value || undefined)
                      }
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>{titles.pages.villas.form.discounts.endDate}</Label>
                    <Input
                      type="date"
                      value={disc.end_date || ''}
                      onChange={(e) =>
                        handleChange(index, 'end_date', e.target.value || undefined)
                      }
                      disabled={!disc.start_date}
                    />
                  </div>
                </div>

                {!disc.start_date && (
                  <div className="grid gap-2">
                    <Label>{titles.pages.villas.form.discounts.singleDate}</Label>
                    <Input
                      type="date"
                      value={disc.date || ''}
                      onChange={(e) =>
                        handleChange(index, 'date', e.target.value || undefined)
                      }
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label>{titles.pages.villas.form.discounts.discountType}</Label>
                    <Select
                      value={disc.discount_type}
                      onValueChange={(value) =>
                        handleChange(index, 'discount_type', value as any)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage">{titles.pages.villas.form.discounts.percentage}</SelectItem>
                        <SelectItem value="fixed">{titles.pages.villas.form.discounts.fixedAmount}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid gap-2">
                    <Label>
                      {disc.discount_type === 'percentage'
                        ? titles.pages.villas.form.discounts.discountAmount + ' (%)'
                        : titles.pages.villas.form.discounts.discountAmount + ' (Rp)'}
                    </Label>
                    {disc.discount_type === 'percentage' ? (
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={disc.discount}
                        onChange={(e) =>
                          handleChange(index, 'discount', parseFloat(e.target.value) || 0)
                        }
                      />
                    ) : (
                      <PriceInput
                        value={disc.discount || 0}
                        onChange={(val) =>
                          handleChange(index, 'discount', val)
                        }
                      />
                    )}
                  </div>
                </div>

                {basePrice > 0 && disc.discount > 0 && (
                  <div className="bg-muted p-3 rounded space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>{titles.pages.villas.form.discounts.basePrice}:</span>
                      <span className="font-semibold">{formatRupiah(basePrice)}</span>
                    </div>
                    <div className="flex justify-between text-green-600">
                      <span>{titles.pages.villas.form.discounts.discount}:</span>
                      <span className="font-semibold">
                        {disc.discount_type === 'percentage'
                          ? `${disc.discount}%`
                          : formatRupiah(disc.discount)}{' '}
                        ({formatRupiah(calc.amount)})
                      </span>
                    </div>
                    <div className="flex justify-between font-semibold border-t pt-2">
                      <span>{titles.pages.villas.form.discounts.finalPrice}:</span>
                      <span className="text-green-600">{formatRupiah(calc.finalPrice)}</span>
                    </div>
                  </div>
                )}
              </div>
            )
          })}

          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleAdd}
          >
            <Plus className="h-4 w-4 mr-2" />
            {titles.pages.villas.form.discounts.addDiscount}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
