import React from 'react'
import { Input } from '@/components/ui/input'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field"
import { KatalogFormData } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function KapasitasSection({ formData, setFormData }: Props) {
  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Field>
              <FieldLabel htmlFor="kapasitas_max">Kapasitas Maksimal</FieldLabel>
              <Input
                id="kapasitas_max"
                type="number"
                min="1"
                value={formData.kapasitas_max}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    kapasitas_max: e.target.value,
                    // sinkronkan kapasitas dasar jika kosong
                    kapasitas: prev.kapasitas || e.target.value,
                  }))
                }
                placeholder="Contoh: 25"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="kapasitas_rekomendasi">Kapasitas Rekomendasi *</FieldLabel>
              <Input
                id="kapasitas_rekomendasi"
                type="number"
                min="1"
                value={formData.kapasitas_rekomendasi}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    kapasitas_rekomendasi: e.target.value,
                  }))
                }
                placeholder="Contoh: 15"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="kapasitas_dasar">Kapasitas Standar</FieldLabel>
              <Input
                id="kapasitas_dasar"
                type="number"
                min="1"
                value={formData.kapasitas}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    kapasitas: e.target.value,
                  }))
                }
                placeholder="Contoh: 10"
              />
            </Field>
          </div>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
