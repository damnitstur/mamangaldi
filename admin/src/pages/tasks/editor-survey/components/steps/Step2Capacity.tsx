import React from 'react';
import { AlertCircle } from 'lucide-react';
import { StepProps } from '../../types';
import { AirbnbCounter } from '../AirbnbCounter';

export function Step2Capacity({ currentVilla, form, updateField, errors }: StepProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-8">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Berapa banyak tamu yang dapat menginap?
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Pastikan kapasitas sesuai kenyamanan dan ketentuan di {currentVilla?.name}.
        </p>
      </div>

      <div className="divide-y divide-border border-y border-border">
        <div>
          <AirbnbCounter
            label={<>Kapasitas Maksimal <span className="text-red-500">*</span></>}
            description="Batas tertinggi jumlah orang yang diperbolehkan menginap"
            value={Number(form.maxGuests) || 20}
            min={1}
            onChange={(val) => updateField('maxGuests', val)}
          />
          {errors.maxGuests && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.maxGuests}
            </p>
          )}
        </div>

        <div>
          <AirbnbCounter
            label={<>Kapasitas Rekomendasi <span className="text-red-500">*</span></>}
            description="Kapasitas ideal paling nyaman untuk tamu"
            value={Number(form.recommendedGuests) || 15}
            min={1}
            onChange={(val) => updateField('recommendedGuests', val)}
          />
          {errors.recommendedGuests && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.recommendedGuests}
            </p>
          )}
        </div>

        <div>
          <AirbnbCounter
            label={<>Kapasitas Standar <span className="text-red-500">*</span></>}
            description="Kapasitas include tarif dasar tanpa biaya tambahan"
            value={Number(form.defaultCapacity) || 10}
            min={1}
            onChange={(val) => updateField('defaultCapacity', val)}
          />
          {errors.defaultCapacity && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.defaultCapacity}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
