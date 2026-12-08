import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ProtectedPage } from '@/components/ProtectedPage';
import { AdminLayout } from '@/components/layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Loader2, Save, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  TaxonomyType,
  TAXONOMY_TYPES,
  TAXONOMY_TYPE_LABELS,
  CreateTaxonomyPayload,
  UpdateTaxonomyPayload,
} from '@/api/TaxonomyApiClient';
import { useTaxonomy } from '@/hooks/queries/useTaxonomies';
import { useVillas } from '@/hooks/queries/useVillas';
import {
  useCreateTaxonomy,
  useUpdateTaxonomy,
} from '@/hooks/mutations/useTaxonomyMutations';

export default function TaxonomyFormPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  
  const taxonomyId = id ? parseInt(id, 10) : undefined;
  const mode = taxonomyId ? 'edit' : 'create';
  const defaultType = (searchParams.get('type') as TaxonomyType) || 'tag';

  const [form, setForm] = useState<Partial<CreateTaxonomyPayload>>({});
  const [initialForm, setInitialForm] = useState<Partial<CreateTaxonomyPayload> | null>(null);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const { data: taxonomyData, isLoading: isTaxonomyLoading } = useTaxonomy(taxonomyId);
  const { data: villasResp, isLoading: isVillasLoading } = useVillas({ per_page: 100 });
  const villas = villasResp?.data?.items || [];

  const filteredVillas = villas.filter((v: any) => {
    const villaName = v.name || v.nama_villa || '';
    return villaName.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const createMutation = useCreateTaxonomy();
  const updateMutation = useUpdateTaxonomy();

  useEffect(() => {
    if (mode === 'create' && !hasInitialized) {
      const defaultForm = {
        type: defaultType,
        is_active: true,
        sort_order: 10,
        property_ids: [],
      };
      setForm(defaultForm);
      setInitialForm(defaultForm);
      setHasInitialized(true);
    }
  }, [mode, defaultType, hasInitialized]);

  useEffect(() => {
    if (mode === 'edit' && taxonomyData && !hasInitialized) {
      const loadedForm = {
        type: taxonomyData.type,
        name: taxonomyData.name,
        slug: taxonomyData.slug,
        description: taxonomyData.description ?? '',
        color: taxonomyData.color ?? '',
        icon: taxonomyData.icon ?? '',
        sort_order: taxonomyData.sort_order,
        is_active: taxonomyData.is_active,
        property_ids: taxonomyData.properties?.map((p: any) => p.id) ?? [],
      };
      setForm(loadedForm);
      setInitialForm(loadedForm);
      setHasInitialized(true);
    }
  }, [mode, taxonomyData, hasInitialized]);

  const isDirty = () => {
    if (!initialForm) return false;

    const keys: Array<keyof CreateTaxonomyPayload> = [
      'type',
      'name',
      'slug',
      'description',
      'color',
      'icon',
      'sort_order',
      'is_active',
    ];
    for (const key of keys) {
      const formVal = form[key] ?? '';
      const initVal = initialForm[key] ?? '';
      if (String(formVal) !== String(initVal)) {
        return true;
      }
    }

    const formPropIds = form.property_ids || [];
    const initPropIds = initialForm.property_ids || [];
    if (formPropIds.length !== initPropIds.length) {
      return true;
    }
    const formSorted = [...formPropIds].sort();
    const initSorted = [...initPropIds].sort();
    for (let i = 0; i < formSorted.length; i++) {
      if (formSorted[i] !== initSorted[i]) {
        return true;
      }
    }

    return false;
  };

  const handleCancel = () => {
    if (isDirty()) {
      const confirmLeave = window.confirm(
        'Ada perubahan yang belum disimpan. Apakah Anda yakin ingin membatalkan?'
      );
      if (!confirmLeave) return;
    }
    navigate('/admin/settings/taxonomies');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.type || !form.name?.trim()) return;

    try {
      if (mode === 'create') {
        await createMutation.mutateAsync(form as CreateTaxonomyPayload);
      } else if (taxonomyId) {
        const payload: UpdateTaxonomyPayload = { ...form };
        delete (payload as any).type;
        await updateMutation.mutateAsync({ id: taxonomyId, payload });
      }
      navigate('/admin/settings/taxonomies');
    } catch (err: any) {
      const slugErr = err?.response?.data?.errors?.slug?.[0];
      if (slugErr) toast.error(slugErr);
    }
  };

  const saving = createMutation.isPending || updateMutation.isPending;
  const isLoading = mode === 'edit' && isTaxonomyLoading;

  return (
    <ProtectedPage requiredPermissions={['ViewAny:User']}>
      <AdminLayout title={mode === 'create' ? 'Tambah Taxonomy' : 'Edit Taxonomy'}>
        <div className="space-y-6 max-w-5xl mx-auto">
          {/* Back Button */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Kembali ke Daftar
            </Button>
          </div>

          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 border rounded-xl bg-card">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Memuat data taxonomy...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column: Form Details */}
              <div className="lg:col-span-2 space-y-6">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Detail Taxonomy</CardTitle>
                    <CardDescription>
                      Atur nama, slug, tipe, dan deskripsi taxonomy Anda.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Type Selection (Only for Create) */}
                    {mode === 'create' ? (
                      <div className="grid gap-2">
                        <Label htmlFor="taxonomy-type">Tipe Taxonomy</Label>
                        <Select
                          value={form.type}
                          onValueChange={(v) =>
                            setForm((f) => ({ ...f, type: v as TaxonomyType }))
                          }
                        >
                          <SelectTrigger id="taxonomy-type">
                            <SelectValue placeholder="Pilih tipe..." />
                          </SelectTrigger>
                          <SelectContent>
                            {TAXONOMY_TYPES.map((t) => (
                              <SelectItem key={t} value={t}>
                                {TAXONOMY_TYPE_LABELS[t]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <div className="grid gap-1">
                        <Label className="text-muted-foreground text-xs">Tipe Taxonomy</Label>
                        <span className="text-sm font-semibold capitalize bg-muted px-2.5 py-1 rounded-md w-fit">
                          {TAXONOMY_TYPE_LABELS[form.type as TaxonomyType] || form.type}
                        </span>
                      </div>
                    )}

                    {/* Name */}
                    <div className="grid gap-2">
                      <Label htmlFor="taxonomy-name">Nama *</Label>
                      <Input
                        id="taxonomy-name"
                        value={form.name ?? ''}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="contoh: Family Friendly"
                        required
                      />
                    </div>

                    {/* Slug */}
                    <div className="grid gap-2">
                      <Label htmlFor="taxonomy-slug">
                        Slug{' '}
                        <span className="text-muted-foreground font-normal text-xs">
                          (auto-generate jika kosong)
                        </span>
                      </Label>
                      <Input
                        id="taxonomy-slug"
                        value={form.slug ?? ''}
                        onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                        placeholder="family-friendly"
                      />
                    </div>

                    {/* Description */}
                    <div className="grid gap-2">
                      <Label htmlFor="taxonomy-desc">Deskripsi</Label>
                      <Textarea
                        id="taxonomy-desc"
                        value={form.description ?? ''}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, description: e.target.value }))
                        }
                        placeholder="Deskripsi opsional..."
                        rows={3}
                      />
                    </div>

                    {/* Color + Sort Order */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label htmlFor="taxonomy-color">Warna</Label>
                        <div className="flex gap-2">
                          <Input
                            id="taxonomy-color"
                            value={form.color ?? ''}
                            onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                            placeholder="#3b82f6 atau blue"
                          />
                          {form.color && (
                            <div
                              className="w-10 h-10 border rounded-md"
                              style={{ backgroundColor: form.color }}
                            />
                          )}
                        </div>
                      </div>
                      <div className="grid gap-2">
                        <Label htmlFor="taxonomy-order">Sort Order</Label>
                        <Input
                          id="taxonomy-order"
                          type="number"
                          min={0}
                          value={form.sort_order ?? 10}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, sort_order: parseInt(e.target.value, 10) || 0 }))
                          }
                        />
                      </div>
                    </div>

                    {/* Status Aktif */}
                    <div className="flex items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <Label htmlFor="taxonomy-active">Status Aktif</Label>
                        <p className="text-xs text-muted-foreground">
                          Taxonomy nonaktif tidak muncul di pilihan form katalog.
                        </p>
                      </div>
                      <Switch
                        id="taxonomy-active"
                        checked={form.is_active ?? true}
                        onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column: Properties Checklist */}
              <div className="space-y-6">
                <Card className="shadow-sm">
                  <CardHeader>
                    <CardTitle>Hubungkan Properti</CardTitle>
                    <CardDescription>
                      Centang villa yang dikaitkan dengan taxonomy ini.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Search Input Group */}
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="text"
                        placeholder="Cari villa..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9"
                      />
                    </div>

                    <div className="border rounded-md p-3 max-h-96 overflow-y-auto space-y-2 bg-muted/20">
                      {isVillasLoading ? (
                        <div className="flex flex-col items-center justify-center py-6 gap-2">
                          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">Memuat daftar villa...</p>
                        </div>
                      ) : filteredVillas.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-2">
                          {searchQuery ? 'Tidak ada villa yang cocok dengan pencarian.' : 'Tidak ada villa ditemukan.'}
                        </p>
                      ) : (
                        filteredVillas.map((v: any) => {
                          const villaId = v.id;
                          const villaName = v.name || v.nama_villa;
                          const checked = form.property_ids?.includes(villaId) || false;
                          return (
                            <label
                              key={villaId}
                              className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 p-2 rounded transition-colors"
                            >
                              <Checkbox
                                id={`villa-check-${villaId}`}
                                checked={checked}
                                onCheckedChange={(isChecked) => {
                                  setForm((f) => {
                                    const current = f.property_ids || [];
                                    const next = isChecked
                                      ? [...current, villaId]
                                      : current.filter((id) => id !== villaId);
                                    return { ...f, property_ids: next };
                                  });
                                }}
                              />
                              <span className="font-medium text-foreground">{villaName}</span>
                            </label>
                          );
                        })
                      )}
                    </div>

                    <Separator />

                    <div className="flex flex-col sm:flex-row gap-2 pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleCancel}
                        className="w-full sm:w-auto sm:flex-1"
                      >
                        Batal
                      </Button>
                      <Button type="submit" disabled={saving} className="w-full sm:w-auto sm:flex-1">
                        {saving ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="mr-2 h-4 w-4" />
                        )}
                        Simpan
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </form>
          )}
        </div>
      </AdminLayout>
    </ProtectedPage>
  );
}
