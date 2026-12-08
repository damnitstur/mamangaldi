import { useState, useCallback, useEffect } from 'react';
import { ProtectedPage } from '@/components/ProtectedPage';
import { useNavigate } from 'react-router-dom';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Copy, RefreshCw, MoreHorizontal, AlertCircle, CheckCircle2, Calendar, Plus, Search, DollarSign, Edit, Trash2, Globe, Building2, ChevronRight } from 'lucide-react';
import { linkBookingsService } from '@/api/LinkBookingsService';
import { BookingLink, BookingLinkListResponse } from '@/types/booking-link';
import { useAuth } from '@/context/AuthContext';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function LinkBookingsListPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [bookingLinks, setBookingLinks] = useState<BookingLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [perPage] = useState(20);
  const fetchBookingLinks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response: BookingLinkListResponse = await linkBookingsService.getBookingLinks(
        page,
        perPage,
        searchTerm,
        true
      );
      setBookingLinks(response.data || []);
      if (response.meta) {
        setTotalPages(response.meta.last_page);
      }
    } catch (err) {
      setError((err as Error).message || 'Failed to fetch booking links');
      console.error('Error fetching booking links:', err);
    } finally {
      setLoading(false);
    }
  }, [page, perPage, searchTerm]);

  useEffect(() => {
    fetchBookingLinks();
  }, [fetchBookingLinks]);

  const handleSearch = useCallback((value: string) => {
    setSearchTerm(value);
    setPage(1);
  }, []);

  const handleGenerateMultiple = () => {
    navigate('/admin/booking-links/generate');
  };

  const handleCheckAvailability = () => {
    navigate('/admin/booking-links/check-availability');
  };

  const handleCopyLink = (e: React.MouseEvent, link: BookingLink) => {
    e.stopPropagation();
    navigator.clipboard.writeText(link.full_booking_url || '');
    setSuccess('Link berhasil disalin');
    setTimeout(() => setSuccess(null), 2000);
  };

  const handleRegenerateToken = async (e: React.MouseEvent, link: BookingLink) => {
    e.stopPropagation();
    if (!confirm('Token lama akan tidak valid. Link yang sudah dibagikan perlu diperbarui. Lanjutkan?')) {
      return;
    }
    try {
      setError(null);
      await linkBookingsService.regenerateToken(link.id, { property_id: link.property_id! });
      setSuccess('Token berhasil diperbarui. Link baru sudah aktif.');
      setTimeout(() => setSuccess(null), 4000);
      fetchBookingLinks(); // refresh list
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal memperbarui token');
    }
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Booking']}>
      <AdminLayout title="Booking Links" contentClassName="flex flex-col gap-4 p-0 md:p-0">
          <div className="flex items-center justify-between">
            <div className="sr-only">
              <h1 className="text-3xl font-bold">Booking Links</h1>
              <p className="text-muted-foreground">Manage your booking referral links for villas</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCheckAvailability} variant="outline" size="sm" className="gap-2">
                <Calendar className="h-4 w-4" />
                Check Availability
              </Button>
              <Button
                onClick={handleGenerateMultiple}
                size="sm"
                className="gap-2"
              >
                <Plus className="h-4 w-4" />
                Generate Links
              </Button>
            </div>
          </div>
          {error && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg flex items-start gap-2 text-sm">
              <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}
          <div className="bg-card border border-border rounded-lg p-3">
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by villa name or admin..."
                  value={searchTerm}
                  onChange={(e) => handleSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              {searchTerm && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSearch('')}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          <div className="border rounded-lg overflow-hidden bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Villa</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell className="text-center py-8">
                      <div className="text-muted-foreground">Loading...</div>
                    </TableCell>
                  </TableRow>
                ) : bookingLinks.length === 0 ? (
                  <TableRow>
                    <TableCell className="text-center py-8">
                      <div className="text-muted-foreground">No booking links found</div>
                    </TableCell>
                  </TableRow>
                ) : (
                  bookingLinks.map((link) => (
                    <TableRow
                      key={link.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/admin/booking-links/generate?tab=fixed&propertyId=${link.property_id}`)}
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center justify-between">
                          <span>{link.villa?.nama_villa || 'Unknown Villa'}</span>
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                              title="Copy link"
                              onClick={(e) => handleCopyLink(e, link)}
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                                >
                                  <MoreHorizontal className="h-3.5 w-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={(e) => handleCopyLink(e, link)}>
                                  <Copy className="h-4 w-4 mr-2" />
                                  Copy Link
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-amber-700 dark:text-amber-400"
                                  onClick={(e) => handleRegenerateToken(e, link)}
                                >
                                  <RefreshCw className="h-4 w-4 mr-2" />
                                  Recreate Token
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}

      </AdminLayout>
    </ProtectedPage>
  );
}