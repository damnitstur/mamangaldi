import React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { HelpCircle, Plus, Trash2, ArrowUp, ArrowDown, Sparkles } from 'lucide-react'
import { KatalogFormData, FaqItem } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

const FAQ_PRESETS: FaqItem[] = [
  {
    question: 'Berapa jam check-in dan check-out di villa ini?',
    answer: 'Waktu check-in standar dimulai pukul 14:00 WIB dan waktu check-out maksimal pukul 12:00 WIB.',
  },
  {
    question: 'Berapa kapasitas maksimal tamu yang diperbolehkan?',
    answer: 'Kapasitas standar adalah untuk keluarga/grup sesuai jumlah kamar. Penambahan tamu di atas kapasitas maksimal dapat menggunakan fasilitas extrabed dengan konfirmasi terlebih dahulu.',
  },
  {
    question: 'Apakah tersedia fasilitas dapur dan peralatan memasak?',
    answer: 'Ya, villa dilengkapi dengan kitchen set, kompor, gas, dispenser air mineral, alat makan, dan perlengkapan masak standar.',
  },
  {
    question: 'Apakah diperbolehkan membawa hewan peliharaan (pets)?',
    answer: 'Kebijakan hewan peliharaan disesuaikan dengan peraturan villa. Harap konfirmasi terlebih dahulu dengan pengelola sebelum kedatangan.',
  },
  {
    question: 'Bagaimana akses jalan menuju lokasi villa?',
    answer: 'Akses jalan dapat dilalui oleh kendaraan roda empat (mobil) hingga ke area parkir villa.',
  },
]

export function FaqSection({ formData, setFormData }: Props) {
  const faqs = formData.faqs || []

  const handleAddFaq = () => {
    setFormData((prev) => ({
      ...prev,
      faqs: [
        ...(prev.faqs || []),
        {
          question: '',
          answer: '',
          sort_order: (prev.faqs || []).length,
        },
      ],
    }))
  }

  const handleRemoveFaq = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      faqs: (prev.faqs || []).filter((_, i) => i !== index),
    }))
  }

  const handleFaqChange = (index: number, field: keyof FaqItem, value: any) => {
    setFormData((prev) => {
      const updated = [...(prev.faqs || [])]
      updated[index] = { ...updated[index], [field]: value }
      return { ...prev, faqs: updated }
    })
  }

  const handleMoveFaq = (index: number, direction: 'up' | 'down') => {
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === faqs.length - 1)
    ) {
      return
    }
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    setFormData((prev) => {
      const items = [...(prev.faqs || [])]
      const temp = items[index]
      items[index] = items[targetIndex]
      items[targetIndex] = temp
      return {
        ...prev,
        faqs: items.map((item, idx) => ({ ...item, sort_order: idx })),
      }
    })
  }

  const handleApplyPreset = () => {
    setFormData((prev) => ({
      ...prev,
      faqs: [...(prev.faqs || []), ...FAQ_PRESETS],
    }))
  }

  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <FieldLegend className="mb-0">Daftar Tanya Jawab FAQ ({faqs.length})</FieldLegend>
            <div className="flex items-center gap-2">
              {faqs.length === 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleApplyPreset}
                  className="text-xs gap-1.5 h-8 border-primary/30 text-primary hover:bg-primary/10"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Template FAQ
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                onClick={handleAddFaq}
                className="text-xs gap-1.5 h-8"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah
              </Button>
            </div>
          </div>

          {faqs.length === 0 ? (
            <div className="p-8 border border-dashed rounded-xl text-center space-y-3 bg-muted/20">
              <div className="p-3 bg-primary/10 text-primary w-fit mx-auto rounded-full">
                <HelpCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">Belum Ada FAQ Ditambahkan</p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleApplyPreset}
                  className="gap-1.5 text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-primary" />
                  Gunakan Template
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleAddFaq}
                  className="gap-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {faqs.map((faq, index) => (
                <div
                  key={index}
                  className="p-4 rounded-xl border bg-muted/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="font-mono text-xs px-2 py-0.5">
                        #{index + 1}
                      </Badge>
                      <span className="text-xs font-semibold text-muted-foreground">
                        Pertanyaan & Jawaban
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMoveFaq(index, 'up')}
                        disabled={index === 0}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                        title="Geser ke atas"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleMoveFaq(index, 'down')}
                        disabled={index === faqs.length - 1}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                        title="Geser ke bawah"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveFaq(index)}
                        className="h-7 w-7 p-0 text-destructive/80 hover:text-destructive hover:bg-destructive/10"
                        title="Hapus pertanyaan ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <Field>
                      <FieldLabel className="text-xs">Pertanyaan (Question) *</FieldLabel>
                      <Input
                        value={faq.question}
                        onChange={(e) => handleFaqChange(index, 'question', e.target.value)}
                        placeholder="Contoh: Apakah villa ini menyediakan fasilitas dapur lengkap?"
                        className="text-sm font-medium"
                      />
                    </Field>

                    <Field>
                      <FieldLabel className="text-xs">Jawaban (Answer) *</FieldLabel>
                      <Textarea
                        value={faq.answer}
                        onChange={(e) => handleFaqChange(index, 'answer', e.target.value)}
                        placeholder="Contoh: Ya, villa dilengkapi dengan kitchen set, kompor gas, dispenser, dan peralatan masak standar."
                        rows={2}
                      />
                    </Field>
                  </div>
                </div>
              ))}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddFaq}
                className="w-full gap-1.5 text-xs py-5 border-dashed"
              >
                <Plus className="w-4 h-4" />
                Tambah Pertanyaan FAQ Lainnya
              </Button>
            </div>
          )}
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
