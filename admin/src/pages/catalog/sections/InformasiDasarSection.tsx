import React from 'react'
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

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function InformasiDasarSection({ formData, setFormData }: Props) {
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
                value={formData.property_type || 'villa'}
                onValueChange={(value) => setFormData((prev) => ({ ...prev, property_type: value }))}
              >
                <SelectTrigger id="property_type">
                  <SelectValue placeholder="Pilih Tipe Properti" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="villa">Villa</SelectItem>
                  <SelectItem value="apartment">Apartemen</SelectItem>
                  <SelectItem value="glamping">Glamping</SelectItem>
                  <SelectItem value="cabin">Kabin</SelectItem>
                  <SelectItem value="cottage">Cottage</SelectItem>
                  <SelectItem value="house">Rumah / Homestay</SelectItem>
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
