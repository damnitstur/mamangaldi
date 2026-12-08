import React, { useMemo } from 'react';
import { AlertCircle, Bed, Check } from 'lucide-react';
import { StepProps } from '../../types';
import { BED_SIZES_OPTIONS } from '../../constants';
import { AirbnbCounter } from '../AirbnbCounter';
import { AirbnbOptionCard } from '../AirbnbOptionCard';

export function Step3Bedrooms({ currentVilla, form, updateField, updateFields, errors }: StepProps) {
  const floorCount = Math.max(1, Number(form.floorCount) || 1);
  const bedroomCount = Math.max(1, Number(form.bedroomCount) || 1);

  const handleBedroomCountChange = (count: number) => {
    const currentFloors = { ...(form.roomFloors || {}) };
    const currentBeds = { ...(form.roomBeds || {}) };
    const newFloors: Record<number, number> = {};
    const newBeds: Record<number, string[]> = {};

    for (let i = 1; i <= count; i++) {
      newFloors[i] = floorCount === 1 ? 1 : (currentFloors[i] || (i <= floorCount ? i : 1));
      newBeds[i] = currentBeds[i] && currentBeds[i].length > 0
        ? currentBeds[i]
        : (i === 1 ? ['King Bed (180x200 cm)'] : ['Single Bed (90x200 cm)']);
    }
    const countFloor1 = Object.values(newFloors).filter((f) => f === 1).length;
    const allBedSizes = Array.from(new Set(Object.values(newBeds).flat()));

    if (updateFields) {
      updateFields({
        bedroomCount: count,
        roomFloors: newFloors,
        roomBeds: newBeds,
        bedSizes: allBedSizes,
        hasFloor1Rooms: countFloor1 > 0,
        floor1RoomCount: countFloor1,
      });
    } else {
      updateField('bedroomCount', count);
      updateField('roomFloors', newFloors);
      updateField('roomBeds', newBeds);
      updateField('bedSizes', allBedSizes);
      updateField('hasFloor1Rooms', countFloor1 > 0);
      updateField('floor1RoomCount', countFloor1);
    }
  };

  const handleSetRoomFloor = (roomNum: number, fl: number) => {
    if (floorCount === 1) return;
    const updated = { ...(form.roomFloors || {}) };
    updated[roomNum] = fl;
    const countFloor1 = Object.entries(updated).filter(
      ([r, f]) => Number(r) <= bedroomCount && f === 1
    ).length;

    if (updateFields) {
      updateFields({
        roomFloors: updated,
        hasFloor1Rooms: countFloor1 > 0,
        floor1RoomCount: countFloor1,
      });
    } else {
      updateField('roomFloors', updated);
      updateField('hasFloor1Rooms', countFloor1 > 0);
      updateField('floor1RoomCount', countFloor1);
    }
  };

  const handleToggleRoomBed = (roomNum: number, bedName: string) => {
    const updatedBeds = { ...(form.roomBeds || {}) };
    const currentRoomBeds = updatedBeds[roomNum] || [];
    let nextRoomBeds: string[];
    if (currentRoomBeds.includes(bedName)) {
      nextRoomBeds = currentRoomBeds.filter((b) => b !== bedName);
    } else {
      nextRoomBeds = [...currentRoomBeds, bedName];
    }
    updatedBeds[roomNum] = nextRoomBeds;

    // Union of all rooms' bed sizes
    const allBedSizes = Array.from(
      new Set(
        Object.entries(updatedBeds)
          .filter(([r]) => Number(r) <= bedroomCount)
          .flatMap(([_, b]) => b)
      )
    );

    if (updateFields) {
      updateFields({
        roomBeds: updatedBeds,
        bedSizes: allBedSizes,
      });
    } else {
      updateField('roomBeds', updatedBeds);
      updateField('bedSizes', allBedSizes);
    }
  };

  const floor1RoomsCount = useMemo(() => {
    if (floorCount === 1) return bedroomCount;
    let cnt = 0;
    for (let i = 1; i <= bedroomCount; i++) {
      if ((form.roomFloors?.[i] || 1) === 1) {
        cnt++;
      }
    }
    return cnt;
  }, [floorCount, bedroomCount, form.roomFloors]);

  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-8">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Rincian kamar tidur dan tempat tidur
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Beri tahu tamu posisi lantai dan ukuran kasur di setiap kamar tidur {currentVilla?.name}.
        </p>
      </div>

      <div className="divide-y divide-border border-y border-border">
        <div>
          <AirbnbCounter
            label={<>Total Kamar Tidur <span className="text-red-500">*</span></>}
            description="Jumlah ruang tidur yang tersedia"
            value={bedroomCount}
            min={1}
            onChange={handleBedroomCountChange}
          />
          {errors.bedroomCount && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.bedroomCount}
            </p>
          )}
        </div>
      </div>

      {/* Daftar Kamar Tidur: Lantai & Kasur Tersedia */}
      <div className="space-y-4 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div>
            <label className="block text-sm font-semibold text-foreground">
              Konfigurasi Setiap Kamar Tidur <span className="text-red-500">*</span>
            </label>
            <p className="text-xs text-muted-foreground mt-0.5">
              {floorCount === 1
                ? 'Karena di Langkah 1 villa memiliki 1 lantai, semua kamar otomatis berada di Lantai 1.'
                : `Pilih letak lantai dan jenis kasur untuk setiap kamar (Villa memiliki ${floorCount} lantai).`}
            </p>
          </div>
          <span className="inline-flex self-start sm:self-auto items-center text-xs font-semibold px-2.5 py-1 rounded-full bg-muted text-foreground border border-border shrink-0">
            {floorCount} Lantai
          </span>
        </div>

        {errors.roomFloors && (
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.roomFloors}
          </p>
        )}

        {errors.roomBeds && (
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.roomBeds}
          </p>
        )}

        {errors.bedSizes && (
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.bedSizes}
          </p>
        )}

        <div className="space-y-4">
          {Array.from({ length: bedroomCount }, (_, i) => i + 1).map((roomNum) => {
            const currentRoomFloor = floorCount === 1 ? 1 : (form.roomFloors?.[roomNum] || 1);
            const selectedBeds = form.roomBeds?.[roomNum] || [];
            const roomBedError = errors[`roomBed_${roomNum}`];

            return (
              <div
                key={roomNum}
                className="p-4 sm:p-5 rounded-2xl border border-border bg-card/70 space-y-4 shadow-2xs transition-all"
              >
                {/* Header: Room title + Floor selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/60">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-foreground text-background flex items-center justify-center font-black text-sm shrink-0">
                      {roomNum}
                    </div>
                    <div>
                      <h3 className="font-semibold text-base text-foreground">
                        Kamar {roomNum}
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {floorCount === 1 ? 'Lantai 1' : `Lantai ${currentRoomFloor}`}
                        {selectedBeds.length > 0
                          ? ` • ${selectedBeds.length} kasur dipilih`
                          : ' • Belum ada kasur dipilih'}
                      </p>
                    </div>
                  </div>

                  {/* Floor selector */}
                  {floorCount === 1 ? (
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-muted text-muted-foreground text-xs font-medium border border-border self-start sm:self-auto">
                      Lantai 1
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 self-start sm:self-auto flex-wrap">
                      <span className="text-xs text-muted-foreground mr-1">Letak:</span>
                      {Array.from({ length: floorCount }, (_, fi) => fi + 1).map((fl) => (
                        <button
                          key={fl}
                          type="button"
                          onClick={() => handleSetRoomFloor(roomNum, fl)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            currentRoomFloor === fl
                              ? 'bg-foreground text-background shadow-xs ring-1 ring-foreground'
                              : 'border border-border bg-background hover:border-foreground/40 text-foreground'
                          }`}
                        >
                          Lantai {fl}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Bed selection for this room */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <Bed className="w-3.5 h-3.5 text-muted-foreground" />
                      Ukuran Kasur Tersedia di Kamar {roomNum} <span className="text-red-500">*</span>
                    </label>
                    {selectedBeds.length > 0 && (
                      <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        ✓ {selectedBeds.length} tipe kasur
                      </span>
                    )}
                  </div>

                  {/* Bed selection pills / cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {BED_SIZES_OPTIONS.map((bed) => {
                      const isChecked = selectedBeds.includes(bed.name);
                      const Icon = bed.icon;
                      return (
                        <button
                          key={bed.name}
                          type="button"
                          onClick={() => handleToggleRoomBed(roomNum, bed.name)}
                          className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isChecked
                              ? 'border-foreground bg-foreground/5 font-semibold text-foreground ring-1 ring-foreground/20'
                              : 'border-border bg-background/50 hover:border-foreground/30 text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <div
                            className={`p-1.5 rounded-lg shrink-0 ${
                              isChecked
                                ? 'bg-foreground text-background'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-xs flex-1 truncate">{bed.name}</span>
                          {isChecked && (
                            <Check className="w-3.5 h-3.5 text-foreground shrink-0 stroke-[2.5]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {roomBedError && (
                    <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {roomBedError}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Ringkasan Keseluruhan Kamar & Kasur */}
        <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Kamar di Lantai 1 (Akses ramah lansia):</span>
            <span className="font-semibold text-foreground">
              {floor1RoomsCount} dari {bedroomCount} Kamar
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Seluruh tipe kasur tersedia di villa:</span>
            <span className="font-semibold text-foreground text-right truncate max-w-[240px]">
              {(form.bedSizes || []).length > 0
                ? (form.bedSizes || []).join(', ')
                : 'Belum dipilih'}
            </span>
          </div>
        </div>
      </div>

      {/* Ketentuan Extrabed */}
      <div className="space-y-4 pt-4 border-t border-border">
        <label className="block text-sm font-semibold text-foreground">
          Ketentuan Penambahan Kasur (Extrabed) <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <AirbnbOptionCard
            title="Gratis (Free)"
            subtitle="Sudah termasuk dalam fasilitas sewa"
            selected={form.extraBedIsFree === true}
            onClick={() => updateField('extraBedIsFree', true)}
          />
          <AirbnbOptionCard
            title="Berbayar"
            subtitle="Dikenakan biaya tambahan per kasur / malam"
            selected={form.extraBedIsFree === false}
            onClick={() => updateField('extraBedIsFree', false)}
          />
        </div>

        {!form.extraBedIsFree && (
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
              Tarif Sewa per Extrabed / Malam (Rp) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              placeholder="150000"
              value={form.extraBedFee || ''}
              onChange={(e) => updateField('extraBedFee', Number(e.target.value))}
              className={`w-full p-3.5 rounded-xl border bg-background text-foreground text-sm focus:outline-none transition-colors ${
                errors.extraBedFee
                  ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                  : 'border-border focus:border-foreground'
              }`}
            />
            {errors.extraBedFee && (
              <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.extraBedFee}
              </p>
            )}
          </div>
        )}

        <div>
          <AirbnbCounter
            label={<>Maksimal Unit Extrabed <span className="text-red-500">*</span></>}
            description="Berapa unit extrabed yang bisa disediakan"
            value={Number(form.maxExtraBed) || 4}
            min={0}
            onChange={(val) => updateField('maxExtraBed', val)}
          />
          {errors.maxExtraBed && (
            <p className="text-xs text-red-500 font-medium pb-2 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.maxExtraBed}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
