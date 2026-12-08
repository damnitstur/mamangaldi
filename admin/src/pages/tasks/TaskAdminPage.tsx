import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Plus, Trash2, AlertCircle, ClipboardList } from 'lucide-react';
import { taskApiClient, EditorTaskOverview } from '@/api/TaskApiClient';
import { villaApiClient } from '@/api/VillaApiClient';

function VillaStateBadge({ villa }: { villa: { isSaved: boolean; hasDraft: boolean; isCurrent: boolean } }) {
  if (villa.isSaved) {
    return <Badge className="bg-emerald-600 text-white border-transparent">Selesai</Badge>;
  }
  if (villa.isCurrent) {
    return <Badge variant="default">Aktif dikerjakan</Badge>;
  }
  if (villa.hasDraft) {
    return <Badge variant="secondary">Dikerjakan</Badge>;
  }
  return <Badge variant="outline">Belum</Badge>;
}

function EditorTaskCard({ editor }: { editor: EditorTaskOverview }) {
  const queryClient = useQueryClient();
  const [selectedVillaId, setSelectedVillaId] = useState('');
  const [error, setError] = useState('');

  const { data: villasData } = useQuery({
    queryKey: ['villas-for-task-picker'],
    queryFn: () => villaApiClient.getVillas(1, 100, { status: 'all' }),
  });
  const allVillas = villasData?.data?.items || [];
  const task = editor.activeTask;
  const inTaskIds = new Set((task?.villas || []).map((v) => v.id));
  const candidates = allVillas.filter((v: any) => !inTaskIds.has(v.id));

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['admin-task-overview'] });

  const addMutation = useMutation({
    mutationFn: (propertyId: number) => taskApiClient.addVillaToTask(task!.id, propertyId),
    onSuccess: (res: any) => {
      if (res.success === false) {
        setError(res.message || 'Gagal menambahkan villa');
        return;
      }
      setSelectedVillaId('');
      setError('');
      refresh();
    },
    onError: (err: any) => {
      setError('Gagal menambahkan villa: ' + (err.response?.data?.message || err.message));
    },
  });

  const removeMutation = useMutation({
    mutationFn: (propertyId: number) => taskApiClient.removeVillaFromTask(task!.id, propertyId),
    onSuccess: () => {
      setError('');
      refresh();
    },
    onError: (err: any) => {
      setError('Gagal mengeluarkan villa: ' + (err.response?.data?.message || err.message));
    },
  });

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h3 className="font-semibold text-sm">{editor.name}</h3>
            <p className="text-xs text-muted-foreground">{editor.email}</p>
          </div>
          {editor.completedTasks > 0 && (
            <Badge variant="secondary">{editor.completedTasks}x task selesai</Badge>
          )}
        </div>

        {!task ? (
          <p className="text-xs text-muted-foreground italic">
            Tidak ada task aktif untuk editor ini. Task baru dibuat otomatis saat editor login.
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">{task.title}</span>
                <span className="text-muted-foreground">
                  {task.saved}/{task.total} villa ({task.percent}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${task.percent}%` }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Posisi editor: villa ke-{Math.min(task.currentPropertyIndex + 1, Math.max(task.total, 1))} dari {task.total}, langkah {task.currentStep} dari 7
              </p>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              {task.villas.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border/70 bg-card/50"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold truncate">
                      {v.name}
                      {!v.exists && <span className="text-destructive"> (dihapus)</span>}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <VillaStateBadge villa={v} />
                      <Badge variant="outline" className="text-[10px]">
                        {v.status}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
                    disabled={removeMutation.isPending}
                    onClick={() => removeMutation.mutate(v.id)}
                    title="Keluarkan dari task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ))}
              {task.villas.length === 0 && (
                <p className="text-xs text-muted-foreground italic">Task ini belum berisi villa.</p>
              )}
            </div>

            <div className="flex gap-2">
              <select
                value={selectedVillaId}
                onChange={(e) => setSelectedVillaId(e.target.value)}
                className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-xs"
              >
                <option value="">Pilih villa untuk ditambahkan...</option>
                {candidates.map((v: any) => (
                  <option key={v.id} value={v.id}>
                    {v.nama_villa} ({v.status})
                  </option>
                ))}
              </select>
              <Button
                type="button"
                size="sm"
                disabled={!selectedVillaId || addMutation.isPending}
                onClick={() => selectedVillaId && addMutation.mutate(Number(selectedVillaId))}
                className="gap-1.5 h-9"
              >
                <Plus className="w-4 h-4" />
                Tambah
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function TaskAdminPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-task-overview'],
    queryFn: () => taskApiClient.getAdminOverview(),
  });

  const editors = data?.data?.editors || [];

  return (
    <ProtectedPage requiredPermissions={['ViewAny:User']}>
      <AdminLayout title="Task" contentClassName="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <ClipboardList className="w-4 h-4" />
          <p>
            Komunikasi admin → editor. Pantau progres pengisian data tiap villa dan tambahkan villa baru ke task editor.
          </p>
        </div>

        {isLoading && (
          <p className="text-sm text-muted-foreground">Memuat data task...</p>
        )}

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Gagal memuat data task: {(error as any).response?.data?.message || (error as Error).message}
            </AlertDescription>
          </Alert>
        )}

        {!isLoading && !error && editors.length === 0 && (
          <p className="text-sm text-muted-foreground italic">Belum ada user editor.</p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {editors.map((editor) => (
            <EditorTaskCard key={editor.id} editor={editor} />
          ))}
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
