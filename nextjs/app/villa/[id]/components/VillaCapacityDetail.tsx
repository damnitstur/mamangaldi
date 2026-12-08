import { Users, ShieldCheck } from 'lucide-react';

interface CapacityDetail {
  max_guests?: number | null;
  default_capacity?: number | null;
  recommended_guests?: number | null;
}

interface VillaCapacityDetailProps {
  capacityDetail: CapacityDetail | null;
}

export const VillaCapacityDetail = ({ capacityDetail }: VillaCapacityDetailProps) => {
  const defCap = capacityDetail?.default_capacity;
  const recCap = capacityDetail?.recommended_guests;
  const maxCap = capacityDetail?.max_guests;

  const details = [
    {
      label: 'Kapasitas Tamu',
      value: defCap ? `${defCap} Tamu` : 'Belum diisi',
      isSet: Boolean(defCap),
      icon: Users,
    },
    {
      label: 'Kapasitas Tamu Rekomendasi',
      value: recCap ? `${recCap} Tamu` : 'Belum diisi',
      isSet: Boolean(recCap),
      icon: Users,
    },
    {
      label: 'Kapasitas Tamu Maksimal',
      value: maxCap ? `${maxCap} Tamu` : 'Belum diisi',
      isSet: Boolean(maxCap),
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-xl tracking-tight">Kapasitas Tamu & Extra Bed</h2>
      <div className="grid grid-cols-1 gap-3">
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
                className={`font-semibold text-xs sm:text-sm text-right ${detail.isSet ? 'text-foreground' : 'text-destructive'
                  }`}
              >
                {detail.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VillaCapacityDetail;

