import React from 'react'
import { Button } from '@/components/ui/button'
import { Filter } from 'lucide-react'
import { GALLERY_CATEGORIES } from './galleryConstants'

interface GalleryCategoryFilterProps {
  totalCount: number
  categoryCounts: Record<string, number>
  selectedCategory: string
  onSelectCategory: (category: string) => void
}

export function GalleryCategoryFilter({
  totalCount,
  categoryCounts,
  selectedCategory,
  onSelectCategory,
}: GalleryCategoryFilterProps) {
  if (totalCount === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5 pb-3 border-b">
      <div className="flex items-center gap-1 text-xs text-muted-foreground mr-1">
        <Filter className="h-3.5 w-3.5" />
        <span>Filter:</span>
      </div>

      <Button
        type="button"
        variant={selectedCategory === 'all' ? 'default' : 'outline'}
        size="sm"
        className="h-7 text-xs px-2.5 rounded-full"
        onClick={() => onSelectCategory('all')}
      >
        Semua ({totalCount})
      </Button>

      {GALLERY_CATEGORIES.map((cat) => {
        const count = categoryCounts[cat.value] || 0
        if (count === 0 && selectedCategory !== cat.value) return null

        return (
          <Button
            key={cat.value}
            type="button"
            variant={selectedCategory === cat.value ? 'default' : 'outline'}
            size="sm"
            className="h-7 text-xs px-2.5 rounded-full capitalize"
            onClick={() => onSelectCategory(cat.value)}
          >
            {cat.value.replace(/-/g, ' ')} ({count})
          </Button>
        )
      })}
    </div>
  )
}
