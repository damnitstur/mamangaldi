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
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { Button } from '@/components/ui/button'
import { Clock, UserCheck, FileText } from 'lucide-react'
import { KatalogFormData } from '@/types/Katalog'
import {
  HOUSE_RULES_TEMPLATE,
  CANCELLATION_POLICY_TEMPLATE,
} from '@/config/bookingGuideTemplate'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function PeraturanOperasionalSection({ formData, setFormData }: Props) {
  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          {/* Status Publikasi */}
          <Field className="max-w-xs">
            <FieldLabel htmlFor="status">Status Katalog *</FieldLabel>
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
            >
              <SelectTrigger id="status">
                <SelectValue placeholder="Pilih status katalog" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft (Belum Ditampilkan)</SelectItem>
                <SelectItem value="published">Published (Aktif & Tampil di Web)</SelectItem>
                <SelectItem value="archived">Archived (Diarsipkan)</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <FieldSeparator />

          {/* Peraturan Villa (House Rules) */}
          <Field>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <FieldLabel htmlFor="house_rules">Peraturan Villa (House Rules)</FieldLabel>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 h-8 text-xs"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, house_rules: HOUSE_RULES_TEMPLATE }))
                }
              >
                <FileText className="w-3.5 h-3.5" />
                Gunakan Template Standar
              </Button>
            </div>
            <Textarea
              id="house_rules"
              value={formData.house_rules}
              onChange={(e) => setFormData((prev) => ({ ...prev, house_rules: e.target.value }))}
              placeholder="Contoh: Check-in jam 14:00, check-out jam 12:00... (atau klik Template Standar di atas untuk isi otomatis)"
              rows={8}
            />
          </Field>

          {/* Kebijakan Pembatalan */}
          <Field>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <FieldLabel htmlFor="cancellation_policy">Kebijakan Pembatalan (Cancellation Policy)</FieldLabel>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-1.5 h-8 text-xs"
                onClick={() =>
                  setFormData((prev) => ({ ...prev, cancellation_policy: CANCELLATION_POLICY_TEMPLATE }))
                }
              >
                <FileText className="w-3.5 h-3.5" />
                Gunakan Template Standar
              </Button>
            </div>
            <Textarea
              id="cancellation_policy"
              value={formData.cancellation_policy}
              onChange={(e) => setFormData((prev) => ({ ...prev, cancellation_policy: e.target.value }))}
              placeholder="Contoh: Pembatalan 14 hari sebelum check-in dikenakan biaya 50%. Pembatalan H-7 tidak ada pengembalian dana... (atau klik Template Standar)"
              rows={8}
            />
          </Field>

          <FieldSeparator />

          {/* Waktu Check-in & Check-out */}
          <FieldLegend className="flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-primary" />
            Waktu Operasional Check-in & Check-out
          </FieldLegend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="checkin_time">Waktu Check-in</FieldLabel>
              <Input
                id="checkin_time"
                value={formData.checkin_time}
                onChange={(e) => setFormData((prev) => ({ ...prev, checkin_time: e.target.value }))}
                placeholder="14:00"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="checkout_time">Waktu Check-out</FieldLabel>
              <Input
                id="checkout_time"
                value={formData.checkout_time}
                onChange={(e) => setFormData((prev) => ({ ...prev, checkout_time: e.target.value }))}
                placeholder="12:00"
              />
            </Field>
          </div>

          <FieldSeparator />

          {/* PIC / Host Properti */}
          <FieldLegend className="flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-primary" />
            Penanggung Jawab (PIC) / Host Properti
          </FieldLegend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="pic_name">Nama PIC / Host</FieldLabel>
              <Input
                id="pic_name"
                value={formData.pic_name}
                onChange={(e) => setFormData((prev) => ({ ...prev, pic_name: e.target.value }))}
                placeholder="Contoh: Pak Budi (Penjaga Villa)"
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="pic_phone">Nomor WhatsApp PIC</FieldLabel>
              <Input
                id="pic_phone"
                value={formData.pic_phone}
                onChange={(e) => setFormData((prev) => ({ ...prev, pic_phone: e.target.value }))}
                placeholder="Contoh: 081234567890"
              />
            </Field>
          </div>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
