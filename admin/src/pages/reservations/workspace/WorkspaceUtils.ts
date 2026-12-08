// ─── Workspace Formatters & Status Helpers ─────────────────
// Shared across all workspace sub-components.

export const formatCurrency = (val: number | undefined | null): string => {
  if (val === undefined || val === null) return 'Rp 0';
  return `Rp ${Number(val).toLocaleString('id-ID')}`;
};

export const formatDate = (dateString: string | Date | undefined | null): string => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
};

export const formatDateTime = (dateString: string | Date | undefined | null): string => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
};

export const getStatusVariant = (status: string) => {
  const s = status?.toLowerCase();
  if (['approved', 'confirmed'].includes(s)) return 'default' as const;
  if (['pending', 'reviewing', 'submitted'].includes(s)) return 'secondary' as const;
  if (['rejected', 'conflict', 'cancel', 'cancelled', 'expired'].includes(s)) return 'destructive' as const;
  return 'outline' as const;
};

export const getAttemptVariant = (status: string) => {
  if (['success', 'settled'].includes(status)) return 'default' as const;
  if (status === 'pending') return 'secondary' as const;
  if (status === 'expired') return 'outline' as const;
  return 'destructive' as const;
};

export const getLifecycleVariant = (status: string | undefined) => {
  if (status === 'issued') return 'default' as const;
  if (status === 'draft') return 'secondary' as const;
  if (status === 'void') return 'destructive' as const;
  return 'outline' as const;
};

export const getPaymentStatusVariant = (status: string | undefined) => {
  if (status === 'paid') return 'default' as const;
  if (status === 'partial') return 'secondary' as const;
  if (status === 'overdue') return 'destructive' as const;
  return 'outline' as const;
};
