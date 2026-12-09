import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Trash2, Check, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import { propertyTypeApiClient, PropertyTypeItem } from '@/api/PropertyTypeApiClient';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PropertyTypesManagerDialog({ open, onOpenChange }: Props) {
  const [items, setItems] = useState<PropertyTypeItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form tambah baru
  const [newName, setNewName] = useState('');
  const [newOrder, setNewOrder] = useState('10');

  // State edit inline
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editOrder, setEditOrder] = useState('0');

  const loadTypes = async () => {
    try {
      setLoading(true);
      const data = await propertyTypeApiClient.list(true);
      setItems(data);
      setNewOrder(String((data[data.length - 1]?.sort_order ?? 0) + 1));
    } catch (err: any) {
      toast.error('Gagal memuat tipe properti: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadTypes();
    }
  }, [open]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    try {
      setSaving(true);
      await propertyTypeApiClient.create({
        name,
        sort_order: parseInt(newOrder, 10) || items.length + 1,
        is_active: true,
      });
      toast.success(`Tipe "${name}" berhasil ditambahkan`);
      setNewName('');
      await loadTypes();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: PropertyTypeItem, checked: boolean) => {
    try {
      await propertyTypeApiClient.update(item.id, { is_active: checked });
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, is_active: checked } : row))
      );
      toast.success(`Tipe "${item.name}" ${checked ? 'diaktifkan' : 'dinonaktifkan'}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message);
    }
  };

  const startEdit = (item: PropertyTypeItem) => {
    setEditingId(item.id);
    setEditName(item.name);
    setEditOrder(String(item.sort_order));
  };

  const handleSaveEdit = async (item: PropertyTypeItem) => {
    const trimmed = editName.trim();
    if (!trimmed) return;
    try {
      setSaving(true);
      await propertyTypeApiClient.update(item.id, {
        name: trimmed,
        sort_order: parseInt(editOrder, 10) || 0,
      });
      toast.success('Tipe properti diperbarui');
      setEditingId(null);
      await loadTypes();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: PropertyTypeItem) => {
    if (!confirm(`Hapus tipe properti "${item.name}"?`)) return;
    try {
      await propertyTypeApiClient.remove(item.id);
      toast.success(`Tipe "${item.name}" dihapus`);
      await loadTypes();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.message);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Kelola Tipe Properti</DialogTitle>
          <DialogDescription>
            Atur kategori taxonomy (Villa, Glamping, Home Stay, Resort, dsb.) beserta urutannya di website.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleAdd} className="flex items-center gap-2 pt-1">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama tipe baru (misal: Cabin)"
            className="flex-1 text-sm"
          />
          <Input
            type="number"
            value={newOrder}
            onChange={(e) => setNewOrder(e.target.value)}
            placeholder="Urutan"
            className="w-20 text-sm"
            title="Urutan tampil"
          />
          <Button type="submit" size="sm" disabled={saving || !newName.trim()} className="gap-1 shrink-0">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            Tambah
          </Button>
        </form>

        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1 pt-2">
          {loading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : items.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">Belum ada tipe properti.</p>
          ) : (
            items.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-lg border bg-muted/20 px-3 py-2"
                >
                  {isEditing ? (
                    <div className="flex flex-1 items-center gap-2">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8 text-xs flex-1"
                      />
                      <Input
                        type="number"
                        value={editOrder}
                        onChange={(e) => setEditOrder(e.target.value)}
                        className="h-8 w-16 text-xs"
                        title="Urutan"
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 text-emerald-600"
                        onClick={() => handleSaveEdit(item)}
                        disabled={saving}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold truncate">{item.name}</span>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-mono">
                            {item.slug}
                          </Badge>
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                            #{item.sort_order}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {item.property_count ?? 0} properti aktif
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Switch
                          checked={item.is_active}
                          onCheckedChange={(checked) => handleToggleActive(item, checked)}
                          aria-label={`Aktifkan ${item.name}`}
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          onClick={() => startEdit(item)}
                          title="Edit nama & urutan"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => handleDelete(item)}
                          disabled={(item.property_count ?? 0) > 0}
                          title={
                            (item.property_count ?? 0) > 0
                              ? 'Tidak bisa dihapus selama masih ada properti'
                              : 'Hapus tipe'
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
