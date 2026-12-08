import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Loader2, Trash2, Check, X, AlertCircle } from 'lucide-react';
import { customerApiClient } from '@/api/CustomerApiClient';
import { Customer } from '@/types/customer';
import { useAuth } from '@/context/AuthContext';
import { useTitles } from '@/hooks/useTitles';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from "@/components/ui/badge";

function CustomersPageContent() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const titles = useTitles();

  // Data State
  const [customers, setCustomers] = useState<Customer[]>([]);

  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Pagination State
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Filter State
  const [searchValue, setSearchValue] = useState('');

  // Action State
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  // Loading States
  const [processingAction, setProcessingAction] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && user) {
      loadCustomers();
    }
  }, [authLoading, user, page, searchValue]);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError('');

      const filters: Record<string, any> = {};

      if (searchValue) {
        filters['filter[search]'] = searchValue;
      }

      const response = await customerApiClient.getCustomers(page, perPage, filters);

      setCustomers(response?.customers || []);
      if (response?.pagination) {
        setTotalPages(response.pagination.last_page);
        setPage(response.pagination.current_page);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load customers');
    } finally {
      setLoading(false);
    }
  };

  const handleEditCustomer = (customer: Customer) => {
    setSelectedCustomer({ ...customer });
    setEditMode(true);
  };

  const saveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;

    try {
      setProcessingAction(true);
      const payload: any = {
        name: selectedCustomer.name,
        phone: selectedCustomer.phone,
        whatsapp_number: selectedCustomer.whatsapp_number,
        is_active: selectedCustomer.is_active,
      };

      await customerApiClient.updateCustomer(selectedCustomer.id, payload);

      setSuccess('Customer updated successfully');
      setEditMode(false);
      setSelectedCustomer(null);
      loadCustomers();
    } catch (err: any) {
      setError(err.message || 'Failed to update customer');
    } finally {
      setProcessingAction(false);
    }
  };

  const confirmDelete = (customerId: number) => {
    setDeleteTarget(customerId);
    setShowDeleteConfirm(true);
  };

  const performDelete = async () => {
    if (!deleteTarget) return;
    try {
      setProcessingAction(true);
      await customerApiClient.deleteCustomer(deleteTarget);
      setSuccess('Customer deleted successfully');
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
      loadCustomers();
    } catch (err: any) {
      setError(err.message || 'Failed to delete customer');
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <>
      <AdminLayout title={titles.pages.customers?.pageTitle || 'Customers'} contentClassName="space-y-4 p-0 md:p-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">{titles.pages.customers?.heading || 'Customers'}</h2>
            <p className="text-muted-foreground">
              {titles.pages.customers?.subheading || 'Manage customer profiles registered in the system.'}
            </p>
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="flex items-center">
              <span>{error}</span>
              <Button variant="ghost" size="sm" className="ml-auto h-6 w-6 p-0" onClick={() => setError('')}><X className="h-4 w-4" /></Button>
            </AlertDescription>
          </Alert>
        )}
        {success && (
          <div className="bg-green-500/15 text-green-600 text-sm p-3 rounded-md flex items-center gap-2">
            <Check className="h-4 w-4" />
            <span>{success}</span>
            <Button variant="ghost" size="sm" className="ml-auto h-6 w-6 p-0" onClick={() => setSuccess('')}><X className="h-4 w-4" /></Button>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex w-full max-w-sm items-center space-x-2">
            <Input
              placeholder={titles.pages.customers?.filters?.searchPlaceholder || "Search..."}
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="h-8 w-[200px] lg:w-[350px]"
            />
          </div>
        </div>

        {/* Customers Table */}
        <div className="border rounded-md shadow-sm bg-background">
          <div className="relative w-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{titles.pages.customers?.table?.name || 'Name'}</TableHead>
                  <TableHead>{titles.pages.customers?.table?.contact || 'Contact'}</TableHead>
                  <TableHead>{titles.pages.customers?.table?.status || 'Status'}</TableHead>
                  <TableHead>{titles.pages.customers?.table?.lastLogin || 'Last Login'}</TableHead>
                  <TableHead className="text-right">{titles.pages.customers?.table?.actions || 'Actions'}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-4 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : customers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-4 text-center text-muted-foreground">
                      {titles.pages.customers?.table?.noCustomers || 'No customers found.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  customers.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          {c.avatar_url ? (
                            <img src={c.avatar_url} alt={c.name} className="w-8 h-8 rounded-full bg-slate-200 object-cover" />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                              {c.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="flex flex-col">
                            <span>{c.name}</span>
                            {c.oauth_provider && <span className="text-[10px] text-muted-foreground">{c.oauth_provider}</span>}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col text-xs">
                          <span className="font-semibold">{c.email}</span>
                          <span className="text-muted-foreground">{c.phone || c.whatsapp_number || '-'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={c.is_active ? "default" : "destructive"}>
                          {c.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {c.last_login_at ? new Date(c.last_login_at).toLocaleString('id-ID') : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleEditCustomer(c)}>
                            Edit
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => confirmDelete(c.id)} className="text-destructive hover:text-destructive/90">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {/* Pagination Controls */}
          <div className="flex items-center justify-end space-x-2 py-4 px-4 border-t">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1 || loading}>
              Previous
            </Button>
            <span className="text-sm font-medium">
              Page {page} of {totalPages}
            </span>
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages || loading}>
              Next
            </Button>
          </div>
        </div>
      </AdminLayout>

      {/* Edit Customer Modal */}
      <Sheet open={editMode} onOpenChange={setEditMode}>
        <SheetContent className="sm:max-w-[500px]">
          <SheetHeader>
            <SheetTitle>{titles.pages.customers?.editCustomer?.title || 'Edit Customer'}</SheetTitle>
          </SheetHeader>
          {selectedCustomer && (
            <form onSubmit={saveCustomer} className="space-y-6 mt-6">
              <div className="grid gap-2">
                <Label>{titles.pages.customers?.editCustomer?.name || 'Name'}</Label>
                <Input value={selectedCustomer.name} onChange={e => setSelectedCustomer({ ...selectedCustomer, name: e.target.value })} required />
              </div>
              <div className="grid gap-2">
                <Label>{titles.pages.customers?.editCustomer?.phone || 'Phone'}</Label>
                <Input value={selectedCustomer.phone || ''} onChange={e => setSelectedCustomer({ ...selectedCustomer, phone: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>{titles.pages.customers?.editCustomer?.whatsapp || 'WhatsApp'}</Label>
                <Input value={selectedCustomer.whatsapp_number || ''} onChange={e => setSelectedCustomer({ ...selectedCustomer, whatsapp_number: e.target.value })} />
              </div>

              <div className="flex items-center space-x-2 border rounded-md p-3 bg-card mt-4">
                <input
                  type="checkbox"
                  id="is_active"
                  className="h-5 w-5 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  checked={selectedCustomer.is_active}
                  onChange={e => setSelectedCustomer({ ...selectedCustomer, is_active: e.target.checked })}
                />
                <div className="grid gap-1.5 leading-none">
                  <label htmlFor="is_active" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                    {titles.pages.customers?.editCustomer?.activeLabel || 'Active Account'}
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setEditMode(false)}>
                  {titles.pages.customers?.editCustomer?.cancel || 'Cancel'}
                </Button>
                <Button type="submit" disabled={processingAction}>
                  {processingAction && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {titles.pages.customers?.editCustomer?.save || 'Save Changes'}
                </Button>
              </div>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{titles.pages.customers?.deleteConfirm?.title || 'Are you sure?'}</AlertDialogTitle>
            <AlertDialogDescription>
              {titles.pages.customers?.deleteConfirm?.description || 'This action cannot be undone. This will permanently delete the associated customer data.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={performDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {processingAction ? "Deleting..." : (titles.pages.customers?.deleteConfirm?.button || "Delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default function CustomersPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:User']}>
      <CustomersPageContent />
    </ProtectedPage>
  );
}
