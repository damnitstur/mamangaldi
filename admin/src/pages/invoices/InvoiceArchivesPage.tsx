import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  MoreVertical,
  Search,
  Trash2,
  FileText,
  CloudUpload,
  Download,
  Eraser,
  RefreshCcw,
  AlertCircle
} from 'lucide-react';
import { invoiceArchiveApiClient, InvoiceArchive } from '@/api/InvoiceArchiveApiClient';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { ProtectedPage } from '@/components/ProtectedPage';
import { format } from 'date-fns';
import { toast } from 'sonner';

// Debounce helper
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function InvoiceArchivesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Filters
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [driveFilter, setDriveFilter] = useState<string>('');

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);

  const debouncedSearch = useDebounce(searchValue, 500);

  // useQuery fetching archives
  const { data, isLoading, error: queryError } = useQuery({
    queryKey: ['invoiceArchives', page, statusFilter, driveFilter, debouncedSearch],
    queryFn: async () => {
      const filters: any = {};
      if (statusFilter && statusFilter !== 'all') filters.status = statusFilter;
      if (debouncedSearch) filters.search = debouncedSearch;
      if (driveFilter && driveFilter !== 'all') filters.has_drive = driveFilter;

      return invoiceArchiveApiClient.getArchives(page, perPage, filters);
    },
  });

  const archives = data?.data || [];
  const totalPages = data?.pagination?.last_page || 1;

  const error = queryError ? (queryError.message || 'Failed to load archives') : '';

  // Mutations
  const scanMutation = useMutation({
    mutationFn: () => invoiceArchiveApiClient.scanStorage(),
    onSuccess: (result) => {
      toast.success(result.message);
      queryClient.invalidateQueries({ queryKey: ['invoiceArchives'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Scan failed');
    }
  });

  const archiveMutation = useMutation({
    mutationFn: (id: number) => invoiceArchiveApiClient.archiveToDrive(id),
    onMutate: () => {
      toast.info('Archiving to Google Drive...');
    },
    onSuccess: () => {
      toast.success('Successfully archived to Drive');
      queryClient.invalidateQueries({ queryKey: ['invoiceArchives'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Archive failed');
    }
  });

  const cleanupMutation = useMutation({
    mutationFn: (id: number) => invoiceArchiveApiClient.cleanup(id),
    onSuccess: () => {
      toast.success('Local file cleaned up');
      queryClient.invalidateQueries({ queryKey: ['invoiceArchives'] });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Cleanup failed');
    }
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, deleteFile }: { id: number; deleteFile: boolean }) =>
      invoiceArchiveApiClient.deleteArchive(id, deleteFile),
    onSuccess: () => {
      toast.success('Record deleted');
      queryClient.invalidateQueries({ queryKey: ['invoiceArchives'] });
    },
    onError: (err: any) => {
      toast.error(err.message || 'Delete failed');
    }
  });

  const handleScan = () => {
    scanMutation.mutate();
  };

  const handleDownload = async (archive: InvoiceArchive) => {
    try {
      const response = await invoiceArchiveApiClient.getDownloadUrl(archive.id);

      if (typeof response === 'string' && response.startsWith('http')) {
        window.open(response, '_blank');
        return;
      }

      const token = localStorage.getItem('auth_token');
      const res = await fetch(
        `/api/v1/admin/invoice-archives/${archive.id}/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.ok) {
        const json = await res
          .clone()
          .json()
          .catch(() => null);
        if (json && json.redirect_url) {
          window.open(json.redirect_url, '_blank');
          return;
        }

        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = archive.file_name;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        toast.error('Download failed');
      }
    } catch (err: any) {
      toast.error('Download error: ' + err.message);
    }
  };

  const handleArchiveToDrive = (id: number) => {
    if (!confirm('Archive this file to Google Drive?')) return;
    archiveMutation.mutate(id);
  };

  const handleCleanup = (id: number) => {
    if (!confirm('This will delete the local file. Are you sure?')) return;
    cleanupMutation.mutate(id);
  };

  const handleDelete = (id: number, deleteFile: boolean) => {
    if (!confirm(`Delete this record? ${deleteFile ? 'Local file will also be deleted.' : ''}`))
      return;
    deleteMutation.mutate({ id, deleteFile });
  };

  const scanning = scanMutation.isPending;
  const loading = isLoading || archiveMutation.isPending || cleanupMutation.isPending || deleteMutation.isPending;

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      local: 'secondary',
      archived: 'default',
      deleted: 'destructive',
    };

    const icons: Record<string, any> = {
      local: <FileText className="w-3 h-3 mr-1" />,
      archived: <CloudUpload className="w-3 h-3 mr-1" />,
      deleted: <Trash2 className="w-3 h-3 mr-1" />,
    };

    return (
      <Badge variant={variants[status] || 'outline'} className="flex items-center w-fit">
        {icons[status]}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:InvoiceArchive']}>
      <AdminLayout title="Invoice Archives" contentClassName="space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Invoice Archives</h2>
            <p className="text-muted-foreground">
              Manage invoice PDF archives (Local & Google Drive)
            </p>
          </div>
          <Button onClick={handleScan} disabled={scanning}>
            {scanning ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCcw className="mr-2 h-4 w-4" />
            )}
            {scanning ? 'Scanning...' : 'Scan Storage'}
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Filters */}
        <div className="flex flex-col md:flex-row items-center gap-4">
          <div className="relative w-full md:w-auto md:min-w-[300px]">
            <InputGroup className="w-full">
            <InputGroupInput
              placeholder="Search by filename or invoice..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
      <InputGroupAddon ><Search /></InputGroupAddon>
            </InputGroup>
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
              <SelectLabel>Status</SelectLabel>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="local">Local</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
              <SelectItem value="deleted">Deleted</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select value={driveFilter} onValueChange={setDriveFilter}>
            <SelectTrigger className="w-full md:w-[150px]">
              <SelectValue placeholder="Google Drive" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
              <SelectLabel>Cloud Location</SelectLabel>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="yes">On Drive</SelectItem>
              <SelectItem value="no">Not on Drive</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>File Name</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Drive Path</TableHead>
                <TableHead>Archived At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : archives.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No archives found
                  </TableCell>
                </TableRow>
              ) : (
                archives.map((archive) => (
                  <TableRow key={archive.id}>
                    <TableCell>
                      {archive.invoice ? (
                        <div className="flex flex-col">
                          <span
                            className="font-medium text-primary cursor-pointer hover:underline"
                            onClick={() => navigate(`/admin/invoice/${archive.invoice_id}/preview`)}
                          >
                            {archive.invoice.invoice_no}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {archive.invoice.customer_name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted-foreground italic">No Invoice Linked</span>
                      )}
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate" title={archive.file_name}>
                      {archive.file_name}
                    </TableCell>
                    <TableCell>{archive.formatted_size}</TableCell>
                    <TableCell>{getStatusBadge(archive.status)}</TableCell>
                    <TableCell className="max-w-[150px] truncate">
                      {archive.drive_folder_path || '-'}
                    </TableCell>
                    <TableCell>
                      {archive.archived_at
                        ? format(new Date(archive.archived_at), 'dd MMM yyyy HH:mm')
                        : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleDownload(archive)}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                          </DropdownMenuItem>

                          {archive.status === 'local' && (
                            <DropdownMenuItem onClick={() => handleArchiveToDrive(archive.id)}>
                              <CloudUpload className="mr-2 h-4 w-4" />
                              Archive to Drive
                            </DropdownMenuItem>
                          )}

                          {archive.status === 'archived' && (
                            <DropdownMenuItem onClick={() => handleCleanup(archive.id)}>
                              <Eraser className="mr-2 h-4 w-4 text-orange-500" />
                              Cleanup Local
                            </DropdownMenuItem>
                          )}

                          <DropdownMenuItem
                            onClick={() => handleDelete(archive.id, false)}
                            className="text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete Record
                          </DropdownMenuItem>

                          {archive.status !== 'deleted' && (
                            <DropdownMenuItem
                              onClick={() => handleDelete(archive.id, true)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete Record & File
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-end space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1 || loading}
          >
            Previous
          </Button>
          <span className="text-sm">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || loading}
          >
            Next
          </Button>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
