import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { AdminLayout } from '@/components/layouts/AdminLayout';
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
import { Loader2, MoreVertical, Search, Check, X, Star, AlertCircle } from 'lucide-react';
import { bookingReviewApiClient, BookingReview } from '@/api/BookingReviewApiClient';
import { ProtectedPage } from '@/components/ProtectedPage';
import { format } from 'date-fns';
import { toast } from 'sonner';

export default function BookingReviewsPage() {
  const navigate = useNavigate();

  // State
  const [reviews, setReviews] = useState<BookingReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadReviews();
  }, [page, statusFilter]);

  useEffect(() => {
    const handler = setTimeout(() => {
      loadReviews();
    }, 500);
    return () => clearTimeout(handler);
  }, [searchValue]);

  const loadReviews = async () => {
    try {
      setLoading(true);
      setError('');

      const filters: any = {};
      if (statusFilter && statusFilter !== 'all') filters.review_status = statusFilter;
      if (searchValue) filters.search = searchValue;

      const response = await bookingReviewApiClient.getReviews(page, perPage, filters);

      setReviews(response.data || []);
      if (response.pagination) {
        setTotalPages(response.pagination.last_page);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id: number) => {
    try {
      await bookingReviewApiClient.approveReview(id);
      toast.success('Review approved');
      loadReviews();
    } catch (err: any) {
      toast.error('Failed to approve review');
    }
  };

  const handleReject = async (id: number) => {
    try {
      await bookingReviewApiClient.rejectReview(id);
      toast.success('Review rejected');
      loadReviews();
    } catch (err: any) {
      toast.error('Failed to reject review');
    }
  };

  const deleteReview = async (id: number) => {
    if (!confirm('Are you sure you want to delete this review?')) return;
    try {
      await bookingReviewApiClient.deleteReview(id);
      toast.success('Review deleted');
      loadReviews();
    } catch (err: any) {
      toast.error('Failed to delete review');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: 'secondary',
      approved: 'default',
      rejected: 'destructive',
    };

    return (
      <Badge variant={variants[status] || 'outline'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:BookingReview']}>
      <AdminLayout title="Booking Reviews" contentClassName="space-y-4 p-0 md:p-0">
        <div className="flex items-center justify-between"></div>

        <p className="text-muted-foreground">Manage guest reviews and ratings</p>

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
              placeholder="Search booking code, guest, villa..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="pl-8"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="border rounded-md bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Guest</TableHead>
                <TableHead>Villa</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Comment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created At</TableHead>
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
              ) : reviews.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No reviews found
                  </TableCell>
                </TableRow>
              ) : (
                reviews.map((review) => (
                  <TableRow key={review.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{review.guest_name}</span>
                        <span className="text-xs text-muted-foreground">{review.booking_code}</span>
                      </div>
                    </TableCell>
                    <TableCell>{review.villa_name || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center text-yellow-500">
                        {review.rating} <Star className="w-3 h-3 ml-1 fill-current" />
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate" title={review.comment || ''}>
                      {review.comment || '-'}
                    </TableCell>
                    <TableCell>{getStatusBadge(review.review_status)}</TableCell>
                    <TableCell>{format(new Date(review.created_at), 'dd MMM yyyy')}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {review.review_status === 'pending' && (
                            <>
                              <DropdownMenuItem onClick={() => handleApprove(review.id)}>
                                <Check className="mr-2 h-4 w-4 text-green-600" />
                                Approve
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleReject(review.id)}>
                                <X className="mr-2 h-4 w-4 text-red-600" />
                                Reject
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem
                            onClick={() => deleteReview(review.id)}
                            className="text-destructive"
                          >
                            <X className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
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
