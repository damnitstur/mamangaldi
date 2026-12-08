import React from 'react';
import { TaskVillaData } from '@/api/TaskApiClient';
import { Check } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { VillaFormData } from '../types';

interface EditorSurveyHeaderProps {
  villas: TaskVillaData[];
  currentVilla?: TaskVillaData;
  currentPropIdx: number;
  savedCount: number;
  formDataByProp: Record<number, VillaFormData>;
  saving: boolean;
  onSwitchVilla: (idx: number) => void;
  onSaveAndExit: () => void;
}

export function EditorSurveyHeader({
  villas,
  currentVilla,
  currentPropIdx,
  savedCount,
  formDataByProp,
  saving,
  onSwitchVilla,
  onSaveAndExit,
}: EditorSurveyHeaderProps) {
  return (
    <header className="h-20 shrink-0 px-6 sm:px-12 flex items-center justify-between border-b border-border bg-background z-30">
      {/* Left: Airbnb-inspired Minimalist Mark */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-foreground flex items-center justify-center font-black text-sm">
          el
        </div>
      </div>

      {/* Right: Select Villa & Simpan & Keluar */}
      <div className="flex items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold border border-border rounded-full hover:border-foreground transition-all bg-background text-foreground active:scale-98 cursor-pointer focus:outline-none"
            >
              <span className="max-w-[120px] sm:max-w-[200px] truncate">
                {currentVilla?.name || 'Select Villa'}
              </span>
            </button>
          </DropdownMenuTrigger>

          <DropdownMenuContent>
            <DropdownMenuLabel className="px-3 py-2 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
              <span>Pilih Villa</span>
              <span className="font-normal normal-case">{savedCount}/{villas.length} Selesai</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {villas.map((v, idx) => {
                const isSelected = idx === currentPropIdx;
                const isSaved = formDataByProp[v.id]?.isSaved;
                return (
                  <DropdownMenuItem
                    key={v.id}
                    onClick={() => onSwitchVilla(idx)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-xs cursor-pointer ${isSelected
                      ? 'bg-muted font-semibold text-foreground'
                      : 'hover:bg-muted/50 text-muted-foreground'
                      }`}
                  >
                    <span className="truncate pr-2">{v.name}</span>
                    {isSaved ? (
                      <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" /> Selesai
                      </span>
                    ) : isSelected ? (
                      <span className="text-[10px] bg-foreground text-background px-2 py-0.5 rounded-full font-medium shrink-0">
                        Aktif
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground shrink-0">Draft</span>
                    )}
                  </DropdownMenuItem>
                );
              })}
            </div>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Simpan & keluar */}
        <button
          type="button"
          onClick={onSaveAndExit}
          disabled={saving}
          className="px-4 py-2 text-xs sm:text-sm font-semibold border border-border rounded-full hover:border-foreground transition-all text-foreground disabled:opacity-50 active:scale-98 cursor-pointer"
        >
          Simpan & keluar
        </button>
      </div>
    </header>
  );
}
