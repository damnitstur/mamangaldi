import React from 'react'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import titles from '@/config/titles.json'

interface BookingsFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  filterStatus: string
  onStatusChange: (value: string) => void
}

export default function BookingsFilters({
  searchQuery,
  onSearchChange,
  filterStatus,
  onStatusChange,
}: BookingsFiltersProps) {
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSearchChange(e.target.value)
  }

  const handleStatusChange = (val: string) => {
    onStatusChange(val === 'all' ? '' : val)
  }

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label>{titles.pages.bookings.filters.searchLabel}</Label>
          <Input
            placeholder={titles.pages.bookings.filters.searchPlaceholder}
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
        <div>
          <Label>{titles.pages.bookings.filters.statusLabel}</Label>
          <Select value={filterStatus || 'all'} onValueChange={handleStatusChange}>
            <SelectTrigger>
              <SelectValue placeholder={titles.pages.bookings.filters.statusPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{titles.pages.bookings.filters.allStatuses}</SelectItem>
              <SelectItem value="pending">{titles.pages.bookings.form.statusOptions.pending}</SelectItem>
              <SelectItem value="approved">{titles.pages.bookings.form.statusOptions.approved}</SelectItem>
              <SelectItem value="draft">{titles.pages.bookings.form.statusOptions.draft}</SelectItem>
              <SelectItem value="cancel">{titles.pages.bookings.form.statusOptions.cancel}</SelectItem>
              <SelectItem value="refund">{titles.pages.bookings.form.statusOptions.refund}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </Card>
  )
}
