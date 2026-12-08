import React, { useMemo } from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
  SortingState,
  getSortedRowModel,
  RowSelectionState,
} from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, ArrowUpDown, Trash2, AlertCircle } from 'lucide-react';
import { Role } from '@/api/RoleApiClient';

interface RolesTableProps {
  roles: Role[];
  loading: boolean;
  onRowClick: (role: Role) => void;
  onBulkDelete?: (ids: number[]) => Promise<void>;
}

export default function RolesTable({
  roles,
  loading,
  onRowClick,
  onBulkDelete,
}: RolesTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [isDeleting, setIsDeleting] = React.useState(false);

  const columns = useMemo<ColumnDef<Role>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
          />
        ),
        size: 50,
      },
      {
        accessorKey: 'name',
        header: ({ column }) => (
          <div className="flex items-center gap-2">
            Role Name
            <Button
              variant="ghost"
              size="sm"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="-ml-3 h-8 w-8 p-0 hover:bg-transparent"
            >
              <ArrowUpDown className={`h-4 w-4 ${column.getIsSorted() ? 'text-foreground' : 'text-muted-foreground'}`} />
            </Button>
          </div>
        ),
        cell: (info) => info.getValue() || '-',
      },
      {
        accessorKey: 'permissions',
        header: 'Permissions',
        cell: (info) => {
          const permissions = info.getValue() as any[];
          return permissions && permissions.length > 0 ? `${permissions.length} permission${permissions.length > 1 ? 's' : ''}` : 'None';
        },
      },
      {
        accessorKey: 'created_at',
        header: ({ column }) => (
          <div className="flex items-center gap-2">
            Created
            <Button
              variant="ghost"
              size="sm"
              onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
              className="-ml-3 h-8 w-8 p-0 hover:bg-transparent"
            >
              <ArrowUpDown className={`h-4 w-4 ${column.getIsSorted() ? 'text-foreground' : 'text-muted-foreground'}`} />
            </Button>
          </div>
        ),
        cell: (info) => {
          const date = new Date(info.getValue() as string);
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onRowClick(row.original)}
          >
            View
          </Button>
        ),
      },
    ],
    []
  );

  const table = useReactTable({
    data: roles,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      rowSelection,
    },
  });

  const selectedRowIds = Object.entries(rowSelection)
    .filter(([_, selected]) => selected)
    .map((entry) => {
      const rowIndex = parseInt(entry[0]);
      return roles[rowIndex]?.id;
    })
    .filter(Boolean) as number[];

  const handleBulkDelete = async () => {
    if (!onBulkDelete || selectedRowIds.length === 0) return;

    try {
      setIsDeleting(true);
      await onBulkDelete(selectedRowIds);
      setRowSelection({});
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Bulk Delete Toolbar */}
      {selectedRowIds.length > 0 && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{selectedRowIds.length} row{selectedRowIds.length > 1 ? 's' : ''} selected</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRowSelection({})}
              >
                Clear
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleBulkDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Selected
                  </>
                )}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Table */}
      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="bg-muted/50">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="px-4 py-8 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : roles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="px-4 py-8 text-center text-muted-foreground">
                  No roles found
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className={
                    row.getIsSelected()
                      ? 'bg-primary/10 transition-colors'
                      : ''
                  }
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
