"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { Menu01Icon } from "@hugeicons/core-free-icons";
import { LogoSingle } from "@/components/Logo";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export const SITE_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Villa Puncak", href: "/villa-puncak" },
  { label: "Calendar", href: "/calendar" },
  { label: "About", href: "/about" },
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  const isActiveLink = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="w-full bg-background px-5 pt-6 pb-2 sm:px-10 lg:px-14">
      <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between md:justify-center">
        <div className="flex items-center gap-8 md:gap-9">
          <Link href="/" aria-label="Mamang Aldi Home" className="shrink-0">
            <LogoSingle height={24} />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 md:flex lg:gap-9"
          >
            {SITE_NAV_LINKS.map((link) => {
              const active = isActiveLink(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm transition-colors",
                    active
                      ? "font-semibold text-foreground underline decoration-1 underline-offset-4"
                      : "font-normal text-foreground/80 hover:text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}

            <Link
              href="#contact"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-8 rounded-full border-foreground/85 px-4 text-sm font-normal text-foreground hover:bg-foreground hover:text-background"
              )}
            >
              contact
            </Link>
          </nav>
        </div>

        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Buka menu navigasi"
              />
            }
          >
            <HugeiconsIcon icon={Menu01Icon} size={22} strokeWidth={1.75} />
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <LogoSingle height={20} />
                <span>Mamang Aldi</span>
              </SheetTitle>
            </SheetHeader>
            <nav
              aria-label="Navigasi mobile"
              className="flex flex-col gap-4 px-6 pt-2"
            >
              {SITE_NAV_LINKS.map((link) => {
                const active = isActiveLink(link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "text-base transition-colors",
                      active
                        ? "font-semibold text-foreground underline underline-offset-4"
                        : "text-foreground/75 hover:text-foreground"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <Link
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "mt-2 w-fit rounded-full border-foreground/85 px-5 font-normal"
                )}
              >
                contact
              </Link>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
