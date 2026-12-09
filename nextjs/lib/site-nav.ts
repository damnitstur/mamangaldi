export const SITE_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Villa Puncak", href: "/villa-puncak" },
  { label: "Calendar", href: "/calendar" },
  { label: "About", href: "/about" },
] as const;

export const SITE_CATEGORY_LINKS = [
  { label: "Villa", href: "/villa-puncak?type=villa" },
  { label: "Glamping", href: "/villa-puncak?type=glamping" },
  { label: "Home Stay", href: "/villa-puncak?type=home-stay" },
  { label: "Resort", href: "/villa-puncak?type=resort" },
] as const;
