export const SITE_NAV_LINKS = [
  { key: "home", label: "Home", href: "/" },
  { key: "villaPuncak", label: "Villa Puncak", href: "/villa-puncak" },
  { key: "calendar", label: "Calendar", href: "/calendar" },
  { key: "about", label: "About", href: "/about" },
] as const;

export const SITE_CATEGORY_LINKS = [
  { label: "Villa", href: "/villa-puncak?type=villa" },
  { label: "Glamping", href: "/villa-puncak?type=glamping" },
  { label: "Home Stay", href: "/villa-puncak?type=home-stay" },
  { label: "Resort", href: "/villa-puncak?type=resort" },
] as const;
