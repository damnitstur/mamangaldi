"use client";

import * as React from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { LogoSingle } from "@/components/Logo";
import { cn } from "@/lib/utils";

const PLACEHOLDER_THEMES = [
  {
    bg: "from-[#F2F4EF] via-[#E8EDE2] to-[#DCE3D3]",
    text: "text-[#1F2E1A]",
    subtext: "text-[#4D5D46]",
    badge: "border-[#1F2E1A]/15 bg-white/70 text-[#3B4B35]",
    logoVariant: "dark" as const,
  },
  {
    bg: "from-[#F5F2EC] via-[#ECE7DD] to-[#DFD8CA]",
    text: "text-[#2C261E]",
    subtext: "text-[#63594C]",
    badge: "border-[#2C261E]/15 bg-white/70 text-[#52483B]",
    logoVariant: "monochrome" as const,
  },
  {
    bg: "from-[#EFF2F4] via-[#E3E9EE] to-[#D4DDE5]",
    text: "text-[#1E2A33]",
    subtext: "text-[#516270]",
    badge: "border-[#1E2A33]/15 bg-white/70 text-[#3F4F5C]",
    logoVariant: "monochrome" as const,
  },
  {
    bg: "from-[#F4F1F0] via-[#EAE3E0] to-[#DDD3CE]",
    text: "text-[#2E2421]",
    subtext: "text-[#665651]",
    badge: "border-[#2E2421]/15 bg-white/70 text-[#544641]",
    logoVariant: "monochrome" as const,
  },
  {
    bg: "from-[#EDF3F1] via-[#DFEBE7] to-[#CFE0DA]",
    text: "text-[#182C26]",
    subtext: "text-[#46635A]",
    badge: "border-[#182C26]/15 bg-white/70 text-[#334F46]",
    logoVariant: "dark" as const,
  },
];

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export interface VillaImageProps {
  src?: string | null;
  alt: string;
  label: string;
  seed?: string;
  sizes?: string;
  priority?: boolean;
  /** Mode slot samping menengah di Hero */
  compact?: boolean;
  /** Mode slot paling luar (sangat kecil) di Hero */
  tiny?: boolean;
  className?: string;
  placeholderClassName?: string;
}

export function VillaImage({
  src,
  alt,
  label,
  seed,
  sizes,
  priority = false,
  compact = false,
  tiny = false,
  className,
  placeholderClassName,
}: VillaImageProps) {
  const tCommon = useTranslations("common");
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  const cleanSrc = src?.trim() || "";
  if (cleanSrc && !failed) {
    return (
      <Image
        src={cleanSrc}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        decoding="async"
        onError={() => setFailed(true)}
        className={cn("object-cover", className)}
      />
    );
  }

  const theme =
    PLACEHOLDER_THEMES[hashSeed(seed || label) % PLACEHOLDER_THEMES.length];

  if (tiny) {
    return (
      <div
        aria-label={tCommon("photoUnavailableAria", { label })}
        className={cn(
          "flex h-full w-full items-center justify-center bg-gradient-to-br",
          theme.bg,
          theme.text,
          placeholderClassName
        )}
      >
        <LogoSingle height={14} variant={theme.logoVariant} className="opacity-75" />
      </div>
    );
  }

  if (compact) {
    return (
      <div
        aria-label={tCommon("photoUnavailableAria", { label })}
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br p-3 text-center",
          theme.bg,
          theme.text,
          placeholderClassName
        )}
      >
        <LogoSingle height={18} variant={theme.logoVariant} className="opacity-75" />
        <span className="line-clamp-2 text-[10px] font-semibold uppercase tracking-[0.06em] leading-tight">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div
      aria-label={tCommon("photoUnavailableAria", { label })}
      className={cn(
        "relative flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br p-5 text-center",
        theme.bg,
        theme.text,
        placeholderClassName
      )}
    >
      <LogoSingle height={28} variant={theme.logoVariant} className="opacity-85" />
      <div className="space-y-1">
        <p className="line-clamp-2 text-xs font-semibold uppercase tracking-[0.08em] sm:text-sm">
          {label}
        </p>
        <p className={cn("text-[10px] tracking-[0.04em]", theme.subtext)}>
          Mamang Aldi Puncak
        </p>
      </div>
      <span
        className={cn(
          "rounded-full border px-2.5 py-0.5 text-[10px] font-medium tracking-[0.02em]",
          theme.badge
        )}
      >
        {tCommon("photoComingSoon")}
      </span>
    </div>
  );
}
