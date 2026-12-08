import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  FileText,
  Building2,
  CalendarCheck,
  Users,
  Tags,
  LayoutGrid,
  Loader2,
} from 'lucide-react';
import {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { useSidebar } from '@/components/ui/sidebar';
import { useAuth } from '@/context/AuthContext';
import { useGlobalSearch } from '@/hooks/queries/useGlobalSearch';
import { searchablePages } from '@/config/searchRegistry';

export function GlobalSearch() {
  const navigate = useNavigate();
  const { state } = useSidebar();
  const { userPermissions } = useAuth();

  const [open, setOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [debouncedValue, setDebouncedValue] = useState('');

  // Debounce input value by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(inputValue);
    }, 300);

    return () => clearTimeout(handler);
  }, [inputValue]);

  // Keyboard shortcut listener (⌘K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Fetch search results from backend
  const { data, isLoading } = useGlobalSearch(debouncedValue);
  const searchResults = data?.data?.results || [];

  // Filter allowed navigation pages locally
  const allowedPages = searchablePages.filter((page) => {
    if (!page.requiredPermission) return true;
    return userPermissions?.includes(page.requiredPermission);
  });

  const filteredPages = inputValue.trim().length > 0
    ? allowedPages.filter((page) => {
        const query = inputValue.toLowerCase();
        return (
          page.label.toLowerCase().includes(query) ||
          page.keywords.some((kw) => kw.toLowerCase().includes(query))
        );
      })
    : allowedPages;

  // Group search results by entity type
  const properties = searchResults.filter((r) => r.type === 'property');
  const units = searchResults.filter((r) => r.type === 'unit');
  const reservations = searchResults.filter((r) => r.type === 'reservation');
  const customers = searchResults.filter((r) => r.type === 'customer');
  const taxonomies = searchResults.filter((r) => r.type === 'taxonomy');

  const handleSelect = (route: string) => {
    setOpen(false);
    setInputValue('');
    navigate(route);
  };

  const hasAnyResults =
    filteredPages.length > 0 ||
    properties.length > 0 ||
    units.length > 0 ||
    reservations.length > 0 ||
    customers.length > 0 ||
    taxonomies.length > 0;

  return (
    <>
      {/* Sidebar Trigger */}
      {state === 'collapsed' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Cari data (⌘K)"
          className="flex size-8 items-center justify-center rounded hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors mx-auto"
        >
          <Search className="h-4 w-4 shrink-0 text-sidebar-foreground" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center gap-2 rounded border border-sidebar-border bg-sidebar-accent/30 px-3 py-1.5 text-xs text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
        >
          <Search className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1 text-left">Cari data...</span>
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-0.5 rounded border bg-muted px-1.5 font-mono text-[9px] font-medium opacity-100">
            <span className="text-[10px]">⌘</span>K
          </kbd>
        </button>
      )}

      {/* Command Dialog Search Overlay */}
      <CommandDialog open={open} onOpenChange={setOpen} title="Global Search" description="Cari data properti, reservasi, tamu, atau menu halaman.">
        <Command className="rounded-none border-none">
          <div className="relative">
            <CommandInput
              placeholder="Ketik kata kunci pencarian (min. 3 karakter)..."
              value={inputValue}
              onValueChange={setInputValue}
            />
            {isLoading && (
              <div className="absolute right-4 top-1/2 -translate-y-1/2">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            )}
          </div>
          <CommandList className="max-h-[400px]">
            {!isLoading && !hasAnyResults && (
              <CommandEmpty>Tidak ada hasil ditemukan.</CommandEmpty>
            )}

            {/* Group 1: Navigation Pages */}
            {filteredPages.length > 0 && (
              <CommandGroup heading="Menu & Halaman">
                {filteredPages.map((page) => (
                  <CommandItem
                    key={page.route}
                    onSelect={() => handleSelect(page.route)}
                    className="cursor-pointer"
                  >
                    <FileText className="mr-2 h-4 w-4 text-muted-foreground" />
                    <span>{page.label}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Group 2: Properties */}
            {properties.length > 0 && (
              <CommandGroup heading="🏠 Properties">
                {properties.map((p) => (
                  <CommandItem
                    key={`property-${p.id}`}
                    onSelect={() => handleSelect(p.route)}
                    className="cursor-pointer"
                  >
                    <Building2 className="mr-2 h-4 w-4 text-primary" />
                    <div className="flex flex-col">
                      <span className="font-medium">{p.title}</span>
                      <span className="text-xs text-muted-foreground">{p.subtitle}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Group 3: Units */}
            {units.length > 0 && (
              <CommandGroup heading="🛏 Units">
                {units.map((u) => (
                  <CommandItem
                    key={`unit-${u.id}`}
                    onSelect={() => handleSelect(u.route)}
                    className="cursor-pointer"
                  >
                    <LayoutGrid className="mr-2 h-4 w-4 text-indigo-500" />
                    <div className="flex flex-col">
                      <span className="font-medium">{u.title}</span>
                      <span className="text-xs text-muted-foreground">{u.subtitle}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Group 4: Reservations */}
            {reservations.length > 0 && (
              <CommandGroup heading="📅 Reservations">
                {reservations.map((r) => (
                  <CommandItem
                    key={`res-${r.id}`}
                    onSelect={() => handleSelect(r.route)}
                    className="cursor-pointer"
                  >
                    <CalendarCheck className="mr-2 h-4 w-4 text-emerald-500" />
                    <div className="flex flex-col">
                      <span className="font-medium">{r.title}</span>
                      <span className="text-xs text-muted-foreground">{r.subtitle}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Group 5: Customers */}
            {customers.length > 0 && (
              <CommandGroup heading="👤 Customers">
                {customers.map((c) => (
                  <CommandItem
                    key={`customer-${c.id}`}
                    onSelect={() => handleSelect(c.route)}
                    className="cursor-pointer"
                  >
                    <Users className="mr-2 h-4 w-4 text-amber-500" />
                    <div className="flex flex-col">
                      <span className="font-medium">{c.title}</span>
                      <span className="text-xs text-muted-foreground">{c.subtitle}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            {/* Group 6: Taxonomies */}
            {taxonomies.length > 0 && (
              <CommandGroup heading="🏷 Taxonomies">
                {taxonomies.map((t) => (
                  <CommandItem
                    key={`tax-${t.id}`}
                    onSelect={() => handleSelect(t.route)}
                    className="cursor-pointer"
                  >
                    <Tags className="mr-2 h-4 w-4 text-rose-500" />
                    <div className="flex flex-col">
                      <span className="font-medium">{t.title}</span>
                      <span className="text-xs text-muted-foreground">{t.subtitle}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
