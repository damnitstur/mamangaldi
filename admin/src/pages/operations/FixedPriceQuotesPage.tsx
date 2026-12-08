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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { Loader2, Plus, MoreVertical, Edit, Trash2, Check, X, AlertCircle } from 'lucide-react';
import FixedPriceQuoteApiClient, { FixedPriceQuote } from '@/api/FixedPriceQuoteApiClient';
import { ProtectedPage } from '@/components/ProtectedPage';
import { format } from 'date-fns';

export default function FixedPriceQuotesPage() {
  const navigate = useNavigate();

  // State
  const [quotes, setQuotes] = useState<FixedPriceQuote[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Filters
  const [searchValue, setSearchValue] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Pagination
  const [page, setPage] = useState(1);
  const [perPage] = useState(15);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    loadQuotes();
  }, [page, statusFilter, searchValue]);

  const loadQuotes = async () => {
    try {
      setLoading(true);
      setError('');

      const filters: any = {};
      if (statusFilter && statusFilter !== 'all') filters.status = statusFilter;
      if (searchValue) filters.search = searchValue;

      const response = await FixedPriceQuoteApiClient.getQuotes(page, perPage, filters);

      setQuotes(response.data || []);
      if (response.pagination) {
        setTotalPages(response.pagination.last_page);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load quotes');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this quote?')) return;

    try {
      await FixedPriceQuoteApiClient.deleteQuote(id);
      loadQuotes();
    } catch (err: any) {
      setError(err.message || 'Failed to delete quote');
    }
  };

  const handleAccept = async (id: number) => {
    try {
      await FixedPriceQuoteApiClient.acceptQuote(id);
      loadQuotes();
    } catch (err: any) {
      setError(err.message || 'Failed to accept quote');
    }
  };

  const handleReject = async (id: number) => {
    try {
      await FixedPriceQuoteApiClient.rejectQuote(id);
      loadQuotes();
    } catch (err: any) {
      setError(err.message || 'Failed to reject quote');
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      pending: 'secondary',
      accepted: 'default',
      rejected: 'destructive',
      expired: 'outline',
    };

    return (
      <Badge variant={variants[status] || 'default'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout title="Fixed Price Quotes" contentClassName="space-y-4 p-0 md:p-0">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Quotes</h3>
            <p className="text-muted-foreground">Manage fixed price quotes for customers</p>
          </div>
          <Button onClick={() => navigate('/admin/fixed-price-quotes/create')}>
            <Plus className="mr-2 h-4 w-4" /> Create Quote
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Filters */}
        <div className="flex items-center gap-4">
          <Input
            placeholder="Search by customer or villa..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="max-w-sm"
          />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="border rounded-md">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Villa</TableHead>
                <TableHead>Check-in</TableHead>
                <TableHead>Check-out</TableHead>
                <TableHead>Quoted Price</TableHead>
                <TableHead>Payment Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expires At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                  </TableCell>
                </TableRow>
              ) : quotes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                    No quotes found
                  </TableCell>
                </TableRow>
              ) : (
                quotes.map((quote) => (
                  <TableRow key={quote.id}>
                    <TableCell className="font-medium">{quote.customer?.email || '-'}</TableCell>
                    <TableCell>{quote.villa?.nama_villa || '-'}</TableCell>
                    <TableCell>{format(new Date(quote.checkin_date), 'dd MMM yyyy')}</TableCell>
                    <TableCell>{format(new Date(quote.checkout_date), 'dd MMM yyyy')}</TableCell>
                    <TableCell>{formatCurrency(quote.quoted_price)}</TableCell>
                    <TableCell className="capitalize">{quote.payment_type}</TableCell>
                    <TableCell>{getStatusBadge(quote.status)}</TableCell>
                    <TableCell>
                      {quote.expires_at ? format(new Date(quote.expires_at), 'dd MMM yyyy') : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => navigate(`/admin/fixed-price-quotes/${quote.id}/edit`)}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          {quote.status === 'pending' && (
                            <>
                              <DropdownMenuItem onClick={() => handleAccept(quote.id)}>
                                <Check className="mr-2 h-4 w-4" />
                                Accept
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleReject(quote.id)}>
                                <X className="mr-2 h-4 w-4" />
                                Reject
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem
                            onClick={() => handleDelete(quote.id)}
                            className="text-destructive"
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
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
