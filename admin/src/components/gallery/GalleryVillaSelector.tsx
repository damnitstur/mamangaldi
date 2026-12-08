import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import titles from '@/config/titles.json'

interface VillaItem {
  id: number
  slug?: string
  nama_villa: string
}

interface GalleryVillaSelectorProps {
  villas: VillaItem[]
  selectedVillaId: number | null
  onSelectVilla: (villaId: number) => void
}

export function GalleryVillaSelector({
  villas,
  selectedVillaId,
  onSelectVilla,
}: GalleryVillaSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titles.pages.gallery.selectVilla}</CardTitle>
      </CardHeader>
      <CardContent>
        <Select
          value={selectedVillaId?.toString() || ''}
          onValueChange={(value) => onSelectVilla(parseInt(value))}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Pilih villa..." />
          </SelectTrigger>
          <SelectContent className="max-h-[300px] overflow-y-auto">
            <SelectGroup>
              <SelectLabel>Pilih Villa</SelectLabel>
              {villas.map((villa) => (
                <SelectItem key={villa.id} value={villa.id.toString()}>
                  {villa.nama_villa}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  )
}
