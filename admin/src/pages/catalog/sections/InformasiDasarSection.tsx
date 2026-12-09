import React, { useEffect, useState } from 'react'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { KatalogFormData } from '@/types/Katalog'
import { propertyTypeApiClient, PropertyTypeItem } from '@/api/PropertyTypeApiClient'

const FALLBACK_TYPES: PropertyTypeItem[] = [
  { id: 1, slug: 'villa', name: 'Villa', description: '', sort_order: 1, is_active: true },
  { id: 2, slug: 'glamping', name: 'Glamping', description: '', sort_order: 2, is_active: true },
  { id: 3, slug: 'home-stay', name: 'Home Stay', description: '', sort_order: 3, is_active: true },
  { id: 4, slug: 'resort', name: 'Resort', description: '', sort_order: 4, is_active: true },
]

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function InformasiDasarSection({ formData, setFormData }: Props) {
  const [propertyTypes, setPropertyTypes] = useState<PropertyTypeItem[]>(FALLBACK_TYPES)

  useEffect(() => {
    let active = true
    propertyTypeApiClient
      .list(true)
      .then((rows) => {
        if (active && rows.length > 0) {
          setPropertyTypes(rows)
        }
      })
      .catch(() => {
        // fallback ke default taxonomy jika gagal load
      })
    return () => {
      active = false
    }
  }, [])

  const currentType = formData.property_type || 'villa'
  const options = propertyTypes.some((t) => t.slug === currentType)
    ? propertyTypes
    : [
        ...propertyTypes,
        {
          id: -1,
          slug: currentType,
          name: currentType.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          description: '',
          sort_order: 99,
          is_active: true,
        },
      ]

  return (
    <div className='py-6'>
      <FieldGroup >
        <FieldSet>
          <Field>
            <FieldLabel htmlFor="nama_villa">Nama Villa *</FieldLabel>
            <Input
              id="nama_villa"
              value={formData.nama_villa}
              onChange={(e) => setFormData((prev) => ({ ...prev, nama_villa: e.target.value }))}
              placeholder="Contoh: Mamang Aldi 1"
              required
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="tentang_villa">Deskripsi Villa</FieldLabel>
            <Textarea
              id="tentang_villa"
              value={formData.tentang_villa}
              onChange={(e) => setFormData((prev) => ({ ...prev, tentang_villa: e.target.value }))}
              placeholder="Jelaskan keindahan, suasana, dan daya tarik utama villa..."
              rows={3}
            />
          </Field >
          <FieldSeparator />
          <div className="grid grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="property_type">Tipe Properti *</FieldLabel>
              <Select
                value={currentType}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, property_type: value }))}
              >
                <SelectTrigger id="property_type">
                  <SelectValue placeholder="Pilih Tipe Properti" />
                </SelectTrigger>
                <SelectContent>
                  {options.map((t) => (
                    <SelectItem key={t.slug} value={t.slug}>
                      {t.name}{!t.is_active ? ' (Nonaktif)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field >
              <FieldLabel htmlFor="timezone">Zona Waktu *</FieldLabel>
              <Select
                value={formData.timezone || 'Asia/Jakarta'}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, timezone: value }))}
              >
                <SelectTrigger id="timezone">
                  <SelectValue placeholder="Pilih Zona Waktu" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Asia/Jakarta">WIB (Asia/Jakarta)</SelectItem>
                  <SelectItem value="Asia/Makassar">WITA (Asia/Makassar)</SelectItem>
                  <SelectItem value="Asia/Jayapura">WIT (Asia/Jayapura)</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <FieldSeparator />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <Field>
              <FieldLabel htmlFor="luas_total">Luas Villa (m²)</FieldLabel>
              <Input
                id="luas_total"
                type="number"
                step="0.01"
                value={formData.luas_total}
                onChange={(e) => setFormData((prev) => ({ ...prev, luas_total: e.target.value }))}
                placeholder="Contoh: 350"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="jumlah_bangunan">Jumlah Bangunan</FieldLabel>
              <Input
                id="jumlah_bangunan"
                type="number"
                min="1"
                value={formData.jumlah_bangunan}
                onChange={(e) => setFormData((prev) => ({ ...prev, jumlah_bangunan: e.target.value }))}
                placeholder="Contoh: 1"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="jumlah_lantai">Jumlah Lantai</FieldLabel>
              <Input
                id="jumlah_lantai"
                type="number"
                min="1"
                value={formData.jumlah_lantai}
                onChange={(e) => setFormData((prev) => ({ ...prev, jumlah_lantai: e.target.value }))}
                placeholder="Contoh: 2"
              />
            </Field>
          </div>
          <Field >
            <FieldLabel htmlFor="pemandangan">Pemandangan (View)</FieldLabel>
            <Input
              id="pemandangan"
              value={formData.pemandangan}
              onChange={(e) => setFormData((prev) => ({ ...prev, pemandangan: e.target.value }))}
              placeholder="Contoh: View Gunung Pangrango, Hutan Pinus, Kota Bogor"
            />
          </Field>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
