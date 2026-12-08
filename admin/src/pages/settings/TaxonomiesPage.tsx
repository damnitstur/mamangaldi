import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Plus,
  Pencil,
  Trash2,
  AlertCircle,
  Tags,
  Loader2,
  CheckCircle2,
  Ban,
  ChevronDown,
  HelpCircle,
} from 'lucide-react';
import {
  Taxonomy,
  TaxonomyType,
  TAXONOMY_TYPES,
  TAXONOMY_TYPE_LABELS,
} from '@/api/TaxonomyApiClient';
import { useTaxonomies } from '@/hooks/queries/useTaxonomies';
import {
  useUpdateTaxonomy,
  useDeleteTaxonomy,
} from '@/hooks/mutations/useTaxonomyMutations';

// ─── Type badge color map ─────────────────────────────────────────────────────
const TYPE_BADGE_VARIANT: Record<TaxonomyType, 'default' | 'secondary' | 'outline' | 'destructive'> = {
  property_category: 'default',
  unit_type: 'secondary',
  media_category: 'outline',
  tag: 'default',
  amenity_group: 'secondary',
  property_segment: 'outline',
};

// ─── Usage guide per type ─────────────────────────────────────────────────────
const TYPE_GUIDE: Record<TaxonomyType, { desc: string; examples: string[]; usedFor: string }> = {
  property_category: {
    desc: 'Jenis/tipe properti secara umum.',
    examples: ['Villa', 'Cabin', 'Resort', 'Glamping', 'Homestay'],
    usedFor: 'Ditampilkan di katalog dan filter pencarian Next.js.',
  },
  unit_type: {
    desc: 'Tipe unit di dalam sebuah properti.',
    examples: ['Main Villa', 'Cabin', 'Room', 'Suite'],
    usedFor: 'Dipakai saat menambahkan unit ke properti.',
  },
  media_category: {
    desc: 'Kategori foto/gambar di gallery properti.',
    examples: ['Bedroom', 'Pool', 'Kitchen', 'Exterior', 'View'],
    usedFor: 'Digunakan saat upload foto agar bisa difilter per ruangan.',
  },
  tag: {
    desc: 'Label bebas untuk menandai karakteristik properti.',
    examples: ['Family Friendly', 'Private Pool', 'Mountain View', 'Luxury'],
    usedFor: 'Dikirim ke Next.js sebagai filter/tag pencarian publik.',
  },
  amenity_group: {
    desc: 'Kelompok fasilitas (amenity) properti.',
    examples: ['Kolam Renang', 'Hiburan', 'Dapur', 'Keamanan'],
    usedFor: 'Untuk mengelompokkan fasilitas di halaman detail properti.',
  },
  property_segment: {
    desc: 'Segmen pasar atau positioning properti.',
    examples: ['Budget', 'Mid-range', 'Luxury', 'Ultra-luxury'],
    usedFor: 'Untuk keperluan pelaporan dan strategi pricing.',
  },
};

