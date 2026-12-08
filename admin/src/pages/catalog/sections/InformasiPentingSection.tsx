import React from 'react'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { ProsConsSection } from '@/components/ProsConsSection'
import { KatalogFormData } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function InformasiPentingSection({ formData, setFormData }: Props) {
  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          {/* Pros & Cons Section (Kelebihan & Kekurangan Villa) */}
          <ProsConsSection
            advantages={formData.kelebihan || []}
            disadvantages={formData.kekurangan || []}
            onAdvantagesChange={(kelebihan) => setFormData((prev) => ({ ...prev, kelebihan }))}
            onDisadvantagesChange={(kekurangan) => setFormData((prev) => ({ ...prev, kekurangan }))}
          />

          <FieldSeparator />

          {/* Catatan Tambahan / Catatan Admin */}
          <Field>
            <FieldLabel htmlFor="additional">Catatan Tambahan / Catatan Internal Admin</FieldLabel>
            <Textarea
              id="additional"
              value={formData.additional}
              onChange={(e) => setFormData((prev) => ({ ...prev, additional: e.target.value }))}
              placeholder="Tuliskan catatan penting mengenai akses jalan, kondisi sekitar, instruksi khusus untuk tamu, atau catatan internal..."
              rows={4}
            />
            <FieldDescription>
              Catatan ini dapat ditampilkan pada halaman detail katalog maupun sebagai panduan tim admin saat melayani tamu.
            </FieldDescription>
          </Field>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
