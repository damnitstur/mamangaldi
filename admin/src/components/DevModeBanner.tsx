import React, { useState } from "react";
import { isMockEnabled } from "@/mock/mockAdapter";
import { MockStorage } from "@/mock/mockStorage";
import { Database, RotateCcw, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DevModeBanner() {
  const [isOpen, setIsOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [justReset, setJustReset] = useState(false);

  if (!isMockEnabled()) return null;

  const handleReset = () => {
    setResetting(true);
    MockStorage.resetAll();
    setTimeout(() => {
      setResetting(false);
      setJustReset(true);
      setTimeout(() => {
        setJustReset(false);
        window.location.reload();
      }, 600);
    }, 300);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 font-sans text-xs">
      {isOpen && (
        <div className="rounded-xl border border-border/80 bg-background/95 p-3.5 shadow-2xl backdrop-blur-md w-72 transition-all duration-200 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center gap-2 font-semibold text-foreground mb-1.5">
            <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Mode Dev Offline Aktif</span>
          </div>
          <p className="text-muted-foreground text-[11px] leading-relaxed mb-3">
            Aplikasi berjalan tanpa database & backend. Semua perubahan tersimpan di memori lokal browser.
          </p>
          <div className="flex items-center gap-2 pt-1 border-t border-border/50">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              disabled={resetting || justReset}
              className="w-full text-xs h-8 gap-1.5 font-medium"
            >
              {justReset ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Data Direset!</span>
                </>
              ) : (
                <>
                  <RotateCcw className={`h-3.5 w-3.5 ${resetting ? "animate-spin" : ""}`} />
                  <span>Reset Mock Data</span>
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group flex items-center gap-2 rounded-full border border-emerald-500/30 bg-background/90 px-3 py-1.5 shadow-lg backdrop-blur-md hover:border-emerald-500/60 hover:bg-background transition-all"
        title="Status Mode Dev Tanpa Database"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <span className="font-medium text-[11px] text-foreground flex items-center gap-1">
          <Database className="h-3 w-3 text-emerald-500" />
          Offline Dev Mode
        </span>
      </button>
    </div>
  );
}
