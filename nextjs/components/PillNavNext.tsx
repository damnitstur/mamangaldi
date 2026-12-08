'use client';

import React, { useState } from 'react';
import Link from 'next/link';

export type PillNavItem = {
  label: string;
  href: string;
  ariaLabel?: string;
};

export interface PillNavNextProps {
  logo: React.ReactNode;
  items: PillNavItem[];
  activeHref?: string;
  className?: string;
}

const PillNavNext: React.FC<PillNavNextProps> = ({
  logo,
  items,
  activeHref,
  className = ''
}) => {
  const [mounted, setMounted] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch by not rendering until mounted
  if (!mounted) {
    return null;
  }

  return (
    <nav
      className={`hidden lg:flex w-max items-center justify-start box-border ${className}`}
      aria-label="Primary"
    >
      <Link
        href={items?.[0]?.href || '/'}
        aria-label="Home"
        className="pill-nav-logo shadow-xs border rounded-full p-2 inline-flex items-center justify-center overflow-hidden w-[42px] h-[42px] bg-muted transition-transform duration-300"
      >
        <div className="pill-nav-logo-inner w-full h-full flex items-center justify-center transition-transform duration-500">
          {logo}
        </div>
      </Link>

      <div className="relative items-center rounded-full flex ml-2 h-[42px] border shadow-xs">
        <ul role="menubar" className="list-none flex items-stretch m-0 p-[3px] h-full gap-[3px]">
          {items.map((item, i) => {
            const isActive = activeHref === item.href;

            return (
              <li key={item.href} role="none" className="flex h-full">
                <Link
                  role="menuitem"
                  href={item.href}
                  className={`pill-nav-item relative inline-flex items-center justify-center h-full no-underline rounded-full text-[16px] leading-none tracking-[0.2px] whitespace-nowrap px-[18px] overflow-hidden ${
                    isActive
                      ? 'text-foreground font-semibold'
                      : 'bg-muted text-foreground'
                  }`}
                  aria-label={item.ariaLabel || item.label}
                >
                  {!isActive && (
                    <>
                      <span className="pill-nav-circle absolute inset-0 rounded-full bg-accent scale-0 origin-bottom transition-transform duration-500 ease-out" />
                      <span className="pill-nav-label-hover absolute inset-0 flex items-center justify-center z-20 text-foreground translate-y-full opacity-0 transition-all duration-500 ease-out">
                        {item.label}
                      </span>
                    </>
                  )}
                  <span className="pill-nav-label relative z-10 transition-all duration-200 ease-out">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
};

// Memoize component to prevent unnecessary re-renders
export default React.memo(PillNavNext);
