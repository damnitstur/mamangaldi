import React from 'react'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { PriceInput } from '@/components/PriceInput'
import { AlertTriangle } from 'lucide-react'
import { KatalogFormData } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function InformasiKolamSection({ formData, setFormData }: Props) {
  const hasPool = formData.pool_type && formData.pool_type !== 'none'

  const handlePoolTypeChange = (val: 'none' | 'private' | 'shared') => {
    setFormData((prev) => ({
      ...prev,
      pool_type: val,
      private_pool: val === 'private',
    }))
  }

  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          {/* Pilihan Kolam */}
          <Field className="max-w-md">
            <FieldLabel htmlFor="pool_type">Fasilitas Kolam Renang *</FieldLabel>
            <Select value={formData.pool_type || 'none'} onValueChange={handlePoolTypeChange}>
              <SelectTrigger id="pool_type">
                <SelectValue placeholder="Pilih Fasilitas Kolam" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak Ada Kolam Renang</SelectItem>
                <SelectItem value="private">Kolam Renang Pribadi (Private Pool)</SelectItem>
                <SelectItem value="shared">Kolam Renang Bersama (Shared Pool)</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          {/* Jika ada kolam, tampilkan detail lengkap */}
          {hasPool && (
            <>
              <FieldSeparator />

              {/* Dimensi Kolam */}
              <FieldLegend>Ukuran & Kedalaman Kolam</FieldLegend>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Field>
                  <FieldLabel htmlFor="pool_length" className="text-xs">Panjang Kolam (meter)</FieldLabel>
                  <Input
                    id="pool_length"
                    type="number"
                    step="0.1"
                    value={formData.pool_length}
                    onChange={(e) => setFormData((prev) => ({ ...prev, pool_length: e.target.value }))}
                    placeholder="Contoh: 8"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="pool_width" className="text-xs">Lebar Kolam (meter)</FieldLabel>
                  <Input
                    id="pool_width"
                    type="number"
                    step="0.1"
                    value={formData.pool_width}
                    onChange={(e) => setFormData((prev) => ({ ...prev, pool_width: e.target.value }))}
                    placeholder="Contoh: 4"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="pool_depth_shallow" className="text-xs">Kedalaman Dangkal (meter)</FieldLabel>
                  <Input
                    id="pool_depth_shallow"
                    type="number"
                    step="0.1"
                    value={formData.pool_depth_shallow}
                    onChange={(e) => setFormData((prev) => ({ ...prev, pool_depth_shallow: e.target.value }))}
                    placeholder="Contoh: 0.8"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="pool_depth_deep" className="text-xs">Kedalaman Dalam (meter)</FieldLabel>
                  <Input
                    id="pool_depth_deep"
                    type="number"
                    step="0.1"
                    value={formData.pool_depth_deep}
                    onChange={(e) => setFormData((prev) => ({ ...prev, pool_depth_deep: e.target.value }))}
                    placeholder="Contoh: 1.6"
                  />
                </Field>
              </div>

              <FieldSeparator />

              {/* Pengaturan Floaties */}
              <FieldLegend>Fasilitas Floaties (Pelampung)</FieldLegend>
              <Field orientation="horizontal" className="justify-between p-3 rounded-lg border bg-muted/20">
                <div>
                  <FieldLabel htmlFor="floaties_included" className="cursor-pointer text-sm font-medium">
                    Sediakan Fasilitas Floaties?
                  </FieldLabel>
                  <FieldDescription>
                    {formData.floaties_included ? 'Tersedia di villa' : 'Tidak tersedia fasilitas floaties'}
                  </FieldDescription>
                </div>
                <Switch
                  id="floaties_included"
                  checked={Boolean(formData.floaties_included)}
                  onCheckedChange={(checked) =>
                    setFormData((prev) => ({
                      ...prev,
                      floaties_included: checked,
                      floaties: checked,
                    }))
                  }
                />
              </Field>

              {formData.floaties_included && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center pt-2">
                  <Field orientation="horizontal" className="justify-between p-3 rounded-lg border bg-muted/20">
                    <div>
                      <FieldLabel htmlFor="floaties_is_free" className="cursor-pointer text-sm font-medium">
                        Free Floaties (Gratis)?
                      </FieldLabel>
                      <FieldDescription>
                        {formData.floaties_is_free ? 'Gratis tanpa biaya tambahan' : 'Dikenakan biaya sewa tambahan'}
                      </FieldDescription>
                    </div>
                    <Switch
                      id="floaties_is_free"
                      checked={Boolean(formData.floaties_is_free)}
                      onCheckedChange={(checked) =>
                        setFormData((prev) => ({
                          ...prev,
                          floaties_is_free: checked,
                        }))
                      }
                    />
                  </Field>

                  {!formData.floaties_is_free && (
                    <PriceInput
                      value={formData.floaties_fee || 0}
                      onChange={(val) => setFormData((prev) => ({ ...prev, floaties_fee: val }))}
                      label="Biaya Sewa Floaties (Rp)"
                    />
                  )}
                </div>
              )}

              <FieldSeparator />

              {/* Ketentuan Kolam Renang */}
              <Field>
                <FieldLabel htmlFor="pool_rules" className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-500" />
                  Ketentuan Kolam Renang & Denda Pembersihan
                </FieldLabel>
                <Textarea
                  id="pool_rules"
                  value={formData.pool_rules}
                  onChange={(e) => setFormData((prev) => ({ ...prev, pool_rules: e.target.value }))}
                  placeholder="Tuliskan aturan keselamatan, jam operasional kolam, dan sanksi denda jika terjadi kerusakan/pencemaran air kolam..."
                  rows={4}
                />
                <FieldDescription>
                  Tuliskan aturan keselamatan, jam operasional kolam, dan sanksi denda jika terjadi kerusakan/pencemaran air kolam.
                </FieldDescription>
              </Field>
            </>
          )}
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
