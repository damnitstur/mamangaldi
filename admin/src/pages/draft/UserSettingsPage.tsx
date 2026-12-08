import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/components/ui/breadcrumb";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AdminLayout } from "@/components/layouts/AdminLayout";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Check, AlertCircle, Camera } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import UserApiClient from '@/api/UserApiClient';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

export default function UserSettingsPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading, setUser } = useAuth();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }

    if (user) {
      setFormData({
        name: user.name,
        email: user.email,
      });
      setAvatarPreview(user.avatar || '');
    }
  }, [user, authLoading, navigate]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('Avatar size must be less than 5MB');
      return;
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }

    setAvatarFile(file);

    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
    setError('');
  };

  const handleSaveAvatar = async () => {
    try {
      if (!avatarFile) return;

      setLoading(true);
      setError('');
      setSuccess('');

      const avatarResponse = await UserApiClient.uploadAvatar(avatarFile);
      const newAvatarUrl = avatarResponse.data?.avatar_url || avatarResponse.data?.data?.avatar_url;

      if (user) {
        setUser({
          ...user,
          avatar: newAvatarUrl,
        });
      }

      setAvatarFile(null);
      setSuccess('Avatar updated successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to upload avatar';
      console.error('[Settings] Avatar Error:', errMsg);
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    try {
      if (!formData.name || !formData.email) {
        setError('Name and email are required');
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      // Update profile info
      const response = await UserApiClient.updateProfile({
        name: formData.name,
        email: formData.email,
      });

      // Update user context
      if (response.data?.data) {
        setUser(response.data.data);
      }

      setSuccess('Profile updated successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to update profile';
      console.error('[Settings] Error:', errMsg);
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
        setError('Please fill all password fields');
        return;
      }

      if (passwordData.newPassword !== passwordData.confirmPassword) {
        setError('New passwords do not match');
        return;
      }

      if (passwordData.newPassword.length < 6) {
        setError('Password must be at least 6 characters');
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      await UserApiClient.changePassword({
        current_password: passwordData.currentPassword,
        new_password: passwordData.newPassword,
        new_password_confirmation: passwordData.confirmPassword,
      });

      setSuccess('Password changed successfully');
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errMsg = err.response?.data?.message || err.message || 'Failed to change password';
      console.error('[Settings] Error:', errMsg);
      setError(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleLinkGoogle = async () => {
    try {
      setLoading(true);
      setError('');
      setSuccess('');

      const API_URL = import.meta.env.VITE_API_URL || '/api';
      const token = localStorage.getItem('auth_token');

      // Get Google OAuth URL for linking
      const response = await fetch(`${API_URL}/auth/google/link/redirect`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (data.success && data.auth_url) {
        // Redirect to Google OAuth
        window.location.href = data.auth_url;
      } else {
        setError('Failed to initiate Google linking');
        setLoading(false);
      }
    } catch (err) {
      console.error('Google link error:', err);
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    try {
      if (!confirm('Are you sure you want to unlink your Google account?')) {
        return;
      }

      setLoading(true);
      setError('');
      setSuccess('');

      const API_URL = import.meta.env.VITE_API_URL || '/api';
      const token = localStorage.getItem('auth_token');

      const response = await fetch(`${API_URL}/auth/google/unlink`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success) {
        // Update user context to remove google_email
        setSuccess('Google account unlinked successfully');
        // Update user context with cleared Google data
        if (setUser && user) {
          setUser({
            ...user,
            google_email: undefined,
            avatar: data.user?.avatar, // Use returned avatar (likely null/gravatar)
          });
        }
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.message || 'Failed to unlink Google account');
      }
    } catch (err: any) {
      console.error('Google unlink error:', err);
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <AdminLayout title="Settings" contentClassName="p-0 md:p-0">
        <div className="flex flex-1 items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      </AdminLayout>
    );
  }

  const googleEmail = (user as any)?.google_email;

  return (
    <AdminLayout title="Settings" contentClassName="p-0 md:p-0">
      <div className="flex flex-1 flex-col gap-4 p-4">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Account Settings</h1>
          <p className="text-muted-foreground">Manage your account and profile settings</p>
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-300 text-green-700 px-4 py-3 rounded-lg flex items-start gap-2">
            <Check className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {/* Content */}
        <div className="grid grid-cols-1 gap-6 max-w-4xl">
          {/* Avatar Section */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Profile Picture</h2>

            <div className="flex items-center gap-6">
              <Avatar className="w-24 h-24">
                <AvatarImage src={avatarPreview || user?.avatar} alt={user?.name} />
                <AvatarFallback>{user?.name?.charAt(0)}</AvatarFallback>
              </Avatar>

              <div className="space-y-2">
                <div className="relative">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarChange}
                    className="hidden"
                    id="avatar-input"
                    disabled={loading}
                  />
                  <label htmlFor="avatar-input">
                    <Button
                      asChild
                      variant="outline"
                      disabled={loading}
                      className="cursor-pointer"
                    >
                      <span>
                        <Camera className="w-4 h-4 mr-2" />
                        Change Picture
                      </span>
                    </Button>
                  </label>
                </div>
                <p className="text-sm text-muted-foreground">
                  PNG, JPG, GIF up to 5MB
                </p>
              </div>
            </div>

            {avatarFile && (
              <Button
                onClick={handleSaveAvatar}
                disabled={loading}
                className="w-full"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4 mr-2" />
                    Save Picture
                  </>
                )}
              </Button>
            )}
          </div>

          {/* Profile Information Section */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Profile Information</h2>

            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your full name"
                  className="mt-2"
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="your.email@example.com"
                  className="mt-2"
                  disabled={loading}
                />
              </div>
            </div>

            <Button
              onClick={handleUpdateProfile}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Save Profile
                </>
              )}
            </Button>
          </div>

          {/* Google Account Section */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Connected Accounts</h2>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border border-border rounded-lg">
                <div className="flex items-center gap-3">
                  <svg className="w-6 h-6" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <div>
                    <p className="font-medium">Google</p>
                    {googleEmail ? (
                      <p className="text-sm text-muted-foreground">{googleEmail}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Not connected</p>
                    )}
                  </div>
                </div>

                {googleEmail ? (
                  <Button
                    variant="outline"
                    onClick={handleUnlinkGoogle}
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Unlink'
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handleLinkGoogle}
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      'Link Account'
                    )}
                  </Button>
                )}
              </div>

              <p className="text-sm text-muted-foreground">
                Link your Google account to enable quick login with Google OAuth.
              </p>
            </div>
          </div>

          {/* Change Password Section */}
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <h2 className="text-lg font-semibold">Change Password</h2>

            <div className="space-y-4">
              <div>
                <Label htmlFor="currentPassword">Current Password</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  placeholder="Enter your current password"
                  className="mt-2"
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="newPassword">New Password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  placeholder="Enter your new password"
                  className="mt-2"
                  disabled={loading}
                />
              </div>

              <div>
                <Label htmlFor="confirmPassword">Confirm New Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  placeholder="Confirm your new password"
                  className="mt-2"
                  disabled={loading}
                />
              </div>
            </div>

            <Button
              onClick={handleChangePassword}
              disabled={loading}
              variant="destructive"
              className="w-full"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 mr-2" />
                  Change Password
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
