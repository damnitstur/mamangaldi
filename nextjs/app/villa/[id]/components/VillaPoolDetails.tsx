import { Waves, Maximize2, ArrowDown, LifeBuoy, FileText, CheckCircle2 } from 'lucide-react';

interface PoolDetails {
  type?: string;
  length?: number | string;
  width?: number | string;
  depth_shallow?: number | string;
  depth_deep?: number | string;
  rules?: string;
  floaties_included?: boolean;
  floaties_is_free?: boolean;
  floaties_fee?: number;
  notes?: string;
  note?: string;
}

interface VillaPoolDetailsProps {
  pool: PoolDetails;
}

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export const VillaPoolDetails = ({ pool }: VillaPoolDetailsProps) => {
  const poolTypeRaw = pool?.type?.toLowerCase();
  const hasNoPool = poolTypeRaw === 'none';

  // Kontradiksi data (tipe=none tapi dimensi keisi, mis. sisa submit lama)
  // jangan ditampilkan — villa ini tidak punya kolam.
  if (hasNoPool) {
    return (
      <div className="space-y-4">
        <h2 className="font-heading text-xl tracking-tight">Fasilitas Kolam Renang & Floaties</h2>
        <div className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-muted text-muted-foreground">
              <Waves className="w-4 h-4" />
            </div>
            <span className="text-muted-foreground text-xs font-medium">Tipe Fasilitas Kolam</span>
          </div>
          <span className="text-destructive text-right">
            belum diisi.
          </span>
        </div>
        <p className="text-xs text-destructive italic">belum diisi.</p>
      </div>
    );
  }

  const poolTypeLabel =
    poolTypeRaw === 'private'
      ? 'Kolam Renang Pribadi (Private Pool)'
      : poolTypeRaw === 'shared'
        ? 'Kolam Renang Bersama (Shared Pool)'
        : pool?.type || 'Belum diisi';

  const len = pool?.length;
  const wid = pool?.width;
  const depShallow = pool?.depth_shallow;
  const depDeep = pool?.depth_deep;
  const rules = pool?.rules || pool?.notes || pool?.note;
  const hasFloaties = pool?.floaties_included;
  const floatiesFee = pool?.floaties_fee || 0;

  const floatiesLabel =
    hasFloaties === true
      ? pool?.floaties_is_free !== false && floatiesFee === 0
        ? 'Tersedia Gratis (Free)'
        : `Tersedia Berbayar (${formatRupiah(floatiesFee)})`
      : hasFloaties === false
        ? 'Tidak disediakan'
        : 'Belum diisi';

  const details = [
    {
      label: 'Tipe Fasilitas Kolam',
      value: poolTypeLabel,
      isSet: Boolean(pool?.type),
      icon: Waves,
    },
    {
      label: 'Ukuran Panjang',
      value: len ? `${len} Meter` : 'Belum diisi',
      isSet: Boolean(len),
      icon: Maximize2,
    },
    {
      label: 'Ukuran Lebar',
      value: wid ? `${wid} Meter` : 'Belum diisi',
      isSet: Boolean(wid),
      icon: Maximize2,
    },
    {
      label: 'Kedalaman Bagian Dangkal',
      value: depShallow ? `${depShallow} cm` : 'Belum diisi',
      isSet: Boolean(depShallow),
      icon: ArrowDown,
    },
    {
      label: 'Kedalaman Bagian Dalam',
      value: depDeep ? `${depDeep} cm` : 'Belum diisi',
      isSet: Boolean(depDeep),
      icon: ArrowDown,
    },
    {
      label: 'Pelampung / Floaties',
      value: floatiesLabel,
      isSet: hasFloaties !== undefined,
      icon: LifeBuoy,
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-xl font-bold tracking-tight">Fasilitas Kolam Renang & Floaties</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {details.map((detail) => {
          const Icon = detail.icon;
          return (
            <div
              key={detail.label}
              className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-muted text-muted-foreground">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-muted-foreground text-xs font-medium">{detail.label}</span>
              </div>
              <span
                className={`font-semibold text-xs sm:text-sm text-right ${detail.isSet ? 'text-foreground' : 'text-muted-foreground italic'
                  }`}
              >
                {detail.value}
              </span>
            </div>
          );
        })}
      </div>

      {/* Aturan dan Ketentuan Kolam */}
      <div className="p-4 rounded-xl border border-border/70 bg-muted/20 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <FileText className="w-4 h-4 text-primary" />
          <span>Aturan & Ketentuan Kolam Renang</span>
        </div>
        <p className={`text-xs leading-relaxed ${rules ? 'text-muted-foreground' : 'text-muted-foreground italic'}`}>
          {rules ? rules : 'Belum diisi'}
        </p>
      </div>
    </div>
  );
};

