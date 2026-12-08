import React from 'react';
import { AlertCircle } from 'lucide-react';
import { StepProps } from '../../types';
import { VIEW_OPTIONS } from '../../constants';
import { AirbnbCounter } from '../AirbnbCounter';
import { AirbnbOptionCard } from '../AirbnbOptionCard';

export function Step1Building({ currentVilla, form, updateField, updateFields, errors }: StepProps) {
  const handleFloorCountChange = (val: number) => {
    const updates: Record<string, any> = { floorCount: val };
    if (val === 1 && form.roomFloors) {
      const bedroomCount = Number(form.bedroomCount) || 1;
      const clamped: Record<number, number> = {};
      for (let i = 1; i <= bedroomCount; i++) {
        clamped[i] = 1;
      }
      updates.roomFloors = clamped;
      updates.hasFloor1Rooms = true;
      updates.floor1RoomCount = bedroomCount;
    }
    if (updateFields) {
      updateFields(updates);
    } else {
      updateField('floorCount', val);
      if (updates.roomFloors) {
        updateField('roomFloors', updates.roomFloors);
        updateField('hasFloor1Rooms', updates.hasFloor1Rooms);
        updateField('floor1RoomCount', updates.floor1RoomCount);
      }
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-8">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Beri tahu kami ukuran & karakteristik bangunan
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Informasi ini membantu tamu memahami kapasitas ruang di {currentVilla?.name}.
        </p>
      </div>

      <div className="space-y-6 pt-2">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-2">
            Total Luas Villa (m²) <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <input
              type="number"
              placeholder="Contoh: 500"
              value={form.totalArea || ''}
              onChange={(e) => updateField('totalArea', e.target.value)}
              className={`w-full text-base sm:text-lg font-medium p-4 rounded-xl border bg-background text-foreground focus:outline-none transition-colors ${errors.totalArea
                ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                : 'border-border focus:border-foreground'
                }`}
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">
              m²
            </div>
          </div>
          {errors.totalArea && (
            <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.totalArea}
            </p>
          )}
          <p className="text-xs text-muted-foreground mt-1.5">
            Luas keseluruhan bangunan dan area privat villa.
          </p>
        </div>

        <div className="divide-y divide-border border-t border-border">
          <div>
            <AirbnbCounter
              label={<>Jumlah Unit Bangunan <span className="text-red-500">*</span></>}
              description="Jumlah bangunan utama atau paviliun terpisah"
              value={Number(form.buildingCount) || 1}
              min={1}
              onChange={(val) => updateField('buildingCount', val)}
            />
            {errors.buildingCount && (
              <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.buildingCount}
              </p>
            )}
          </div>
          <div>
            <AirbnbCounter
              label={<>Jumlah Lantai <span className="text-red-500">*</span></>}
              description="Tinggi tingkat bangunan villa"
              value={Number(form.floorCount) || 1}
              min={1}
              onChange={handleFloorCountChange}
            />
            {errors.floorCount && (
              <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.floorCount}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-semibold text-foreground">
              Pemandangan Utama (View) <span className="text-red-500">*</span>
            </label>
          </div>
          {errors.viewType && (
            <p className="text-xs text-red-500 font-medium flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.viewType}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VIEW_OPTIONS.map((item) => {
              const isSelected = form.viewType === item.label;
              return (
                <AirbnbOptionCard
                  key={item.label}
                  icon={item.icon}
                  title={item.label}
                  selected={isSelected}
                  onClick={() => updateField('viewType', item.label)}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
