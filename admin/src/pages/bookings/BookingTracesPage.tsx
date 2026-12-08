import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Loader2, Search, Eye, AlertCircle } from 'lucide-react';
import { bookingTraceApiClient, BookingTrace } from '@/api/BookingTraceApiClient';
import { ProtectedPage } from '@/components/ProtectedPage'
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import BookingTimeline from '@/components/BookingTimeline';

export default function BookingTracesPage() {
  const navigate = useNavigate();

  // State
  const [traces, setTraces] = useState<BookingTrace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Detail trace state
  const [selectedTraceId, setSelectedTraceId] = useState<number | null>(null);
  const [detailTrace, setDetailTrace] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const handleViewDetails = async (id: number) => {
    setSelectedTraceId(id);
    setIsDialogOpen(true);
    setLoadingDetail(true);
    setDetailTrace(null);
    try {
      const data = await bookingTraceApiClient.getTrace(id);
      setDetailTrace(data);
    } catch (err: any) {
      toast.error(err.message || 'Failed to load trace details');
      setIsDialogOpen(false);
    } finally {
      setLoadingDetail(false);
    }
  };

  // Filters
  const [searchValue, setSearchValue] = useState('');

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadTraces();
  }, [page]);

  useEffect(() => {
    const handler = setTimeout(() => {
      loadTraces();
    }, 500);
    return () => clearTimeout(handler);
  }, [searchValue]);

  const loadTraces = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await bookingTraceApiClient.getTraces(page, perPage, searchValue);

      setTraces(response.data || []);
      if (response.pagination) {
        setTotalPages(response.pagination.last_page);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load traces');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:BookingTrace']}>
      <AdminLayout title="Booking Traces" contentClassName="space-y-4 p-0 md:p-0">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Booking Traces</h2>
              <p className="text-muted-foreground">
                Trace booking history and audit logs
              </p>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Filters */}
          <div className="flex items-center gap-4">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search traces..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {/* Table */}
          <div className="border rounded-md">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Booking Code</TableHead>
                  <TableHead>Guest</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Villa</TableHead>
                  <TableHead>Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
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
                ) : traces.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No traces found
                    </TableCell>
                  </TableRow>
                ) : (
                  traces.map((trace) => (
                    <TableRow key={trace.id}>
                      <TableCell className="font-medium">{trace.booking_code}</TableCell>
                      <TableCell>{trace.guest_name}</TableCell>
                      <TableCell>{trace.customer_email}</TableCell>
                      <TableCell>{trace.villa_name}</TableCell>
                      <TableCell>
                        {format(new Date(trace.checkin_date), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell>
                        {format(new Date(trace.checkout_date), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => handleViewDetails(trace.id)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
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

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold flex items-center gap-2">
                  <Eye className="h-5 w-5 text-primary" />
                  Detail Booking Trace
                </DialogTitle>
                <DialogDescription>
                  Informasi lengkap dan riwayat aktivitas booking.
                </DialogDescription>
              </DialogHeader>

              {loadingDetail && (
                <div className="flex flex-col items-center justify-center py-12 space-y-3">
                  <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  <p className="text-sm text-muted-foreground">Memuat detail trace...</p>
                </div>
              )}

              {!loadingDetail && detailTrace && (
                <div className="space-y-6 pt-4">
                  {/* Summary Card */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-muted/30 p-4 rounded-xl border border-muted/50">
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">Kode Booking</span>
                        <p className="font-bold text-base text-primary">{detailTrace.booking_code}</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">Nama Tamu</span>
                        <p className="font-semibold text-sm">{detailTrace.guest_name}</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">Email Tamu</span>
                        <p className="text-sm text-foreground/80">{detailTrace.customer_email || '-'}</p>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">Nama Villa</span>
                        <p className="font-semibold text-sm">{detailTrace.villa_name}</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground uppercase tracking-wider">Periode Menginap</span>
                        <p className="text-sm">
                          {detailTrace.checkin_date ? format(new Date(detailTrace.checkin_date), 'dd MMM yyyy') : '-'}
                          {' - '}
                          {detailTrace.checkout_date ? format(new Date(detailTrace.checkout_date), 'dd MMM yyyy') : '-'}
                        </p>
                      </div>
                      <div className="flex gap-4">
                        <div>
                          <span className="text-xs text-muted-foreground uppercase tracking-wider">Status</span>
                          <p className="text-sm font-semibold capitalize">{detailTrace.status || '-'}</p>
                        </div>
                        <div>
                          <span className="text-xs text-muted-foreground uppercase tracking-wider">Payment Status</span>
                          <p className="text-sm font-semibold capitalize">{detailTrace.payment_status || '-'}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Timeline Section */}
                  <div className="space-y-4">
                    <h4 className="font-bold text-sm text-foreground border-b pb-2">Timeline Aktivitas & Audit Logs</h4>
                    <div className="max-h-[45vh] overflow-y-auto pr-2">
                      <BookingTimeline events={detailTrace.events || []} />
                    </div>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
      </AdminLayout>
    </ProtectedPage>
  );
}
