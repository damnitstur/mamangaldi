import React from 'react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Edit2, Trash2, Loader2 } from 'lucide-react'
import { Villa } from '@/api/VillaApiClient'
import { useTitles } from '@/hooks/useTitles'
import { formatRupiah } from '@/utils/formatters'

interface VillaTableProps {
  villas: Villa[]
  loading: boolean
  onEdit: (villa: Villa) => void
  onDelete: (villa: Villa) => void
}

export function KatalogTable({ villas, loading, onEdit, onDelete }: VillaTableProps) {
  const titles = useTitles()
  
  return (
    <>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : villas.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">{titles.pages.villas.table.noKatalogs}</p>
          </div>
        ) : (
          <div className="overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{titles.pages.villas.table.headers.name}</TableHead>
                  <TableHead>{titles.pages.villas.table.headers.capacity}</TableHead>
                  <TableHead>{titles.pages.villas.table.headers.bedrooms}</TableHead>
                  <TableHead>{titles.pages.villas.table.headers.bathrooms}</TableHead>
                  <TableHead>{titles.pages.villas.table.headers.status}</TableHead>
                  <TableHead>{titles.pages.villas.table.headers.rating}</TableHead>
                  <TableHead className="text-right"> </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {villas.map((villa) => (
                  <TableRow key={villa.id}>
                    <TableCell className="font-medium">{villa.nama_villa}</TableCell>
                    <TableCell>{villa.kapasitas}</TableCell>
                    <TableCell>{villa.bedroom}</TableCell>
                    <TableCell>{villa.bathroom}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        villa.status === 'published'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                          : villa.status === 'draft'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                          : villa.status === 'archived'
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                          : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
                      }`}>
                        {villa.status}
                      </span>
                    </TableCell>
                    <TableCell>{villa.rating ? Number(villa.rating).toFixed(1) : '-'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => onEdit(villa)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => onDelete(villa)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </>
  )
}
