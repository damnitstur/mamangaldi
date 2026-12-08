import React, { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Plus, X, Wind } from 'lucide-react'
import { KatalogFormData } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function FasilitasSection({ formData, setFormData }: Props) {
  const [newFacility, setNewFacility] = useState('')

  const standardFacilities: { key: keyof KatalogFormData; label: string }[] = [
    { key: 'wifi', label: 'Wi-Fi Internet' },
    { key: 'kitchen_set', label: 'Kitchen Set / Peralatan Dapur' },
    { key: 'karaoke', label: 'Karaoke Set' },
    { key: 'water_heater', label: 'Water Heater (Pemanas Air)' },
    { key: 'alat_bbq', label: 'Alat BBQ / Panggangan' },
    { key: 'biliard', label: 'Meja Biliar' },
    { key: 'tenis', label: 'Meja Tenis Meja' },
    { key: 'gathering_space', label: 'Gathering Space / Area Kumpul' },
    { key: 'playground', label: 'Playground (Taman Bermain Anak)' },
    { key: 'smart_tv', label: 'Smart TV' },
  ]

  const handleAddCustomFacility = () => {
    const trimmed = newFacility.trim()
    if (!trimmed) return
    if (formData.custom_facilities?.includes(trimmed)) {
      setNewFacility('')
      return
    }
    setFormData((prev) => ({
      ...prev,
      custom_facilities: [...(prev.custom_facilities || []), trimmed],
    }))
    setNewFacility('')
  }

  const handleRemoveCustomFacility = (facilityToRemove: string) => {
    setFormData((prev) => ({
      ...prev,
      custom_facilities: (prev.custom_facilities || []).filter((f) => f !== facilityToRemove),
    }))
  }

  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          <FieldLegend>Fasilitas Standar</FieldLegend>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {standardFacilities.map(({ key, label }) => (
              <Field
                key={key}
                orientation="horizontal"
                className="justify-between p-3 rounded-lg border bg-muted/20 hover:bg-muted/40 transition-colors"
              >
                <FieldLabel htmlFor={key} className="cursor-pointer text-xs font-medium pr-2">
                  {label}
                </FieldLabel>
                <Switch
                  id={key}
                  checked={Boolean((formData as any)[key])}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      [key]: checked,
                    }))
                  }
                />
              </Field>
            ))}

            {/* AC (Air Conditioner) dengan keterangan/catatan khusus */}
            <div className="col-span-2 sm:col-span-2 md:col-span-3 rounded-lg border bg-muted/20 p-3 space-y-3 transition-colors">
              <div className="flex items-center justify-between gap-2">
                <FieldLabel htmlFor="ac" className="cursor-pointer text-xs font-medium flex items-center gap-1.5">
                  <Wind className="w-3.5 h-3.5 text-muted-foreground" />
                  AC (Air Conditioner)
                </FieldLabel>
                <Switch
                  id="ac"
                  checked={Boolean(formData.ac)}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      ac: checked,
                    }))
                  }
                />
              </div>

              {formData.ac && (
                <div className="pt-1 space-y-1.5">
                  <FieldLabel htmlFor="ac_notes" className="text-[11px] text-muted-foreground">
                    Keterangan / Catatan AC
                  </FieldLabel>
                  <Input
                    id="ac_notes"
                    value={formData.ac_notes || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        ac_notes: e.target.value,
                      }))
                    }
                    placeholder="Contoh: AC di 4 kamar tidur, atau hanya kamar utama & ruang keluarga..."
                    className="text-sm bg-background"
                  />
                </div>
              )}
            </div>
          </div>

          <FieldSeparator />

          <FieldLegend>Fasilitas Tambahan</FieldLegend>
          <div className="flex gap-2 max-w-md">
            <Input
              value={newFacility}
              onChange={(e) => setNewFacility(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleAddCustomFacility()
                }
              }}
              placeholder="Ketik nama fasilitas baru..."
              className="text-sm"
            />
            <Button
              type="button"
              onClick={handleAddCustomFacility}
              disabled={!newFacility.trim()}
              className="gap-1 shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tambah
            </Button>
          </div>

          {formData.custom_facilities && formData.custom_facilities.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-2">
              {formData.custom_facilities.map((fac, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 shadow-2xs"
                >
                  {fac}
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomFacility(fac)}
                    className="hover:bg-primary/20 rounded-full p-0.5 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground italic">
              Belum ada fasilitas lain..
            </p>
          )}
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