// ─── Usage Guide Card ─────────────────────────────────────────────────────────
function UsageGuide({ activeType }: { activeType: TaxonomyType }) {
  const [open, setOpen] = useState(false);
  const guide = TYPE_GUIDE[activeType];

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button
          className="flex w-full items-center gap-2 rounded-lg border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground hover:bg-muted transition-colors"
        >
          <HelpCircle className="h-4 w-4 flex-shrink-0" />
          <span className="flex-1 text-left">
            <strong className="text-foreground">{TAXONOMY_TYPE_LABELS[activeType]}</strong>
          </span>
          <ChevronDown
            className={`h-4 w-4 flex-shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="mt-1 rounded-lg border bg-muted/20 p-4 space-y-3">
          <p className="text-sm">{guide.desc}</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">Contoh isi</p>
              <div className="flex flex-wrap gap-1">
                {guide.examples.map((ex) => (
                  <Badge key={ex} variant="secondary" className="text-xs font-normal">
                    {ex}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1.5">Dipakai untuk</p>
              <p className="text-sm text-muted-foreground">{guide.usedFor}</p>
            </div>
          </div>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

// ─── Usage count summary ──────────────────────────────────────────────────────
function UsageCount({ taxonomy }: { taxonomy: Taxonomy }) {
  const total = (taxonomy.properties_count ?? 0) + (taxonomy.units_count ?? 0) + (taxonomy.media_count ?? 0);
  if (total === 0) return <span className="text-muted-foreground text-xs">–</span>;
  return (
    <span className="text-xs font-medium tabular-nums">{total}</span>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyState({ type }: { type: string }) {
  return (
    <TableRow>
      <TableCell colSpan={6} className="py-12 text-center">
        <div className="flex flex-col items-center gap-2">
          <Tags className="h-8 w-8 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            Belum ada taxonomy untuk <strong>{type}</strong>.
          </p>
        </div>
      </TableCell>
    </TableRow>
  );
}

// ─── Delete Dialog ────────────────────────────────────────────────────────────
interface DeleteDialogProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  taxonomy: Taxonomy | null;
  onSuccess: () => void;
}

function DeleteDialog({ open, onOpenChange, taxonomy, onSuccess }: DeleteDialogProps) {
  const deleteMutation = useDeleteTaxonomy();

  const handleDelete = async () => {
    if (!taxonomy) return;
    try {
      await deleteMutation.mutateAsync(taxonomy.id);
      onSuccess();
      onOpenChange(false);
    } catch {
      // Error sudah di-handle oleh mutation hook
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus Taxonomy?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="font-medium text-foreground">&ldquo;{taxonomy?.name}&rdquo;</span>
            {' '}akan dihapus. Jika sudah digunakan oleh data lain, taxonomy akan dinonaktifkan, bukan dihapus permanen.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Hapus'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

// ─── Taxonomy Table (per tab) ─────────────────────────────────────────────────
interface TaxonomyTableProps {
  taxonomies: Taxonomy[];
  loading: boolean;
  type: TaxonomyType;
  onEdit: (t: Taxonomy) => void;
  onDelete: (t: Taxonomy) => void;
  onToggleActive: (t: Taxonomy) => void;
}

function TaxonomyTable({
  taxonomies,
  loading,
  type,
  onEdit,
  onDelete,
  onToggleActive,
}: TaxonomyTableProps) {
  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-8">#</TableHead>
            <TableHead>Nama</TableHead>
            <TableHead>Slug</TableHead>
            <TableHead className="w-24 text-center">Status</TableHead>
            <TableHead className="w-20 text-center">Digunakan</TableHead>
            <TableHead className="w-28 text-right">Aksi</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {taxonomies.length === 0 ? (
            <EmptyState type={TAXONOMY_TYPE_LABELS[type]} />
          ) : (
            taxonomies.map((tax, idx) => (
              <TableRow key={tax.id}>
                <TableCell className="text-muted-foreground text-xs tabular-nums">
                  {idx + 1}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {tax.color && (
                      <span
                        className="inline-block h-3 w-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: tax.color }}
                      />
                    )}
                    <span className="font-medium">{tax.name}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                    {tax.slug}
                  </code>
                </TableCell>
                <TableCell className="text-center">
                  <button
                    onClick={() => onToggleActive(tax)}
                    className="inline-flex items-center justify-center"
                    title={tax.is_active ? 'Klik untuk nonaktifkan' : 'Klik untuk aktifkan'}
                  >
                    {tax.is_active ? (
                      <Badge variant="default" className="gap-1 text-xs">
                        <CheckCircle2 className="h-3 w-3" />
                        Aktif
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="gap-1 text-xs text-muted-foreground">
                        <Ban className="h-3 w-3" />
                        Nonaktif
                      </Badge>
                    )}
                  </button>
                </TableCell>
                <TableCell className="text-center">
                  <UsageCount taxonomy={tax} />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(tax)}
                      className="h-8 w-8 p-0"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(tax)}
                      className="h-8 w-8 p-0 text-destructive hover:text-destructive/90"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

// ─── Main Page Content ────────────────────────────────────────────────────────
function TaxonomiesPageContent() {
  const navigate = useNavigate();
  const [activeType, setActiveType] = useState<TaxonomyType>('property_category');

  // ── TanStack Query ──────────────────────────────────────────────────────────
  const { data: allTaxonomies = [], isLoading: loading, isError } = useTaxonomies({ active: 'all' });
  const updateMutation = useUpdateTaxonomy();

  // Delete dialog state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Taxonomy | null>(null);

  const taxonomiesForType = allTaxonomies.filter((t) => t.type === activeType);

  const handleAdd = () => {
    navigate(`/admin/settings/taxonomies/create?type=${activeType}`);
  };

  const handleEdit = (tax: Taxonomy) => {
    navigate(`/admin/settings/taxonomies/${tax.id}/edit`);
  };

  const handleDelete = (tax: Taxonomy) => {
    setDeleteTarget(tax);
    setDeleteOpen(true);
  };

  const handleToggleActive = async (tax: Taxonomy) => {
    try {
      await updateMutation.mutateAsync({
        id: tax.id,
        payload: { is_active: !tax.is_active },
      });
    } catch {
      // Error di-handle oleh mutation hook
    }
  };

  // Count per type (shown in tab badge)
  const countForType = (type: TaxonomyType) =>
    allTaxonomies.filter((t) => t.type === type).length;

  return (
    <>
      <AdminLayout title="Taxonomies">
        {/* Usage guide — collapsible, shows context for active tab */}
        <UsageGuide activeType={activeType} />

        {/* Error */}
        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>Gagal memuat data taxonomy.</AlertDescription>
          </Alert>
        )}

        {/* Tabs per type — responsive:
            mobile  → Select dropdown
            sm+     → horizontal scrollable TabsList */}
        <Tabs
          value={activeType}
          onValueChange={(v) => setActiveType(v as TaxonomyType)}
          className="space-y-4"
        >
          {/* Mobile: Select dropdown */}
          <div className="sm:hidden">
            <Select
              value={activeType}
              onValueChange={(v) => setActiveType(v as TaxonomyType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue>
                  <span className="flex items-center gap-2">
                    {TAXONOMY_TYPE_LABELS[activeType]}
                    <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                      {countForType(activeType)}
                    </Badge>
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {TAXONOMY_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    <span className="flex items-center gap-2">
                      {TAXONOMY_TYPE_LABELS[type]}
                      <Badge variant="outline" className="h-4 px-1 text-[10px]">
                        {countForType(type)}
                      </Badge>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Desktop: scrollable tab strip */}
          <div className="hidden sm:block">
            <div className="overflow-x-auto pb-1">
              <TabsList className="inline-flex w-max gap-0">
                {TAXONOMY_TYPES.map((type) => (
                  <TabsTrigger key={type} value={type} className="gap-1.5 whitespace-nowrap">
                    {TAXONOMY_TYPE_LABELS[type]}
                    {!loading && (
                      <Badge
                        variant={activeType === type ? 'secondary' : 'outline'}
                        className="h-4 px-1 text-[10px] font-medium"
                      >
                        {countForType(type)}
                      </Badge>
                    )}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </div>

          {TAXONOMY_TYPES.map((type) => (
            <TabsContent key={type} value={type} className="mt-0">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Badge variant={TYPE_BADGE_VARIANT[type]} className="font-mono text-xs hidden sm:inline-flex">
                    {type}
                  </Badge>
                  {loading ? (
                    <Skeleton className="h-4 w-20" />
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {taxonomiesForType.length} taxonomy
                    </span>
                  )}
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setActiveType(type);
                    navigate(`/admin/settings/taxonomies/create?type=${type}`);
                  }}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Tambah {TAXONOMY_TYPE_LABELS[type]}</span>
                  <span className="sm:hidden">Tambah</span>
                </Button>
              </div>
              <TaxonomyTable
                taxonomies={taxonomiesForType}
                loading={loading}
                type={type}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onToggleActive={handleToggleActive}
              />
            </TabsContent>
          ))}
        </Tabs>
      </AdminLayout>

      {/* Delete Dialog */}
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        taxonomy={deleteTarget}
        onSuccess={() => setDeleteOpen(false)}
      />
    </>
  );
}

// ─── Export with ProtectedPage ────────────────────────────────────────────────
export default function TaxonomiesPage() {
  return (
    <ProtectedPage requiredPermissions={['ViewAny:User']}>
      <TaxonomiesPageContent />
    </ProtectedPage>
  );
}
