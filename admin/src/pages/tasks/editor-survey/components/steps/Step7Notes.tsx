import React from 'react';
import { ShieldCheck, AlertCircle } from 'lucide-react';
import { StepProps } from '../../types';

export function Step7Notes({ currentVilla, form, updateField, errors }: StepProps) {
  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Catatan operasional & konfirmasi
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Masukkan pesan tambahan dari PIC atau informasi internal villa {currentVilla?.name}.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-foreground mb-2">
            Catatan Internal PIC <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={5}
            placeholder="Contoh: Air panas menggunakan solar water heater kapasitas 200 liter. Genset otomatis menyala bila listrik PLN padam."
            value={form.additionalNotes || ''}
            onChange={(e) => updateField('additionalNotes', e.target.value)}
            className={`w-full p-4 rounded-xl border bg-background text-foreground text-sm focus:outline-none transition-colors ${
              errors.additionalNotes
                ? 'border-red-500 focus:border-red-500 ring-1 ring-red-500/30'
                : 'border-border focus:border-foreground'
            }`}
          />
          {errors.additionalNotes && (
            <p className="text-xs text-red-500 font-medium mt-1 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {errors.additionalNotes}
            </p>
          )}
        </div>

        <div className="p-5 rounded-2xl border border-border bg-muted/40 flex items-start gap-4">
          <ShieldCheck className="w-6 h-6 text-foreground shrink-0 mt-0.5" />
          <div>
            <div className="font-semibold text-sm text-foreground">
              Konfirmasi Data {currentVilla?.name}
            </div>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Klik tombol "Simpan & Villa Berikutnya" di pojok kanan bawah untuk menyimpan data villa ini dan beralih ke villa berikutnya. Anda juga dapat beralih ke villa lain kapan saja menggunakan dropdown di bagian atas.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
