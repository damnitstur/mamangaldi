import { useTranslations } from 'next-intl';
import { Building2, Maximize, Layers } from 'lucide-react';

interface PropertyDetails {
  jumlah_bangunan?: number | string;
  luas_total?: number | string;
  jumlah_lantai?: number | string;
  jumlahBangunan?: number | string;
  luasTotal?: number | string;
  jumlahLantai?: number | string;
}

interface VillaPropertyDetailsProps {
  property: PropertyDetails;
}

export const VillaPropertyDetails = ({ property }: VillaPropertyDetailsProps) => {
  const t = useTranslations('villa.property');

  const buildings = property?.jumlah_bangunan ?? property?.jumlahBangunan;
  const area = property?.luas_total ?? property?.luasTotal;
  const floors = property?.jumlah_lantai ?? property?.jumlahLantai;

  const details = [
    {
      label: 'Luas Area Villa',
      value: area ? `${area} m²` : 'Belum diisi',
      isSet: Boolean(area),
      icon: Maximize,
    },
    {
      label: 'Jumlah Bangunan',
      value: buildings ? `${buildings} Bangunan` : 'Belum diisi',
      isSet: Boolean(buildings),
      icon: Building2,
    },
    {
      label: 'Jumlah Lantai',
      value: floors ? `${floors} Lantai` : 'Belum diisi',
      isSet: Boolean(floors),
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-xl tracking-tight">Spesifikasi & Ukuran Villa</h2>
      <div className="flex flex-col gap-2">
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
                className={`font-medium text-xs ${detail.isSet ? 'text-foreground' : 'text-destructive'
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

