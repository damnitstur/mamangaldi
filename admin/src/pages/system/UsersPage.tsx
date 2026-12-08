import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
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
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from '@/components/ui/sheet';
import { Loader2, Plus, Trash2, Check, X, AlertCircle } from 'lucide-react';
import UserApiClient, { User } from '@/api/UserApiClient';
import RoleApiClient, { Role } from '@/api/RoleApiClient';
import { useAuth } from '@/context/AuthContext';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

// Type for form data that includes password field
type UserFormData = Partial<User> & { password?: string };

function UsersPageContent() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const isDeveloper = user?.roles?.includes('developer');

  // Data State
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);

  // UI State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [currentTab, setCurrentTab] = useState<'active' | 'pending' | 'all'>('active');

  // Pagination State
  const [page, setPage] = useState(1);
  const [perPage] = useState(20);
  const [totalPages, setTotalPages] = useState(1);

  // Filter State
  const [searchValue, setSearchValue] = useState('');

  // Action State
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<number | null>(null);
  const [showNewUserForm, setShowNewUserForm] = useState(false);
  const [newUserData, setNewUserData] = useState<UserFormData>({});

  // Loading States
  const [processingAction, setProcessingAction] = useState(false);

  // Clear error and success messages when modal state changes
  useEffect(() => {
    setError('');
    setSuccess('');
  }, [editMode, showNewUserForm]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && user) {
      loadRoles();
      loadUsers();
    }
  }, [authLoading, user, page, currentTab, searchValue]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError('');

      const filters: Record<string, any> = {};

      // Filter by Active Status based on Tab
      if (currentTab === 'active') filters['filter[is_active]'] = 'true';
      else if (currentTab === 'pending') filters['filter[is_active]'] = 'false';
      // 'all' sends no filter

      if (searchValue) {
        filters['filter[search]'] = searchValue;
      }

      const response = await UserApiClient.getUsers(page, perPage, filters);

      setUsers(response.users || []);
      if (response.pagination) {
        setTotalPages(response.pagination.last_page);
        setPage(response.pagination.current_page);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const loadRoles = async () => {
    try {
      const rolesData = await RoleApiClient.getRoles();
      setRoles(rolesData || []);
    } catch (err) {
      console.error('Failed to load roles', err);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser({ ...user }); // Clone to avoid direct mutation
    setEditMode(true);
  };

  const handleCreateUser = () => {
    setNewUserData({ is_active: true }); // Default active for manually created users
    setShowNewUserForm(true);
  };

  const saveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    try {
      setProcessingAction(true);
      const isSelf = selectedUser.id === user?.id;
      const payload: any = {
        name: selectedUser.name,
        email: selectedUser.email,
        whatsapp_number: selectedUser.whatsapp_number,
        is_active: selectedUser.is_active,
        // Only send roles if developer, or editing someone else
        ...(isDeveloper || !isSelf ? { roles: selectedUser.roles } : {}),
      };

      if ((selectedUser as UserFormData).password) {
        payload.password = (selectedUser as UserFormData).password;
      }

      await UserApiClient.updateUser(selectedUser.id, payload);

      setSuccess('User updated successfully');
      setEditMode(false);
      setSelectedUser(null);
      loadUsers(); // Refresh list
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to update user');
    } finally {
      setProcessingAction(false);
    }
  };

  const createNewUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setProcessingAction(true);
      await UserApiClient.createUser(newUserData as any);
      setSuccess('User created successfully');
      setShowNewUserForm(false);
      setNewUserData({});
      loadUsers();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to create user');
    } finally {
      setProcessingAction(false);
    }
  };

  const confirmDelete = (userId: number) => {
    setDeleteTarget(userId);
    setShowDeleteConfirm(true);
  };

  const performDelete = async () => {
    if (!deleteTarget) return;
    try {
      setProcessingAction(true);
      await UserApiClient.deleteUser(deleteTarget);
      setSuccess('User deleted successfully');
      setShowDeleteConfirm(false);
      setDeleteTarget(null);
      loadUsers();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to delete user');
    } finally {
      setProcessingAction(false);
    }
  };

  return (
    <>
      <AdminLayout title="User Management" contentClassName="space-y-4 p-0 md:p-0">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Users</h2>
            <p className="text-muted-foreground">
              Manage system users, approve registrations, and assign roles.
            </p>
          </div>
          <Button onClick={handleCreateUser}>
            <Plus className="mr-2 h-4 w-4" /> Add New User
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription className="flex items-center">
              <span>{error}</span>
              <Button
                variant="ghost"
                size="sm"
                className="ml-auto h-6 w-6 p-0"
                onClick={() => setError('')}
              >
                <X className="h-4 w-4" />
              </Button>
            </AlertDescription>
          </Alert>
        )}
        {success && (
          <div className="bg-green-500/15 text-green-600 text-sm p-3 rounded-md flex items-center gap-2">
            <Check className="h-4 w-4" />
            <span>{success}</span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-6 w-6 p-0"
              onClick={() => setSuccess('')}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Tab Navigation */}
        <div className="flex items-center space-x-2 border-b">
          <button
            onClick={() => {
              setCurrentTab('active');
              setPage(1);
            }}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors relative',
              currentTab === 'active'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Active Users
          </button>
          <button
            onClick={() => {
              setCurrentTab('pending');
              setPage(1);
            }}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors relative flex items-center gap-2',
              currentTab === 'pending'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Pending Approvals
            {/* Could add badge count here if API supported it efficiently */}
          </button>
          <button
            onClick={() => {
              setCurrentTab('all');
              setPage(1);
            }}
            className={cn(
              'px-4 py-2 text-sm font-medium transition-colors relative',
              currentTab === 'all'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            All Users
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex w-full max-w-sm items-center space-x-2">
            <Input
              placeholder="Search users..."
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              className="h-8 w-[150px] lg:w-[250px]"
            />
          </div>
        </div>

        {/* Users Table */}
        <div className="border rounded-md shadow-sm bg-background">
          <div className="relative w-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-4 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="p-4 text-center text-muted-foreground">
                      No users found in this category.
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          {u.avatar ? (
                            <img
                              src={u.avatar}
                              alt={u.name}
                              className="w-8 h-8 rounded-full bg-slate-200 object-cover"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-600">
                              {u.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          {u.name}
                        </div>
                      </TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Badge variant={u.is_active ? 'default' : 'destructive'}>
                          {u.is_active ? 'Active' : 'Pending'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {u.roles && u.roles.length > 0 ? (
                            u.roles.map((r: any) => (
                              <Badge
                                key={typeof r === 'string' ? r : r.name}
                                variant="outline"
                                className="text-xs"
                              >
                                {typeof r === 'string' ? r : r.name}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-muted-foreground text-xs">-</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {/* Non-developers cannot edit/delete their own account */}
                          {(isDeveloper || u.id !== user?.id) && (
                            <>
                              {currentTab === 'pending' && (
                                <Button
                                  size="sm"
                                  onClick={() => handleEditUser(u)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  Review & Approve
                                </Button>
                              )}
                              {currentTab !== 'pending' && (
                                <Button variant="outline" size="sm" onClick={() => handleEditUser(u)}>
                                  Edit
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => confirmDelete(u.id)}
                                className="text-destructive hover:text-destructive/90"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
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
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1 || loading}
            >
              Previous
            </Button>
            <span className="text-sm font-medium">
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
        </div>
      </AdminLayout>

      <Sheet open={editMode} onOpenChange={setEditMode}>
        <SheetContent className="flex flex-col h-full">
          <SheetHeader>
            <SheetTitle>
              {selectedUser?.is_active ? 'Edit User' : 'Approve User Request'}
            </SheetTitle>
          </SheetHeader>
          {selectedUser && (
            <form onSubmit={saveUser} className="flex flex-col flex-1 gap-6 px-4 overflow-y-auto pb-6">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              {/* User Info Read-only if needed, or editable */}
              <div className="grid gap-2">
                <Label>Name</Label>
                <Input
                  value={selectedUser.name}
                  onChange={(e) => setSelectedUser({ ...selectedUser, name: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>Email</Label>
                <Input
                  value={selectedUser.email}
                  onChange={(e) => setSelectedUser({ ...selectedUser, email: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label>Roles (Required to approve)</Label>
                {/* Non-developers cannot change their own roles */}
                {!isDeveloper && selectedUser.id === user?.id ? (
                  <div className="border rounded-md p-3 space-y-2 bg-muted/40">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <span>🔒</span> Kamu tidak bisa mengubah role milikmu sendiri.
                    </p>
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(selectedUser.roles as string[] || []).length > 0
                        ? (selectedUser.roles as string[]).map(r => (
                          <Badge key={r} variant="outline" className="text-xs">{r}</Badge>
                        ))
                        : <span className="text-xs text-muted-foreground">Tidak ada role</span>
                      }
                    </div>
                  </div>
                ) : (
                  <div className="border rounded-md p-3 space-y-2">
                    {roles.map((role) => (
                      <label key={role.id} className="flex items-center space-x-2 cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 rounded border-gray-300"
                          checked={selectedUser.roles?.includes(role.name)}
                          onChange={(e) => {
                            const currentRoles = (selectedUser.roles as string[]) || [];
                            let newRoles;
                            if (e.target.checked) {
                              newRoles = [...currentRoles, role.name];
                            } else {
                              newRoles = currentRoles.filter((r) => r !== role.name);
                            }
                            setSelectedUser({ ...selectedUser, roles: newRoles });
                          }}
                        />
                        <span className="text-sm font-medium">{role.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-2 border rounded-md p-3 bg-card">
                <input
                  type="checkbox"
                  id="is_active"
                  className="h-5 w-5 rounded border-gray-300 text-green-600 focus:ring-green-500"
                  checked={selectedUser.is_active}
                  onChange={(e) =>
                    setSelectedUser({ ...selectedUser, is_active: e.target.checked })
                  }
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="is_active"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Active Account
                  </label>
                  <p className="text-xs text-muted-foreground">
                    Check this to approve the user. An email notification will be sent immediately
                    upon saving.
                  </p>
                </div>
              </div>

              <SheetFooter className="mt-auto flex flex-row justify-end gap-3 px-0 pt-4">
                <Button type="button" variant="outline" onClick={() => setEditMode(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={processingAction}
                  className={selectedUser.is_active ? 'bg-green-600 hover:bg-green-700' : ''}
                >
                  {processingAction && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {selectedUser.is_active && !users.find((u) => u.id === selectedUser.id)?.is_active
                    ? 'Approve & Activate'
                    : 'Save Changes'}
                </Button>
              </SheetFooter>
            </form>
          )}
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the user account.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={performDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {processingAction ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Sheet open={showNewUserForm} onOpenChange={setShowNewUserForm}>
        <SheetContent className="flex flex-col h-full">
          <SheetHeader>
            <SheetTitle>Create User</SheetTitle>
          </SheetHeader>
          <form onSubmit={createNewUser} className="flex flex-col flex-1 gap-4 px-4 overflow-y-auto pb-6">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="grid gap-2">
              <Label>Name</Label>
              <Input
                value={newUserData.name || ''}
                onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={newUserData.email || ''}
                onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label>Password</Label>
              <Input
                type="password"
                value={newUserData.password || ''}
                onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                required
              />
            </div>

            {/* Non-developers cannot assign roles when creating users */}
            {isDeveloper && (
              <div className="grid gap-2">
                <Label>Roles</Label>
                <div className="border rounded-md p-3 space-y-2">
                  {roles.map((role) => (
                    <label key={role.id} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={newUserData.roles?.includes(role.name)}
                        onChange={(e) => {
                          const currentRoles = (newUserData.roles as string[]) || [];
                          const newRoles = e.target.checked
                            ? [...currentRoles, role.name]
                            : currentRoles.filter((r) => r !== role.name);
                          setNewUserData({ ...newUserData, roles: newRoles });
                        }}
                      />
                      <span className="text-sm">{role.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <SheetFooter className="mt-auto flex flex-row justify-end gap-3 px-0 pt-4">
              <Button type="button" variant="outline" onClick={() => setShowNewUserForm(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={processingAction}>
                {processingAction && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create User
              </Button>
            </SheetFooter>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}

/**
 * Users Page - Protected with permission check
 * Requires ViewAny:User permission
 */
export default function UsersPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:User']}>
      <UsersPageContent />
    </ProtectedPage>
  );
}
