"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDown, Check } from "lucide-react";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

function FlagIcon({ locale }: { locale: AppLocale }) {
  if (locale === "id") {
    return (
      <svg
        viewBox="0 0 24 16"
        aria-hidden="true"
        className="h-3 w-4 shrink-0 rounded-[2px] border border-black/10"
      >
        <rect width="24" height="8" fill="#E11D2E" />
        <rect y="8" width="24" height="8" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 16"
      aria-hidden="true"
      className="h-3 w-4 shrink-0 rounded-[2px] border border-black/10"
    >
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0L24 16M24 0L0 16" stroke="#FFFFFF" strokeWidth="3" />
      <path d="M0 0L24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M12 0V16M0 8H24" stroke="#FFFFFF" strokeWidth="5" />
      <path d="M12 0V16M0 8H24" stroke="#C8102E" strokeWidth="3" />
    </svg>
  );
}

const LOCALE_OPTIONS: ReadonlyArray<{
  code: AppLocale;
  shortLabel: string;
  label: string;
}> = [
  { code: "id", shortLabel: "ID", label: "Indonesia" },
  { code: "en", shortLabel: "EN", label: "English" },
];

export interface LanguageSwitcherProps {
  variant?: "light" | "dark";
  className?: string;
}

export function LanguageSwitcher({
  variant = "light",
  className,
}: LanguageSwitcherProps) {
  const currentLocale = useLocale() as AppLocale;
  const tCommon = useTranslations("common");
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const handleSelect = (nextLocale: AppLocale) => {
    setOpen(false);
    if (nextLocale === currentLocale) return;

    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;

    const queryString =
      typeof window !== "undefined" ? window.location.search : "";
    const targetPath = queryString ? `${pathname}${queryString}` : pathname;

    startTransition(() => {
      router.replace(targetPath, { locale: nextLocale });
    });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        aria-label={tCommon("language")}
        disabled={isPending}
        className={cn(
          "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold uppercase tracking-[0.04em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          variant === "dark"
            ? "border-white/25 bg-white/10 text-white hover:bg-white/20"
            : "border-foreground/20 bg-white text-foreground hover:border-foreground/50 hover:bg-muted/50",
          className
        )}
      >
        <FlagIcon locale={currentLocale} />
        <span>{currentLocale.toUpperCase()}</span>
        <ChevronDown className="size-3 opacity-70" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-36 rounded-xl border border-border bg-white p-1 shadow-lg"
      >
        <div role="menu" aria-label={tCommon("language")} className="space-y-0.5">
          {LOCALE_OPTIONS.map((opt) => {
            const active = opt.code === currentLocale;
            return (
              <button
                key={opt.code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => handleSelect(opt.code)}
                className={cn(
                  "flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                  active
                    ? "bg-muted font-semibold text-foreground"
                    : "text-foreground/80 hover:bg-muted/60 hover:text-foreground"
                )}
              >
                <span className="flex items-center gap-2">
                  <FlagIcon locale={opt.code} />
                  <span>{opt.label}</span>
                </span>
                {active && <Check className="size-3.5 text-foreground" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
