import React from 'react';
import { STEPS } from '../constants';

interface EditorSurveyFooterProps {
  currentStep: number;
  saving: boolean;
  currentPropIdx: number;
  villasCount: number;
  onPrevStep: () => void;
  onNextStep: () => void;
  onSaveCurrentVilla: () => void;
}

export function EditorSurveyFooter({
  currentStep,
  saving,
  currentPropIdx,
  villasCount,
  onPrevStep,
  onNextStep,
  onSaveCurrentVilla,
}: EditorSurveyFooterProps) {
  if (currentStep >= 8) return null;

  return (
    <footer className="shrink-0 bg-background border-t border-border z-30 sticky bottom-0">
      {/* Segmented horizontal progress bar across top edge of footer */}
      <div className="w-full flex gap-1.5 px-6 sm:px-12 pt-3">
        {STEPS.slice(0, 7).map((s) => (
          <div
            key={s.id}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              s.id <= currentStep ? 'bg-foreground' : 'bg-muted'
            }`}
          />
        ))}
      </div>

      <div className="px-6 sm:px-12 py-4 flex items-center justify-between">
        {/* Kembali button */}
        <button
          type="button"
          onClick={onPrevStep}
          disabled={currentStep === 1 || saving}
          className="text-sm font-semibold underline text-foreground disabled:opacity-20 disabled:no-underline cursor-pointer disabled:cursor-not-allowed hover:opacity-75 transition-opacity"
        >
          Kembali
        </button>

        {/* Berikutnya / Simpan button */}
        <div className="flex items-center gap-3">
          {currentStep === 7 ? (
            <button
              type="button"
              disabled={saving}
              onClick={onSaveCurrentVilla}
              className="bg-foreground hover:opacity-90 text-background font-semibold px-7 py-3 rounded-lg text-sm transition-all active:scale-98 disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'Menyimpan...'
                : currentPropIdx < villasCount - 1
                  ? 'Simpan & Villa Berikutnya'
                  : 'Simpan & Selesai'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onNextStep}
              className="bg-foreground hover:opacity-90 text-background font-semibold px-7 py-3 rounded-lg text-sm transition-all active:scale-98 cursor-pointer"
            >
              Berikutnya
            </button>
          )}
        </div>
      </div>
    </footer>
  );
}
