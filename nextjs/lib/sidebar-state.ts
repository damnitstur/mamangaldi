/**
 * Get sidebar state from cookie
 * Returns true (expanded) or false (collapsed)
 */
export function getSidebarStateFromCookie(): boolean {
  if (typeof document === 'undefined') {
    return true; // Default to expanded on server
  }

  const cookies = document.cookie.split('; ');
  const sidebarCookie = cookies.find((cookie) =>
    cookie.startsWith('sidebar_state=')
  );

  if (!sidebarCookie) {
    return true; // Default to expanded if no cookie
  }

  const value = sidebarCookie.split('=')[1];
  return value === 'true';
}
