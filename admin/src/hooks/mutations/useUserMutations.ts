import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { queryKeys } from '@/lib/queryKeys';
import userApiClient from '@/api/UserApiClient';

// ─── Create user ──────────────────────────────────────────────────────────────

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => userApiClient.createUser(data),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: queryKeys.users.lists() });
      toast.success(`User "${user.name}" berhasil dibuat.`);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal membuat user.');
    },
  });
}

// ─── Update user ──────────────────────────────────────────────────────────────

export function useUpdateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      userApiClient.updateUser(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: queryKeys.users.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.users.lists() });
      toast.success('User berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal memperbarui user.');
    },
  });
}

// ─── Delete user ──────────────────────────────────────────────────────────────

export function useDeleteUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => userApiClient.deleteUser(id),
    onSuccess: (_, id) => {
      qc.removeQueries({ queryKey: queryKeys.users.detail(id) });
      qc.invalidateQueries({ queryKey: queryKeys.users.lists() });
      toast.success('User berhasil dihapus.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal menghapus user.');
    },
  });
}

// ─── Assign roles ─────────────────────────────────────────────────────────────

export function useAssignRoles() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, roles }: { userId: number; roles: string[] }) =>
      userApiClient.assignRoles(userId, roles),
    onSuccess: (_, { userId }) => {
      qc.invalidateQueries({ queryKey: queryKeys.users.detail(userId) });
      toast.success('Role berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal memperbarui role.');
    },
  });
}

// ─── Update profile (current user) ───────────────────────────────────────────

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (data: { name: string; email: string }) =>
      userApiClient.updateProfile(data),
    onSuccess: () => {
      toast.success('Profil berhasil diperbarui.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal memperbarui profil.');
    },
  });
}

// ─── Change password ──────────────────────────────────────────────────────────

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: { current_password: string; new_password: string; new_password_confirmation: string }) =>
      userApiClient.changePassword(data),
    onSuccess: () => {
      toast.success('Password berhasil diubah.');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message ?? 'Gagal mengubah password.');
    },
  });
}
