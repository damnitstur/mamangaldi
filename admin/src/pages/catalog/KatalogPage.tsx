import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProtectedPage } from '@/components/ProtectedPage';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Search, AlertCircle, Tags } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import titles from '@/config/titles.json';
import { villaApiClient, Villa } from '@/api/VillaApiClient';
import { useAuth } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { KatalogDeleteConfirm } from '@/components/KatalogDeleteConfirm';
import { KatalogTable } from '@/components/KatalogTable';
import { PropertyTypesManagerDialog } from '@/components/PropertyTypesManagerDialog';
import { AdminLayout } from '@/components/layouts/AdminLayout';

export default function VillasPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();

  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'archived'>('all');
  const [deleteDrawerOpen, setDeleteDrawerOpen] = useState(false);
  const [selectedVilla, setSelectedVilla] = useState<Villa | null>(null);
  const [typesDialogOpen, setTypesDialogOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Fetch villas using useQuery
  // NOTE: kirim status=all agar draft/archived ikut tampil di tabel admin.
  // JSON untuk nextjs tetap hanya published (di-filter di backend JsonGeneratorService).
  const { data, isLoading: queryLoading, error: queryError } = useQuery({
    queryKey: ['villas', 'all'],
    queryFn: () => villaApiClient.getVillas(1, 50, { status: 'all' }),
    enabled: !authLoading && !!user,
  });

  const villas = data?.data?.items || [];

  // Update errors if query fails
  useEffect(() => {
    if (queryError) {
      setError(titles.pages.villas.errorMessages.loadFailed + ': ' + (queryError.message || 'Unknown error'));
    }
  }, [queryError]);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (villaId: number) => villaApiClient.deleteVilla(villaId),
    onSuccess: () => {
      setDeleteDrawerOpen(false);
      queryClient.invalidateQueries({ queryKey: ['villas'] });
    },
    onError: (err: any) => {
      setError(titles.pages.villas.errorMessages.deleteFailed + ': ' + (err.message || 'Unknown error'));
    }
  });

  if (authLoading || !user) {
    return null;
  }

  const filteredVillas = villas.filter((villa) => {
    const matchesSearch = villa.nama_villa.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || villa.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Count by status for badge numbers
  const statusCounts = {
    all: villas.length,
    published: villas.filter(v => v.status === 'published').length,
    draft: villas.filter(v => v.status === 'draft').length,
    archived: villas.filter(v => v.status === 'archived').length,
  };

  const statusTabs: { key: typeof statusFilter; label: string }[] = [
    { key: 'all', label: 'Semua' },
    { key: 'published', label: 'Published' },
    { key: 'draft', label: 'Draft' },
    { key: 'archived', label: 'Archived' },
  ];

  const handleCreateOpen = () => {
    navigate('/katalog/create');
  };

  const handleEditOpen = (villa: Villa) => {
    navigate(`/katalog/${villa.slug}/edit`);
  };

  const handleDeleteOpen = (villa: Villa) => {
    setSelectedVilla(villa);
    setDeleteDrawerOpen(true);
  };

  const handleDeleteVilla = async () => {
    if (!selectedVilla) return;
    setError('');
    deleteMutation.mutate(selectedVilla.id);
  };

  const loading = queryLoading || deleteMutation.isPending;
  const deleteLoading = deleteMutation.isPending;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:Villa']}>
      <AdminLayout title="Katalog" contentClassName="flex flex-col gap-4">
        {/* Title Section */}
        <div className="flex items-center gap-2 justify-between">
          <div className="flex items-center gap-2 shrink-0">
            <Button onClick={handleCreateOpen} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              {titles.pages.villas.addButton}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTypesDialogOpen(true)}>
              <Tags className="mr-1.5 h-4 w-4" />
              Tipe Properti
            </Button>
          </div>
           <InputGroup className="w-full">
                <InputGroupInput
                  placeholder={titles.pages.villas.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
            </InputGroup>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center overflow-x-auto gap-2">
          {statusTabs.map((tab) => (
            <Button
              key={tab.key}
              variant={statusFilter === tab.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => setStatusFilter(tab.key)}
              className="gap-1.5"
            >
              {tab.label}
              <Badge
                variant={statusFilter === tab.key ? 'secondary' : 'outline'}
                className="ml-1 min-w-[1.25rem] justify-center px-1 text-[10px]"
              >
                {statusCounts[tab.key]}
              </Badge>
            </Button>
          ))}
        </div>

        {/* Messages */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {/* Table */}
        <KatalogTable
          villas={filteredVillas}
          loading={loading}
          onEdit={handleEditOpen}
          onDelete={handleDeleteOpen}
        />

        <KatalogDeleteConfirm
          open={deleteDrawerOpen}
          onOpenChange={setDeleteDrawerOpen}
          villa={selectedVilla}
          onConfirm={handleDeleteVilla}
          loading={deleteLoading}
        />

        <PropertyTypesManagerDialog
          open={typesDialogOpen}
          onOpenChange={setTypesDialogOpen}
        />
      </AdminLayout>
    </ProtectedPage>
  );
}
