import React from 'react';
import { Waves, Users, X, AlertCircle } from 'lucide-react';
import { StepProps } from '../../types';
import { AirbnbOptionCard } from '../AirbnbOptionCard';

export function Step4Pool({ currentVilla, form, updateField, errors }: StepProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-8">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Fasilitas kolam renang & pelampung
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Kolam renang adalah salah satu fasilitas paling dicari oleh para tamu di {currentVilla?.name}.
        </p>
      </div>

      <div className="space-y-3">
        <label className="block text-sm font-semibold text-foreground">
          Ketersediaan Kolam Renang <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <AirbnbOptionCard
            icon={Waves}
            title="Pribadi (Private)"
            subtitle="Khusus untuk penyewa villa"
            selected={form.hasPool && form.poolType === 'private'}
            onClick={() => {
              updateField('hasPool', true);
              updateField('poolType', 'private');
            }}
          />
          <AirbnbOptionCard
            icon={Users}
            title="Bersama (Shared)"
            subtitle="Dipakai bersama tamu lain"
            selected={form.hasPool && form.poolType === 'shared'}
            onClick={() => {
              updateField('hasPool', true);
              updateField('poolType', 'shared');
            }}
          />
          <AirbnbOptionCard
            icon={X}
            title="Tidak Ada"
            subtitle="Tidak ada fasilitas kolam"
            selected={!form.hasPool}
            onClick={() => updateField('hasPool', false)}
          />
        </div>
      </div>

      {form.hasPool && (
        <div className="space-y-6 pt-4 border-t border-border">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Kedalaman Dangkal (cm) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                placeholder="80"
                value={form.poolDepthShallow || ''}
                onChange={(e) => updateField('poolDepthShallow', Number(e.target.value))}
                className={`w-full p-3 rounded-xl border bg-background text-foreground text-sm focus:outline-none ${errors.poolDepthShallow
                  ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                  : 'border-border focus:border-foreground'
                  }`}
              />
              {errors.poolDepthShallow && (
                <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.poolDepthShallow}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Kedalaman Dalam (cm) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                placeholder="140"
                value={form.poolDepthDeep || ''}
                onChange={(e) => updateField('poolDepthDeep', Number(e.target.value))}
                className={`w-full p-3 rounded-xl border bg-background text-foreground text-sm focus:outline-none ${errors.poolDepthDeep
                  ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                  : 'border-border focus:border-foreground'
                  }`}
              />
              {errors.poolDepthDeep && (
                <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.poolDepthDeep}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Panjang Kolam (m) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                placeholder="8"
                value={form.poolLength || ''}
                onChange={(e) => updateField('poolLength', Number(e.target.value))}
                className={`w-full p-3 rounded-xl border bg-background text-foreground text-sm focus:outline-none ${errors.poolLength
                  ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                  : 'border-border focus:border-foreground'
                  }`}
              />
              {errors.poolLength && (
                <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.poolLength}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                Lebar Kolam (m) <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                placeholder="4"
                value={form.poolWidth || ''}
                onChange={(e) => updateField('poolWidth', Number(e.target.value))}
                className={`w-full p-3 rounded-xl border bg-background text-foreground text-sm focus:outline-none ${errors.poolWidth
                  ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                  : 'border-border focus:border-foreground'
                  }`}
              />
              {errors.poolWidth && (
                <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {errors.poolWidth}
                </p>
              )}
            </div>
          </div>

          {/* Floaties */}
          <div className="space-y-3 pt-2">
            <label className="block text-sm font-semibold text-foreground">
              Pelampung Karakter (Floaties) <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-3">
              <AirbnbOptionCard
                title="Ada (Gratis)"
                selected={form.hasFloaties && form.floatiesIsFree}
                onClick={() => {
                  updateField('hasFloaties', true);
                  updateField('floatiesIsFree', true);
                }}
              />
              <AirbnbOptionCard
                title="Ada (Sewa)"
                selected={form.hasFloaties && !form.floatiesIsFree}
                onClick={() => {
                  updateField('hasFloaties', true);
                  updateField('floatiesIsFree', false);
                }}
              />
              <AirbnbOptionCard
                title="Tidak Ada"
                selected={!form.hasFloaties}
                onClick={() => updateField('hasFloaties', false)}
              />
            </div>

            {form.hasFloaties && !form.floatiesIsFree && (
              <div className="pt-2">
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Tarif Sewa Floaties (Rp) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  placeholder="50000"
                  value={form.floatiesFee || ''}
                  onChange={(e) => updateField('floatiesFee', Number(e.target.value))}
                  className={`w-full max-w-xs p-3 rounded-xl border bg-background text-foreground text-sm focus:outline-none ${errors.floatiesFee
                    ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                    : 'border-border focus:border-foreground'
                    }`}
                />
                {errors.floatiesFee && (
                  <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {errors.floatiesFee}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Aturan Kolam */}
          <div className="space-y-2 pt-2">
            <label className="block text-sm font-semibold text-foreground">
              Peraturan Kolam Renang <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              placeholder="Contoh: Menggunakan (sabun, shampo, terigu, dll) yang mengotori kolam renang Denda Rp. 2.000.000."
              value={form.poolRules || ''}
              onChange={(e) => updateField('poolRules', e.target.value)}
              className={`w-full p-4 rounded-xl border bg-background text-foreground text-sm focus:outline-none transition-colors ${errors.poolRules
                ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                : 'border-border focus:border-foreground'
                }`}
            />
            {errors.poolRules && (
              <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {errors.poolRules}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
