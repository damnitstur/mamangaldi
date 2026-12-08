'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Logo, LogoSingle } from '@/components/Logo';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Search, Menu, Phone, Mail, X, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuLink,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { useBookingForm } from '@/app/components/forms/useBookingForm';
import { BookingButton } from '@/app/components/forms/BookingButton';
import { useWishlist } from '@/app/context/WishlistContext';
import { cn } from '@/lib/utils';
import dynamic from 'next/dynamic';

const BookingForm = dynamic(() => import('@/app/components/forms/BookingForm'), {
  ssr: false,
});

const AlgoliaSearch = dynamic(() => import('@/app/components/search/AlgoliaSearch'), {
  ssr: false,
  loading: () => null,
});

interface HeaderProps {
  onSearch?: (query: string) => void;
  embedded?: boolean;
  className?: string;
}

export default function Header({ onSearch, embedded = false, className }: HeaderProps) {
  const t = useTranslations('header');
  const tHomepage = useTranslations('homepage');
  const pathname = usePathname();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const {
    isBookingFormOpen,
    bookingFormMode,
    preselectedVilla,
    openBookingForm,
    closeBookingForm,
  } = useBookingForm();
  const { wishlistCount } = useWishlist();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsSearchOpen((open) => !open);
      }
    };

    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const isActive = useCallback(
    (path: string) => {
      if (!mounted || !pathname) return false;
      if (path === '/' || path === '') {
        return pathname === '/';
      }
      return pathname.startsWith(path);
    },
    [mounted, pathname]
  );

  const handleSearchClick = useCallback(() => {
    setIsSearchOpen(true);
  }, []);

  const navItems = useMemo(
    () => [
      { label: t('home'), href: '/', ariaLabel: t('home') },
      { label: t('villas'), href: '/villas', ariaLabel: t('villas') },
      { label: t('calendar'), href: '/calendar', ariaLabel: t('calendar') },
      { label: t('gallery'), href: '/gallery', ariaLabel: t('gallery') },
    ],
    [t]
  );

  const isVillaDetailPage = /^\/villa\/[^/]+$/.test(pathname || '');

  return (
    <header
      className={cn(
        embedded
          ? 'w-full z-20 transition-colors'
          : isVillaDetailPage
            ? 'border-b border-border bg-background relative z-20 transition-colors'
            : 'border-b border-border bg-background/95 backdrop-blur-md  transition-colors',
        !embedded && isVillaDetailPage && 'hidden md:block',
        className
      )}
    >
      <div className={cn(embedded ? 'w-full px-4 sm:px-6 lg:px-8' : 'container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl')}>
        <div className="flex items-center justify-between gap-4 py-3.5">
          {/* 1. Left: Brand Logo */}
          <Link
            href="/"
            className="flex items-center space-x-2 shrink-0 text-foreground transition-opacity hover:opacity-90"
            aria-label={tHomepage('aboutUs.brandName') || 'Mamang Aldi'}
          >
            {/* Desktop Full Logo */}
            <div className="hidden sm:block">
              <Logo variant={embedded ? 'white' : 'primary'} className="h-8 w-auto" height={32} />
            </div>
            {/* Mobile Mark Logo */}
            <div className="block sm:hidden">
              <LogoSingle variant={embedded ? 'white' : 'primary'} className="h-7 w-auto" height={28} />
            </div>
            <span className="sr-only">{tHomepage('aboutUs.brandName') || 'Mamang Aldi'}</span>
          </Link>

          {/* 2. Center: Desktop shadcn NavigationMenu */}
          <div className="hidden lg:flex flex-1 items-center justify-center px-4">
            <NavigationMenu>
              <NavigationMenuList>
                {navItems.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <NavigationMenuItem key={item.href}>
                      <NavigationMenuLink asChild active={active}>
                        <Link
                          href={item.href}
                          className={cn(
                            'relative inline-flex items-center rounded-none justify-center transition-colors text-sm px-3 py-1.5 hover:bg-muted/25',
                            embedded
                              ? active
                                ? 'text-primary-foreground border-y border-y-2 font-semibold'
                                : 'text-white/80 hover:text-white'
                              : active
                                ? 'text-primary font-semibold bg-transparent rounded-none'
                                : 'text-primary/75 hover:text-foreground'
                          )}
                          aria-label={item.ariaLabel}
                        >
                          {item.label}
                        </Link>
                      </NavigationMenuLink>
                    </NavigationMenuItem>
                  );
                })}
              </NavigationMenuList>
            </NavigationMenu>
          </div>

          {/* 3. Right: Search & Chat / Booking Button */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <Button
              variant={embedded ? 'secondary' : 'ghost'}
              size="icon"
              onClick={handleSearchClick}
              className="rounded-full"
              aria-label={t('search')}
            >
              <Search className="h-4 w-4" />
            </Button>

            {embedded ? (
              <Button
                onClick={() => openBookingForm('general')}
                className="rounded-full bg-white text-neutral-900 hover:bg-white/90 font-medium px-4 py-2 h-9 text-sm shadow-sm gap-2 transition-transform active:scale-95"
              >
                <MessageCircle className="h-4 w-4 text-neutral-900" />
                <span>Chat</span>
                {wishlistCount > 0 && (
                  <span className="inline-flex items-center justify-center h-4 min-w-4 px-1 text-[10px] font-bold bg-primary text-primary-foreground rounded-full">
                    {wishlistCount}
                  </span>
                )}
              </Button>
            ) : (
              <BookingButton onClick={() => openBookingForm('general')} badge={wishlistCount} />
            )}
          </div>

          {/* 4. Mobile Controls (Search & Hamburger Sheet) */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <Button
              variant={embedded ? 'secondary' : 'ghost'}
              size="icon"
              onClick={handleSearchClick}
              className={cn(
                'h-9.5 w-9.5 rounded-full',
                embedded && 'bg-white text-neutral-900 hover:bg-white/90 shadow-sm border-0'
              )}
              aria-label={t('search')}
            >
              <Search className="h-4 w-4" />
              <span className="sr-only">{t('search')}</span>
            </Button>

            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant={embedded ? 'secondary' : 'outline'}
                  size="icon"
                  className={cn(
                    'h-9.5 w-9.5 rounded-full relative',
                    embedded && 'bg-white text-neutral-900 hover:bg-white/90 shadow-sm border-0'
                  )}
                  aria-label="Toggle Menu"
                >
                  <Menu className="h-4 w-4" />
                  {wishlistCount > 0 && (
                    <span
                      className={cn(
                        'absolute -top-1 -right-1 flex h-4.5 min-w-4.5 px-1 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-xs animate-in zoom-in-50 duration-200',
                        embedded ? 'bg-red-500 ring-2 ring-white/80' : 'bg-red-500 ring-2 ring-background'
                      )}
                    >
                      {wishlistCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] sm:w-[350px] flex flex-col justify-between p-6">
                <div className="space-y-6">
                  <SheetHeader className="text-left pb-4 border-b border-border">
                    <SheetTitle className="flex items-center space-x-2">
                      <Logo className="h-7 w-auto" height={28} />
                    </SheetTitle>
                  </SheetHeader>

                  <nav className="flex flex-col space-y-1.5">
                    {navItems.map((item) => {
                      const active = isActive(item.href);
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={cn(
                            'px-4 py-2.5 text-sm rounded-xl transition-colors font-medium',
                            active
                              ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          )}
                        >
                          {item.label}
                        </Link>
                      );
                    })}
                  </nav>
                </div>

                <SheetFooter className="flex-col items-start gap-4 pt-4 border-t border-border mt-auto">
                  <div className="space-y-2 text-xs text-muted-foreground w-full">
                    <p className="font-semibold text-foreground uppercase tracking-wider">
                      {t('contactInfo')}
                    </p>
                    <a
                      href={`tel:${tHomepage('aboutUs.contact.office.phone')}`}
                      className="flex items-center gap-2 hover:text-primary transition-colors py-1"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      <span>{tHomepage('aboutUs.contact.office.phone')}</span>
                    </a>
                    <a
                      href={`mailto:${tHomepage('aboutUs.contact.office.email')}`}
                      className="flex items-center gap-2 hover:text-primary transition-colors py-1"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{tHomepage('aboutUs.contact.office.email')}</span>
                    </a>
                  </div>

                  <div className="w-full pt-2">
                    <BookingButton
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        openBookingForm('general');
                      }}
                      badge={wishlistCount}
                      className="w-full"
                    />
                  </div>
                </SheetFooter>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      <AlgoliaSearch isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {isBookingFormOpen && (
        <BookingForm
          isOpen={isBookingFormOpen}
          onClose={closeBookingForm}
          mode={bookingFormMode}
          preselectedVilla={preselectedVilla}
        />
      )}
    </header>
  );
}
