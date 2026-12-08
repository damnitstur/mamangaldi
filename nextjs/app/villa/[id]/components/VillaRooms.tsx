import React from 'react';
import { BedDouble, Layers, Bed, Banknote } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface BedItem {
  id?: number;
  bed_type?: string;
  bedType?: string;
  type?: string;
  quantity?: number;
  count?: number;
  size?: string;
  label?: string;
}

interface Room {
  id: number | string;
  name: string;
  floor?: string | number | null;
  capacity?: number | null;
  bathroom_type?: string | null;
  notes?: string | null;
  beds?: BedItem[];
  bed_configuration?: BedItem[];
}

interface VillaRoomsProps {
  rooms: Room[];
  totalBedrooms?: number;
  extraBedCapacity?: number | null;
  extraBedFee?: number | null;
}

const BED_LABELS: Record<string, string> = {
  single: 'Single Bed',
  double: 'Double Bed',
  queen: 'Queen Bed',
  king: 'King Bed',
  bunk: 'Bunk Bed / Kasur Tingkat',
  sofa: 'Sofa Bed',
  futon: 'Futon',
  mattress: 'Kasur Busa Tambahan',
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export const VillaRooms = ({ rooms, totalBedrooms, extraBedCapacity, extraBedFee }: VillaRoomsProps) => {
  const hasRooms = Array.isArray(rooms) && rooms.length > 0;
  const total = hasRooms ? rooms.length : totalBedrooms || 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="font-heading text-xl tracking-tight">Spesifikasi Kamar</h2>
        <Badge variant="outline" className="text-xs">
          Total {total} Kamar
        </Badge>
      </div>

      {!hasRooms ? (
        <div className="p-4 rounded-xl border border-border/70 bg-card/50 text-xs text-muted-foreground flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BedDouble className="w-4 h-4 text-muted-foreground" />
            <span>Konfigurasi detail per kamar:</span>
          </div>
          <span className="text-xs text-destructive">Belum diisi</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {rooms.map((room, idx) => {
            const bedList = room.beds || room.bed_configuration || [];
            const floorNum = Number(room.floor) || 1;

            return (
              <div
                key={room.id ?? idx}
                className="p-4 rounded-xl border border-border/70 bg-card/60 space-y-3 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-foreground text-background flex items-center justify-center font-bold text-xs">
                      {idx + 1}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm text-foreground">
                        Kamar {idx + 1} (Lantai {floorNum})
                      </h4>
                      <p className="text-[11px] text-muted-foreground">
                        {room.name && room.name !== `Kamar ${idx + 1}` ? room.name : floorNum === 1 ? 'Akses Ramah Lansia' : `Lantai ${floorNum}`}
                      </p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-[11px] font-normal">
                    <Layers className="w-3 h-3 mr-1" />
                    Lantai {floorNum}
                  </Badge>
                </div>

                <div className="pt-1 space-y-1.5">
                  <span className="text-[11px] font-semibold text-muted-foreground block">
                    Ukuran bed:
                  </span>
                  {bedList.length > 0 ? (
                    <div className="space-y-1.5">
                      {bedList.map((b, bi) => {
                        const rawType = (b.bed_type || b.bedType || b.type || '').toLowerCase();
                        const label = b.label || BED_LABELS[rawType] || rawType || 'Kasur';
                        const qty = Number(b.quantity ?? (b as any).count ?? 1);
                        const size = b.size ? ` — ${b.size}` : '';
                        return (
                          <span
                            key={bi}
                            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-muted text-[11px] font-medium text-foreground border border-border/60"
                          >
                            <Bed className="w-3 h-3 text-muted-foreground shrink-0" />
                            <span>{qty}x {label}{size}</span>
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-xs text-destructive">Belum diisi</span>
                  )}
                </div>

                {room.notes && (
                  <p className="text-[11px] text-xs text-destructive pt-1 border-t border-border/40">
                    {room.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Ketentuan extra bed — ikut section kamar sesuai form admin */}
      <div className="grid grid-cols-1 gap-3">
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground">
              <BedDouble className="w-4 h-4" />
            </div>
            <span className="text-muted-foreground text-xs font-medium">Ketentuan unit extra bed</span>
          </div>
          <span className="text-xs text-right text-foreground">
            {extraBedCapacity != null && extraBedCapacity > 0
              ? `Maksimal ${extraBedCapacity} Unit`
              : extraBedCapacity === 0
                ? 'Tidak tersedia'
                : 'Belum diisi'}
          </span>
        </div>
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground">
              <Banknote className="w-4 h-4" />
            </div>
            <span className="text-muted-foreground text-xs font-medium">Ketentuan biaya extra bed</span>
          </div>
          <span className="text-xs text-right text-foreground">
            {extraBedCapacity === 0
              ? 'Tidak ada extrabed'
              : extraBedFee === 0 || extraBedFee == null
                ? 'Gratis (Free)'
                : `${formatRupiah(Number(extraBedFee))} / malam`}
          </span>
        </div>
      </div>
    </div>
  );
};

export default VillaRooms;
