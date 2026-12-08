'use client';

import { Car, Bike } from 'lucide-react';

interface VillaParkingProps {
  parkingCars?: number | null;
  parkingMotorcycles?: number | null;
  parkingNote?: string | null;
}

export const VillaParking = ({ parkingCars, parkingMotorcycles, parkingNote }: VillaParkingProps) => {
  const specs = [
    {
      label: 'Kapasitas Mobil',
      value: parkingCars ? `${parkingCars} Mobil` : 'Belum diisi',
      isSet: Boolean(parkingCars),
      icon: Car,
    },
    {
      label: 'Kapasitas Motor',
      value: parkingMotorcycles ? `${parkingMotorcycles} Motor` : 'Belum diisi',
      isSet: Boolean(parkingMotorcycles),
      icon: Bike,
    },
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-heading">Parkir</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {specs.map((spec) => {
          const Icon = spec.icon;
          return (
            <div
              key={spec.label}
              className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-card/50 text-sm"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-muted text-muted-foreground">
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-muted-foreground text-xs font-medium">{spec.label}</span>
              </div>
              <span
                className={`text-xs text-right ${spec.isSet ? 'text-foreground' : 'text-destructive'
                  }`}
              >
                {spec.value}
              </span>
            </div>
          );
        })}
      </div>
      <div className="p-3.5 rounded-xl border border-border/70 bg-muted/20 text-xs flex items-start gap-2.5">
        <Car className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-foreground block">Catatan & Akses Parkir:</span>
          <span className={parkingNote ? 'text-muted-foreground' : 'text-destructive'}>
            {parkingNote || 'Belum diisi'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default VillaParking;
