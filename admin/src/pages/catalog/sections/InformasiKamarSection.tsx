import React from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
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
import { PriceInput } from '@/components/PriceInput'
import { Plus, Trash2, BedDouble } from 'lucide-react'
import { KatalogFormData, RoomConfiguration, RoomBed } from '@/types/Katalog'

interface Props {
  formData: KatalogFormData
  setFormData: React.Dispatch<React.SetStateAction<KatalogFormData>>
}

export function InformasiKamarSection({ formData, setFormData }: Props) {
  const rooms = formData.rooms || []

  // Tambah Kamar Baru
  const handleAddRoom = () => {
    const nextRoomNumber = rooms.length + 1
    const newRoom: RoomConfiguration = {
      name: `Kamar ${nextRoomNumber} (Lantai 1)`,
      floor: 1,
      capacity: 2,
      bathroom_type: 'ensuite',
      beds: [
        {
          type: 'double',
          bed_type: 'double',
          count: 1,
          quantity: 1,
          size: '120x200cm',
        },
      ],
    }
    setFormData((prev) => ({
      ...prev,
      rooms: [...(prev.rooms || []), newRoom],
      bedroom: String((prev.rooms || []).length + 1),
    }))
  }

  // Hapus Kamar
  const handleRemoveRoom = (roomIndex: number) => {
    const updated = rooms.filter((_, idx) => idx !== roomIndex)
    setFormData((prev) => ({
      ...prev,
      rooms: updated,
      bedroom: String(Math.max(1, updated.length)),
    }))
  }

  // Update Field Kamar
  const handleUpdateRoom = (roomIndex: number, field: keyof RoomConfiguration, value: any) => {
    const updated = [...rooms]
    updated[roomIndex] = { ...updated[roomIndex], [field]: value }
    setFormData((prev) => ({ ...prev, rooms: updated }))
  }

  // Tambah Bed di Kamar Tertentu
  const handleAddBedToRoom = (roomIndex: number) => {
    const updated = [...rooms]
    const currentBeds = updated[roomIndex].beds || []
    const newBed: RoomBed = {
      type: 'single',
      bed_type: 'single',
      count: 1,
      quantity: 1,
      size: '100x200cm',
    }
    updated[roomIndex] = {
      ...updated[roomIndex],
      beds: [...currentBeds, newBed],
    }
    setFormData((prev) => ({ ...prev, rooms: updated }))
  }

  // Hapus Bed dari Kamar
  const handleRemoveBedFromRoom = (roomIndex: number, bedIndex: number) => {
    const updated = [...rooms]
    updated[roomIndex] = {
      ...updated[roomIndex],
      beds: (updated[roomIndex].beds || []).filter((_, bIdx) => bIdx !== bedIndex),
    }
    setFormData((prev) => ({ ...prev, rooms: updated }))
  }

  // Update Bed di Kamar
  const handleUpdateBed = (roomIndex: number, bedIndex: number, field: keyof RoomBed, value: any) => {
    const updated = [...rooms]
    const roomBeds = [...(updated[roomIndex].beds || [])]
    roomBeds[bedIndex] = {
      ...roomBeds[bedIndex],
      [field]: value,
      ...(field === 'type' ? { bed_type: value } : {}),
      ...(field === 'count' ? { quantity: value } : {}),
    }
    updated[roomIndex] = { ...updated[roomIndex], beds: roomBeds }
    setFormData((prev) => ({ ...prev, rooms: updated }))
  }

  return (
    <div className="py-6">
      <FieldGroup>
        <FieldSet>
          {/* Ringkasan Jumlah Kamar Tidur & Kamar Mandi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="bedroom">Total Jumlah Kamar Tidur *</FieldLabel>
              <Input
                id="bedroom"
                type="number"
                min="1"
                value={formData.bedroom}
                onChange={(e) => setFormData((prev) => ({ ...prev, bedroom: e.target.value }))}
                placeholder="Contoh: 3"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="bathroom">Total Jumlah Kamar Mandi *</FieldLabel>
              <Input
                id="bathroom"
                type="number"
                min="1"
                value={formData.bathroom}
                onChange={(e) => setFormData((prev) => ({ ...prev, bathroom: e.target.value }))}
                placeholder="Contoh: 3"
                required
              />
            </Field>
          </div>

          <FieldSeparator />

          {/* Header & Daftar Kamar */}
          <div className="flex items-center justify-between">
            <FieldLegend className="mb-0">Daftar Konfigurasi Kamar ({rooms.length})</FieldLegend>
            <Button type="button" size="sm" onClick={handleAddRoom} className="gap-1.5 h-8 text-xs">
              <Plus className="w-4 h-4" />
              Tambah Kamar
            </Button>
          </div>

          {rooms.length === 0 ? (
            <div className="p-6 text-center border border-dashed rounded-lg text-sm text-muted-foreground space-y-2">
              <BedDouble className="w-8 h-8 mx-auto text-muted-foreground/60" />
              <p>Belum ada kamar yang ditambahkan.</p>
              <Button type="button" variant="outline" size="sm" onClick={handleAddRoom}>
                + Tambah Kamar Pertama
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {rooms.map((room, roomIdx) => (
                <div
                  key={roomIdx}
                  className="border rounded-xl p-4 md:p-5 space-y-4 bg-muted/10 relative"
                >
                  {/* Header Kamar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold">
                        {roomIdx + 1}
                      </span>
                      <h5 className="font-semibold text-sm text-foreground">
                        {room.name || `Kamar ${roomIdx + 1}`}
                      </h5>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveRoom(roomIdx)}
                      className="h-8 px-2 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="w-4 h-4 mr-1" />
                      Hapus Kamar
                    </Button>
                  </div>

                  {/* Form Data Kamar */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <Field>
                      <FieldLabel className="text-xs">Nama & Identitas Kamar</FieldLabel>
                      <Input
                        value={room.name}
                        onChange={(e) => handleUpdateRoom(roomIdx, 'name', e.target.value)}
                        placeholder="Contoh: Kamar 1 (Lantai 1) / Master Bedroom"
                        className="text-sm"
                      />
                    </Field>

                    <Field>
                      <FieldLabel className="text-xs">Posisi Lantai</FieldLabel>
                      <Input
                        type="number"
                        min="1"
                        value={room.floor || 1}
                        onChange={(e) =>
                          handleUpdateRoom(roomIdx, 'floor', parseInt(e.target.value) || 1)
                        }
                        placeholder="1"
                        className="text-sm"
                      />
                    </Field>

                    <Field>
                      <FieldLabel className="text-xs">Kamar Mandi</FieldLabel>
                      <Select
                        value={room.bathroom_type || 'ensuite'}
                        onValueChange={(val) => handleUpdateRoom(roomIdx, 'bathroom_type', val)}
                      >
                        <SelectTrigger className="text-sm">
                          <SelectValue placeholder="Pilih Tipe Kamar Mandi" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ensuite">Kamar Mandi Dalam (Ensuite)</SelectItem>
                          <SelectItem value="shared">Kamar Mandi Luar / Bersama</SelectItem>
                          <SelectItem value="none">Tanpa Kamar Mandi</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>

                  {/* Tempat Tidur di Kamar Ini */}
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <FieldLabel className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Tempat Tidur di Kamar Ini ({room.beds?.length || 0})
                      </FieldLabel>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleAddBedToRoom(roomIdx)}
                        className="h-7 text-xs gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Kasur
                      </Button>
                    </div>

                    {(room.beds || []).length === 0 ? (
                      <p className="text-xs text-muted-foreground italic py-1">
                        Belum ada kasur di kamar ini. Klik "+ Tambah Kasur".
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {room.beds.map((bed, bedIdx) => (
                          <div
                            key={bedIdx}
                            className="flex flex-wrap items-center gap-3 p-2.5 rounded-lg bg-background border text-xs"
                          >
                            {/* Tipe Kasur */}
                            <div className="flex-1 min-w-[140px]">
                              <Select
                                value={bed.type || 'double'}
                                onValueChange={(val) => handleUpdateBed(roomIdx, bedIdx, 'type', val)}
                              >
                                <SelectTrigger className="h-8 text-xs">
                                  <SelectValue placeholder="Tipe Kasur" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="king">King (180x200cm)</SelectItem>
                                  <SelectItem value="queen">Queen (160x200cm)</SelectItem>
                                  <SelectItem value="double">Double (120x200cm)</SelectItem>
                                  <SelectItem value="single">Single (100x200cm)</SelectItem>
                                  <SelectItem value="bunk">Bunk Bed (Kasur Tingkat)</SelectItem>
                                  <SelectItem value="sofa">Sofa Bed</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>

                            {/* Jumlah Kasur */}
                            <div className="w-24">
                              <Input
                                type="number"
                                min="1"
                                value={bed.count || bed.quantity || 1}
                                onChange={(e) =>
                                  handleUpdateBed(
                                    roomIdx,
                                    bedIdx,
                                    'count',
                                    parseInt(e.target.value) || 1
                                  )
                                }
                                className="h-8 text-xs text-center"
                                placeholder="Qty"
                              />
                            </div>

                            {/* Ukuran Kasur Kustom/Keterangan */}
                            <div className="flex-1 min-w-[130px]">
                              <Input
                                value={bed.size || ''}
                                onChange={(e) =>
                                  handleUpdateBed(roomIdx, bedIdx, 'size', e.target.value)
                                }
                                placeholder="Ukuran / Keterangan (cth: 180x200cm)"
                                className="h-8 text-xs"
                              />
                            </div>

                            {/* Hapus Kasur */}
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveBedFromRoom(roomIdx, bedIdx)}
                              className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <FieldSeparator />

          {/* Pengaturan Extra Bed */}
          <FieldLegend>Pengaturan Extra Bed (Kasur Tambahan)</FieldLegend>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PriceInput
              value={formData.biaya_extrabed || 0}
              onChange={(val) => setFormData((prev) => ({ ...prev, biaya_extrabed: val }))}
              label="Biaya Tambahan per Extra Bed (Rp)"
            />

            <Field>
              <FieldLabel htmlFor="max_extrabed">Maksimal Penambahan Extra Bed (Unit)</FieldLabel>
              <Input
                id="max_extrabed"
                type="number"
                min="0"
                value={formData.max_extrabed}
                onChange={(e) => setFormData((prev) => ({ ...prev, max_extrabed: e.target.value }))}
                placeholder="Contoh: 5"
              />
              <FieldDescription>
                Jumlah kasur tambahan maksimal yang dapat disediakan oleh villa.
              </FieldDescription>
            </Field>
          </div>
        </FieldSet>
      </FieldGroup>
    </div>
  )
}
