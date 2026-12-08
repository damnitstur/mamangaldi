import type { TaxonomyType } from '@/api/TaxonomyApiClient';

/**
 * Centralized query key factory.
 * Gunakan keys ini secara konsisten di seluruh app supaya
 * cache invalidation bekerja dengan benar.
 *
 * Pattern: [domain, scope?, ...params]
 */
export const queryKeys = {
  // ─── Villas ──────────────────────────────────────────────
  villas: {
    all:    ()                               => ['villas'] as const,
    lists:  ()                               => ['villas', 'list'] as const,
    list:   (filters?: Record<string, any>)  => ['villas', 'list', filters ?? {}] as const,
    detail: (id: number | string)            => ['villas', 'detail', id] as const,
    pricing:(id: number | string)            => ['villas', 'pricing', id] as const,
    stats:  ()                               => ['villas', 'stats'] as const,
  },

  // ─── Taxonomies ───────────────────────────────────────────
  taxonomies: {
    all:    ()                               => ['taxonomies'] as const,
    lists:  ()                               => ['taxonomies', 'list'] as const,
    list:   (type?: TaxonomyType, active?: string) =>
                                                ['taxonomies', 'list', type ?? 'all', active ?? 'all'] as const,
    detail: (id: number)                     => ['taxonomies', 'detail', id] as const,
  },

  // ─── Gallery ──────────────────────────────────────────────
  gallery: {
    all:    ()                               => ['gallery'] as const,
    villa:  (villaId: number | string)       => ['gallery', 'villa', villaId] as const,
    image:  (villaId: number | string, imageId: number) => ['gallery', 'villa', villaId, 'image', imageId] as const,
    stats:  (villaId: number | string)       => ['gallery', 'villa', villaId, 'stats'] as const,
  },

  // ─── Dashboard ────────────────────────────────────────────
  dashboard: {
    stats:  (from?: string, to?: string)     => ['dashboard', 'stats', from, to] as const,
  },

  // ─── Reservations ─────────────────────────────────────────
  reservations: {
    all:    ()                               => ['reservations'] as const,
    lists:  ()                               => ['reservations', 'list'] as const,
    list:   (filters?: Record<string, any>)  => ['reservations', 'list', filters ?? {}] as const,
    detail: (id: number | string)            => ['reservations', 'detail', id] as const,
    workspace: (id: number | string)         => ['reservations', 'workspace', id] as const,
    requests: (filters?: Record<string, any>) => ['reservations', 'requests', filters ?? {}] as const,
    requestsCount: ()                        => ['reservations', 'requests-count'] as const,
  },

  // ─── Invoices ─────────────────────────────────────────────
  invoices: {
    all:    ()                               => ['invoices'] as const,
    lists:  ()                               => ['invoices', 'list'] as const,
    list:   (page?: number, perPage?: number) => ['invoices', 'list', page, perPage] as const,
    detail: (id: number)                     => ['invoices', 'detail', id] as const,
    stats:  (from?: string, to?: string)     => ['invoices', 'stats', from, to] as const,
  },

  // ─── Users ────────────────────────────────────────────────
  users: {
    all:    ()                               => ['users'] as const,
    lists:  ()                               => ['users', 'list'] as const,
    list:   (filters?: Record<string, any>)  => ['users', 'list', filters ?? {}] as const,
    detail: (id: number)                     => ['users', 'detail', id] as const,
    stats:  ()                               => ['users', 'stats'] as const,
    roles:  ()                               => ['users', 'roles'] as const,
  },

  // ─── Customers ────────────────────────────────────────────
  customers: {
    all:    ()                               => ['customers'] as const,
    lists:  ()                               => ['customers', 'list'] as const,
    list:   (filters?: Record<string, any>)  => ['customers', 'list', filters ?? {}] as const,
    detail: (id: number)                     => ['customers', 'detail', id] as const,
    stats:  ()                               => ['customers', 'stats'] as const,
  },

  // ─── Roles & Permissions ──────────────────────────────────
  roles: {
    all:    ()                               => ['roles'] as const,
    list:   (filters?: Record<string, any>)  => ['roles', 'list', filters ?? {}] as const,
    detail: (id: number)                     => ['roles', 'detail', id] as const,
    permissions: ()                          => ['roles', 'permissions'] as const,
  },

  // ─── Calendar ─────────────────────────────────────────────
  calendar: {
    events: (month: number, year: number)    => ['calendar', 'events', month, year] as const,
    villas: ()                               => ['calendar', 'villas'] as const,
  },

  // ─── Villa Base Price ─────────────────────────────────────
  villaBasePrice: {
    all:    ()                               => ['villa-base-price'] as const,
    list:   (villaId: number | string)       => ['villa-base-price', villaId] as const,
  },

  // ─── User Tasks ───────────────────────────────────────────
  tasks: {
    all:    ()                               => ['tasks'] as const,
    myTask: ()                               => ['tasks', 'my-task'] as const,
  },
} as const;
