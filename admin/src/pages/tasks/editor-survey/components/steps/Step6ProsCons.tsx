import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { StepProps } from '../../types';

export function Step6ProsCons({ currentVilla, form, updateField, errors }: StepProps) {
  const [newProInput, setNewProInput] = useState('');
  const [newConInput, setNewConInput] = useState('');

  const handleAddPro = () => {
    if (!newProInput.trim()) return;
    const currentPros = form.pros || [];
    updateField('pros', [...currentPros, newProInput.trim()]);
    setNewProInput('');
  };

  const handleRemovePro = (index: number) => {
    const currentPros = form.pros || [];
    updateField('pros', currentPros.filter((_: any, i: number) => i !== index));
  };

  const handleAddCon = () => {
    if (!newConInput.trim()) return;
    const currentCons = form.cons || [];
    updateField('cons', [...currentCons, newConInput.trim()]);
    setNewConInput('');
  };

  const handleRemoveCon = (index: number) => {
    const currentCons = form.cons || [];
    updateField('cons', currentCons.filter((_: any, i: number) => i !== index));
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200 pb-8">
      <div>
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-tight text-foreground leading-[1.25]">
          Kelebihan & perhatian khusus villa
        </h1>
        <p className="text-sm sm:text-base text-muted-foreground mt-2">
          Transparansi informasi membuat ulasan tamu tetap tinggi dan terhindar dari komplain di {currentVilla?.name}.
        </p>
      </div>

      {/* Kelebihan */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-foreground">
          Kelebihan Villa ({form.pros?.length || 0}) <span className="text-red-500">*</span>
        </label>
        {errors.pros && (
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.pros}
          </p>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Tambah kelebihan (misal: Pemandangan 360 derajat pegunungan)"
            value={newProInput}
            onChange={(e) => setNewProInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddPro();
              }
            }}
            className="flex-1 p-3.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-foreground"
          />
          <button
            type="button"
            onClick={handleAddPro}
            className="px-5 py-3.5 bg-foreground text-background rounded-xl font-semibold text-xs hover:opacity-90 transition-colors shrink-0 cursor-pointer"
          >
            Tambah
          </button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {(form.pros || []).map((pro: string, i: number) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-foreground bg-foreground text-background text-xs font-medium"
            >
              <span>{pro}</span>
              <X
                className="w-3.5 h-3.5 cursor-pointer opacity-70 hover:opacity-100"
                onClick={() => handleRemovePro(i)}
              />
            </span>
          ))}
        </div>
      </div>

      {/* Kekurangan */}
      <div className="space-y-3 pt-4 border-t border-border">
        <label className="block text-sm font-semibold text-foreground">
          Kekurangan / Perhatian Khusus ({form.cons?.length || 0}) <span className="text-red-500">*</span>
        </label>
        {errors.cons && (
          <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            {errors.cons}
          </p>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Tambah catatan khusus (misal: Akses jalan agak sempit di 50 meter terakhir)"
            value={newConInput}
            onChange={(e) => setNewConInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCon();
              }
            }}
            className="flex-1 p-3.5 rounded-xl border border-border bg-background text-foreground text-sm focus:outline-none focus:border-foreground"
          />
          <button
            type="button"
            onClick={handleAddCon}
            className="px-5 py-3.5 border border-border hover:border-foreground text-foreground rounded-xl font-semibold text-xs transition-colors shrink-0 cursor-pointer"
          >
            Tambah
          </button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {(form.cons || []).map((con: string, i: number) => (
            <span
              key={i}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-muted text-muted-foreground text-xs font-medium"
            >
              <span>{con}</span>
              <X
                className="w-3.5 h-3.5 cursor-pointer text-muted-foreground hover:text-foreground"
                onClick={() => handleRemoveCon(i)}
              />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
