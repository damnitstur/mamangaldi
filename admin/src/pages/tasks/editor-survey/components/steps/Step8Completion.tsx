import React from 'react';
import { Check } from 'lucide-react';

interface Step8CompletionProps {
  villasCount: number;
  saving: boolean;
  onFinishAllTasks: () => void;
}

export function Step8Completion({ villasCount, saving, onFinishAllTasks }: Step8CompletionProps) {
  return (
    <div className="py-12 sm:py-20 flex flex-col items-center justify-center text-center space-y-8 animate-in fade-in zoom-in-95 duration-300">
      <div className="w-20 h-20 rounded-full border-2 border-foreground flex items-center justify-center text-foreground">
        <Check className="w-10 h-10 stroke-[2.5]" />
      </div>

      <div className="space-y-3 max-w-md">
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Seluruh pengisian selesai!
        </h2>
        <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
          Semua spesifikasi villa telah berhasil diverifikasi dan disinkronkan ke database katalog.
        </p>
      </div>

      <div className="w-full max-w-md p-5 rounded-2xl border border-border text-left space-y-3 text-sm">
        <div className="flex justify-between py-1 border-b border-border">
          <span className="text-muted-foreground">Total Villa Dilengkapi:</span>
          <span className="font-semibold">{villasCount} Villa</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-muted-foreground">Status Akses:</span>
          <span className="font-semibold">Akses Admin Terbuka</span>
        </div>
      </div>

      <button
        type="button"
        onClick={onFinishAllTasks}
        disabled={saving}
        className="bg-foreground hover:opacity-90 text-background font-semibold px-8 py-4 rounded-xl text-sm transition-all active:scale-98 shadow-md cursor-pointer disabled:opacity-50"
      >
        {saving ? 'Membuka Akses...' : 'Masuk ke Halaman Admin'}
      </button>
    </div>
  );
}
