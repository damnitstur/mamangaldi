import React, { useMemo } from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
  RowSelectionState,
  getFilteredRowModel,
} from '@tanstack/react-table';

import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';

import { ChevronLeft, ChevronRight, Loader2, ArrowUpDown, Trash2 } from 'lucide-react';

import { Invoice } from '@/api/InvoiceApiClient';
import titles from '@/config/titles.json';

interface InvoiceTableProps {
  invoices: Invoice[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onRowClick: (invoice: Invoice) => void;
  onBulkDelete?: (ids: number[]) => Promise<void>;
}

const formatPrice = (price: number) => `Rp ${(price || 0).toLocaleString('id-ID')}`;

const getStatusColor = (status: string) => {
  switch (status) {
    case 'paid':
      return 'bg-green-100 text-green-800';
    case 'unpaid':
      return 'bg-red-100 text-red-800';
    case 'partial':
      return 'bg-yellow-100 text-yellow-800';
    case 'overdue':
      return 'bg-orange-100 text-orange-800';
    default:
      return 'bg-slate-100 text-slate-800';
  }
};

const formatStatusLabel = (status: string) => {
  const statusOptions = titles.pages.invoices.form.statusOptions as Record<string, string>;
  return statusOptions[status] || status.toUpperCase();
};

export default function InvoiceTable({
  invoices,
  loading,
  page,
  totalPages,
  onPageChange,
  onRowClick,
  onBulkDelete,
}: InvoiceTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [columnFilters, setColumnFilters] = React.useState<any[]>([]);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const columns = useMemo<ColumnDef<Invoice>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
          />
        ),
        size: 50,
      },
      {
        accessorKey: 'invoice_no',
        header: ({ column }) => (
          <div className="flex items-center gap-2">
            {titles.pages.invoices.table.headers.invoiceNo}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>
        ),
        cell: (info) => (
          <span className="font-mono font-medium">{info.getValue() as React.ReactNode}</span>
        ),
      },
      {
        accessorKey: 'customer_name',
        header: ({ column }) => (
          <div className="flex items-center gap-2">
            {titles.pages.invoices.table.headers.customer}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
            >
              <ArrowUpDown className="h-4 w-4" />
            </Button>
          </div>
        ),
        cell: (info) => info.getValue() as React.ReactNode,
      },
      {
        accessorKey: 'villa_name',
        header: titles.pages.invoices.table.headers.villa,
        cell: (info) => info.getValue() as React.ReactNode,
      },
      {
        accessorKey: 'checkin_date',
        header: titles.pages.invoices.table.headers.checkin,
        cell: (info) => new Date(info.getValue() as string).toLocaleDateString('id-ID'),
      },
      {
        accessorKey: 'checkout_date',
        header: titles.pages.invoices.table.headers.checkout,
        cell: (info) => new Date(info.getValue() as string).toLocaleDateString('id-ID'),
      },
      {
        accessorKey: 'total_price',
        header: titles.pages.invoices.table.headers.total,
        cell: (info) => (
          <span className="text-green-600 font-medium">
            {formatPrice(info.getValue() as number)}
          </span>
        ),
      },
      {
        accessorKey: 'paid_amount',
        header: titles.pages.invoices.table.headers.paid,
        cell: (info) => (
          <span className="text-blue-600">{formatPrice(info.getValue() as number)}</span>
        ),
      },
      {
        accessorKey: 'status',
        header: titles.pages.invoices.table.headers.status,
        cell: (info) => (
          <span
            className={`px-2 py-1 rounded-full text-xs ${getStatusColor(
              info.getValue() as string
            )}`}
          >
            {formatStatusLabel(info.getValue() as string)}
          </span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: titles.pages.invoices.table.headers.created,
        cell: (info) => (
          <span className="text-muted-foreground">
            {new Date(info.getValue() as string).toLocaleDateString('id-ID')}
          </span>
        ),
      },
      {
        id: 'actions',
        header: titles.pages.invoices.table.headers.actions,
        cell: ({ row }) => (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                onRowClick(row.original);
              }}
            >
              {titles.pages.invoices.table.viewButton}
            </Button>

          </div>
        ),
      },
    ],
    [onRowClick]
  );

  const table = useReactTable({
    data: invoices,
    columns,
    state: {
      sorting,
      rowSelection,
      columnFilters,
    },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const selectedRows = table.getSelectedRowModel().rows;
  const selectedIds = selectedRows.map((r) => r.original.id);

  const handleBulkDelete = async () => {
    if (!onBulkDelete || selectedIds.length === 0) return;

    if (
      !window.confirm(
        `${titles.pages.invoices.form.messages.deleteConfirm} ${selectedIds.length} item(s)?`
      )
    )
      return;

    try {
      setIsDeleting(true);
      await onBulkDelete(selectedIds);
      setRowSelection({});
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">

      {/* BULK ACTION */}
      {selectedRows.length > 0 && (
        <Alert>
          <div className="flex justify-between">
            <AlertDescription>{selectedRows.length} selected</AlertDescription>
            <div className="flex gap-2">
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                disabled={isDeleting}
              >
                {isDeleting && <Loader2 className="animate-spin mr-2 h-4 w-4" />}
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
              <Button size="sm" variant="outline" onClick={() => setRowSelection({})}>
                Cancel
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* TABLE */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((header) => (
                  <TableHead key={header.id}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {loading && invoices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <Loader2 className="animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={() => onRowClick(row.original)}
                  className="cursor-pointer"
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      onClick={(e) => {
                        if (cell.column.id === 'select') e.stopPropagation();
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  {titles.pages.invoices.table.emptyState}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* PAGINATION */}
        {totalPages > 1 && (
          <div className="flex justify-between p-4 border-t">
            <span>
              {page} / {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page === 1}
                onClick={() => onPageChange(page - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={page === totalPages}
                onClick={() => onPageChange(page + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
