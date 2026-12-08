import React from 'react'
import { Button } from '@/components/ui/button'
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerClose,
} from '@/components/ui/drawer'
import { Loader2 } from 'lucide-react'
import { Villa } from '@/api/VillaApiClient'
import { useTitles } from '@/hooks/useTitles'

interface VillaDeleteConfirmProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  villa: Villa | null
  onConfirm: () => void
  loading: boolean
}

export function KatalogDeleteConfirm({
  open,
  onOpenChange,
  villa,
  onConfirm,
  loading,
}: VillaDeleteConfirmProps) {
  const titles = useTitles()
  
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{titles.pages.villas.delete.title}</DrawerTitle>
          <DrawerDescription>
            {titles.pages.villas.delete.description} <strong>{villa?.nama_villa}</strong>{titles.pages.villas.delete.descriptionSuffix}
          </DrawerDescription>
        </DrawerHeader>
        <DrawerFooter>
          <Button variant="destructive" onClick={onConfirm} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {titles.pages.villas.delete.button}
          </Button>
          <DrawerClose asChild>
            <Button variant="outline">{titles.pages.villas.delete.cancel}</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
