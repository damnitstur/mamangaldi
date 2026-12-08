import React from 'react';
import { AlertCircle } from 'lucide-react';
import { StepProps } from '../../types';
import { AirbnbCounter } from '../AirbnbCounter';

export function Step5Parking({ currentVilla, form, updateField, errors }: StepProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Kapasitas parkir & akses kendaraan
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Berapa banyak kendaraan yang dapat diparkir di area {currentVilla?.name}?
        </p>
      </div>

      <div className="divide-y divide-border border-y border-border">
        <div>
          <AirbnbCounter
            label={<>Parkir Mobil (Unit) <span className="text-red-500">*</span></>}
            description="Kapasitas garasi dan carport untuk kendaraan roda 4"
            value={Number(form.parkingCars) || 0}
            min={0}
            onChange={(val) => updateField('parkingCars', val)}
          />
          {errors.parkingCars && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.parkingCars}
            </p>
          )}
        </div>

        <div>
          <AirbnbCounter
            label={<>Parkir Motor (Unit) <span className="text-red-500">*</span></>}
            description="Kapasitas parkir untuk sepeda motor"
            value={Number(form.parkingMotorcycles) || 0}
            min={0}
            onChange={(val) => updateField('parkingMotorcycles', val)}
          />
          {errors.parkingMotorcycles && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.parkingMotorcycles}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2 pt-2">
        <label className="block text-sm font-semibold text-foreground">
          Keterangan Akses Kendaraan & Parkir <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          placeholder="Contoh: Muat 6 mobil minibus dan bus pariwisata medium dapat masuk"
          value={form.parkingNotes || ''}
          onChange={(e) => updateField('parkingNotes', e.target.value)}
          className={`w-full p-4 rounded-xl border bg-background text-foreground text-sm focus:outline-none transition-colors ${
            errors.parkingNotes
              ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
              : 'border-border focus:border-foreground'
          }`}
        />
        {errors.parkingNotes && (
          <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.parkingNotes}
          </p>
        )}
      </div>
    </div>
  );
}
