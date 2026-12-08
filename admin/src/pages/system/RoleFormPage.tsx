import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbLink,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader2, Check, AlertCircle, ChevronLeft } from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import RoleApiClient, { Role, Permission } from '@/api/RoleApiClient';
import { useAuth } from '@/context/AuthContext';
import { ProtectedPage } from '@/components/ProtectedPage';
import { featurePermissionGroups, type FeaturePermissionGroup, getPermissionsForFeatures } from '@/config/featurePermissions';

export default function RoleFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { user, isLoading: authLoading } = useAuth();

  const isEditMode = !!id;
  const [loading, setLoading] = useState(isEditMode);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const [role, setRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState<Partial<Role & { guard_name?: string }>>({
    name: '',
    guard_name: 'web',
  });
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  // For feature-based UI: track which features are enabled
  const [enabledFeatures, setEnabledFeatures] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!authLoading && user) {
      if (isEditMode && id) {
        loadRole(parseInt(id));
      }
    }
  }, [authLoading, user, isEditMode, id]);

  // Update enabledFeatures when selectedPermissions change
  useEffect(() => {
    const features = new Set<string>();

    featurePermissionGroups.forEach(feature => {
      const hasAllPerms = feature.permissions.every(perm => selectedPermissions.includes(perm));
      if (hasAllPerms) {
        features.add(feature.id);
      }
    });

    setEnabledFeatures(features);
  }, [selectedPermissions]);

  const loadRole = async (roleId: number) => {
    try {
      setLoading(true);
      setError('');
      const fetchedRole = await RoleApiClient.getRole(roleId);
      setRole(fetchedRole);
      setFormData({
        name: fetchedRole.name,
        guard_name: fetchedRole.guard_name || 'web',
      });
      const permNames = fetchedRole.permissions?.map(p => p.name) || [];
      setSelectedPermissions(permNames);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Unknown error';
      setError(`Failed to load role: ${errMsg}`);
      console.error('[RoleForm] Error loading role:', errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      if (!formData.name) {
        setError('Please enter a role name');
        return;
      }

      setSaving(true);
      setError('');

      if (isEditMode && role?.id) {
        // Update existing role
        await RoleApiClient.updateRole(role.id, {
          name: formData.name,
          guard_name: formData.guard_name || 'web',
        });

        // Update permissions if changed
        const currentPermissions = role.permissions?.map(p => p.name) || [];
        if (JSON.stringify(selectedPermissions) !== JSON.stringify(currentPermissions)) {
          await RoleApiClient.assignPermissions(role.id, selectedPermissions);
        }

        setSuccess('Role updated successfully');
        setTimeout(() => {
          navigate('/admin/roles');
        }, 1500);
      } else {
        // Create new role
        await RoleApiClient.createRole({
          name: formData.name!,
          permissions: selectedPermissions,
        });

        setSuccess('Role created successfully');
        setTimeout(() => {
          navigate('/admin/roles');
        }, 1500);
      }
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Unknown error';
      setError(`Failed to save role: ${errMsg}`);
      console.error('[RoleForm] Error saving role:', errMsg);
    } finally {
      setSaving(false);
    }
  };

  const toggleFeature = (featureId: string) => {
    const feature = featurePermissionGroups.find(f => f.id === featureId);
    if (!feature) return;

    if (enabledFeatures.has(featureId)) {
      // Disable feature - remove its permissions
      setSelectedPermissions(
        selectedPermissions.filter(perm => !feature.permissions.includes(perm))
      );
    } else {
      // Enable feature - add its permissions
      const newPerms = new Set(selectedPermissions);
      feature.permissions.forEach(perm => newPerms.add(perm));
      setSelectedPermissions(Array.from(newPerms));
    }
  };

  // Get icon component by name
  const getIconComponent = (iconName: string) => {
    const Icon = (LucideIcons as any)[iconName] || LucideIcons.Square;
    return Icon;
  };

  if (loading) {
    return (
      <ProtectedPage requiredPermissions={['ViewAny:Role']}>
        <AdminLayout title="Roles" contentClassName="p-0 md:p-0">
          <div className="flex flex-1 items-center justify-center h-full">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        </AdminLayout>
      </ProtectedPage>
    );
  }

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Role']}>
      <AdminLayout title={isEditMode ? `Edit - ${role?.name}` : 'Create New Role'} contentClassName="p-0 md:p-0">
        <div className="flex flex-1 flex-col gap-6 p-6">
          {/* Page Header */}
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">
              {isEditMode ? `Edit Role: ${role?.name}` : 'Create New Role'}
            </h1>
            <p className="text-muted-foreground">
              {isEditMode ? 'Update role information and permissions' : 'Create a new role and assign permissions'}
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {success && (
            <Alert className="border-green-200 bg-green-50">
              <Check className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          )}

          {/* Form Content */}
          <div className="grid gap-6 max-w-3xl">
            {/* Role Information Card */}
            <Card>
              <CardHeader>
                <CardTitle>Role Information</CardTitle>
                <CardDescription>Basic details about this role</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-medium">Role Name *</Label>
                    <Input
                      id="name"
                      value={formData.name || ''}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Content Manager"
                      disabled={saving}
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="guard" className="text-sm font-medium">Guard Name</Label>
                    <Input
                      id="guard"
                      value={formData.guard_name || 'web'}
                      onChange={(e) => setFormData({ ...formData, guard_name: e.target.value })}
                      placeholder="web"
                      disabled={saving}
                      className="h-9"
                    />
                  </div>
                </div>

                {isEditMode && role?.created_at && (
                  <div className="pt-4 border-t">
                    <Label className="text-sm font-medium text-muted-foreground">Created</Label>
                    <p className="text-sm mt-2">
                      {new Date(role.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Permissions Card - Feature Based */}
            <Card>
              <CardHeader>
                <CardTitle>Access Control</CardTitle>
                <CardDescription>Select which features this role should have access to. Each feature includes all necessary permissions.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {featurePermissionGroups.map((feature) => {
                    const isEnabled = enabledFeatures.has(feature.id);
                    const Icon = getIconComponent(feature.icon);

                    return (
                      <div
                        key={feature.id}
                        className={`border rounded-lg p-4 transition-all ${isEnabled
                            ? 'border-blue-300 bg-blue-50 dark:bg-blue-950'
                            : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
                          }`}
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            id={`feature-${feature.id}`}
                            checked={isEnabled}
                            onCheckedChange={() => toggleFeature(feature.id)}
                            disabled={saving}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <Icon className="h-5 w-5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                              <Label
                                htmlFor={`feature-${feature.id}`}
                                className="text-sm font-semibold text-foreground cursor-pointer"
                              >
                                {feature.label}
                              </Label>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1 ml-7">
                              {feature.description}
                            </p>
                            {isEnabled && (
                              <div className="mt-2 ml-7 pt-2 border-t border-blue-200 dark:border-blue-900">
                                <p className="text-xs font-medium text-muted-foreground mb-2">
                                  Includes {feature.permissions.length} permission{feature.permissions.length !== 1 ? 's' : ''}:
                                </p>
                                <ul className="space-y-1">
                                  {feature.permissions.map((perm) => (
                                    <li
                                      key={perm}
                                      className="flex items-center gap-1.5 text-xs text-muted-foreground"
                                    >
                                      <span className="inline-flex h-1.5 w-1.5 rounded-full bg-blue-500" />
                                      <code className="text-blue-700 dark:text-blue-300 font-mono">{perm}</code>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Summary */}
                {selectedPermissions.length > 0 && (
                  <div className="mt-6 pt-6 border-t">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium">Total Permissions Selected</p>
                        <p className="text-2xl font-bold text-blue-600">{selectedPermissions.length}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">Features Enabled: {enabledFeatures.size}</p>
                        <p className="text-2xl font-bold">{enabledFeatures.size}/{featurePermissionGroups.length}</p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Form Actions */}
            <div className="flex gap-3 justify-start">
              <Button
                onClick={handleSave}
                disabled={saving}
                size="lg"
                className="gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Role')}
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate('/admin/roles')}
                disabled={saving}
                size="lg"
                className="gap-2"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
