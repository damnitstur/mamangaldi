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

interface InvoiceFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  filterStatus: string
  onStatusChange: (value: string) => void
}

export default function InvoiceFilters({
  searchQuery,
  onSearchChange,
  filterStatus,
  onStatusChange,
}: InvoiceFiltersProps) {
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
          <Label>{titles.pages.invoices.filters.searchLabel}</Label>
          <Input
            placeholder={titles.pages.invoices.filters.searchPlaceholder}
            value={searchQuery}
            onChange={handleSearchChange}
          />
        </div>
        <div>
          <Label>{titles.pages.invoices.filters.statusLabel}</Label>
          <Select value={filterStatus || 'all'} onValueChange={handleStatusChange}>
            <SelectTrigger>
              <SelectValue placeholder={titles.pages.invoices.filters.statusPlaceholder} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{titles.pages.invoices.filters.allStatuses}</SelectItem>
              <SelectItem value="unpaid">{titles.pages.invoices.form.statusOptions.unpaid}</SelectItem>
              <SelectItem value="partial">{titles.pages.invoices.form.statusOptions.partial}</SelectItem>
              <SelectItem value="paid">{titles.pages.invoices.form.statusOptions.paid}</SelectItem>
              <SelectItem value="overdue">{titles.pages.invoices.form.statusOptions.overdue}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </Card>
  )
}
