import React from 'react'
import { Input } from '@/components/ui/input'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Car, Bike } from 'lucide-react'
import { KatalogFormData } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function InformasiParkirSection({ formData, setFormData }: Props) {
  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Kapasitas Mobil */}
            <Field>
              <FieldLabel htmlFor="parkir_mobil" className="flex items-center gap-2">
                <Car className="w-4 h-4 text-primary" />
                Kapasitas Mobil (Unit) *
              </FieldLabel>
              <Input
                id="parkir_mobil"
                type="number"
                min="0"
                value={formData.parkir_mobil}
                onChange={(e) => setFormData((prev) => ({ ...prev, parkir_mobil: e.target.value }))}
                placeholder="Contoh: 4"
              />
              <FieldDescription>
                Jumlah maksimal mobil yang dapat diparkir di garasi / carport villa.
              </FieldDescription>
            </Field>

            {/* Kapasitas Motor */}
            <Field>
              <FieldLabel htmlFor="parkir_motor" className="flex items-center gap-2">
                <Bike className="w-4 h-4 text-primary" />
                Kapasitas Motor (Unit) *
              </FieldLabel>
              <Input
                id="parkir_motor"
                type="number"
                min="0"
                value={formData.parkir_motor}
                onChange={(e) => setFormData((prev) => ({ ...prev, parkir_motor: e.target.value }))}
                placeholder="Contoh: 10"
              />
              <FieldDescription>
                Jumlah motor yang dapat ditampung di area parkir.
              </FieldDescription>
            </Field>
          </div>

          <FieldSeparator />

          {/* Catatan Area Parkir */}
          <Field>
            <FieldLabel htmlFor="parkir">Deskripsi / Catatan Area Parkir</FieldLabel>
            <Input
              id="parkir"
              value={formData.parkir}
              onChange={(e) => setFormData((prev) => ({ ...prev, parkir: e.target.value }))}
              placeholder="Contoh: Carport tertutup muat 2 mobil + halaman depan muat 4 mobil & 10 motor"
            />
          </Field>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
