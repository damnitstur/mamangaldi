import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import {
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Plus, Check, AlertCircle } from 'lucide-react';
import RoleApiClient, { Role } from '@/api/RoleApiClient';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import RolesTable from '@/components/RolesTable';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function RolesPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchValue, setSearchValue] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && user) {
      loadRoles();
    }
  }, [authLoading, user, searchValue]);

  const loadRoles = async () => {
    try {
      setLoading(true);
      setError('');

      const filters: Record<string, any> = {};
      if (searchValue) filters['filter[search]'] = searchValue;

      const availableRoles = await RoleApiClient.getRoles(filters);
      setRoles(availableRoles as Role[]);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Unknown error';
      console.error('[Roles] Error:', errMsg);
      setError(`Failed to load roles: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleViewRole = (roleItem: Role) => {
    navigate(`/admin/roles/${roleItem.id}/edit`);
  };

  const handleDelete = (roleId: number) => {
    setDeleteTarget(roleId);
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    try {
      if (deleteTarget === null) return;

      setLoading(true);
      setError('');

      await RoleApiClient.deleteRole(deleteTarget);

      setSuccess('Role deleted successfully');
      setShowDeleteConfirm(false);
      setDeleteTarget(null);

      setTimeout(() => {
        loadRoles();
        setSuccess('');
      }, 1500);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Unknown error';
      console.error('[Roles] Error deleting role:', errMsg);
      setError(`Failed to delete role: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkDelete = async (roleIds: number[]) => {
    try {
      setLoading(true);
      setError('');

      await RoleApiClient.bulkDeleteRoles(roleIds);

      setSuccess(`${roleIds.length} role${roleIds.length > 1 ? 's' : ''} deleted successfully`);

      setTimeout(() => {
        loadRoles();
        setSuccess('');
      }, 1500);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Unknown error';
      console.error('[Roles] Error bulk deleting roles:', errMsg);
      setError(`Failed to delete roles: ${errMsg}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Role']}>
      <>
        <AdminLayout title="Roles" contentClassName="flex flex-col gap-4 p-0 md:p-0">
          {/* Title Section */}
          <div className="flex items-center justify-between">
            <div className="sr-only">
              <h1 className="text-3xl font-bold">Role Management</h1>
              <p className="text-muted-foreground">Manage system roles and permissions</p>
            </div>
            <Button onClick={() => navigate('/admin/roles/create')} size="sm">
              <Plus className="w-4 h-4 mr-2" />
              New Role
            </Button>
          </div>

          {/* Messages */}
          {error && (
            <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg flex items-start gap-2 text-sm">
              <Check className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{success}</span>
            </div>
          )}

          {/* Filters */}
          <div className="bg-card border border-border rounded-lg p-3">
            <div className="flex items-center gap-2">
              {/* Search Input */}
              <div className="flex-1">
                <Label className="sr-only">Search</Label>
                <Input
                  placeholder="Search role name..."
                  value={searchValue}
                  onChange={(e) => {
                    setSearchValue(e.target.value);
                  }}
                  type="text"
                />
              </div>

              {/* Clear Filters */}
              {searchValue && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchValue('');
                  }}
                >
                  Clear All
                </Button>
              )}
            </div>
          </div>

          {/* Table */}
          <RolesTable
            roles={roles}
            loading={loading}
            onRowClick={handleViewRole}
            onBulkDelete={handleBulkDelete}
          />
      </AdminLayout>

      {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirm Delete</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this role? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="flex gap-3">
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleConfirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete
              </AlertDialogAction>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </>
    </ProtectedPage>
  );
}
