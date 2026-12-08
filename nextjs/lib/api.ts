const API_BASE =
  typeof window === 'undefined'
    ? (process.env.INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:4006/api').replace(/\/$/, '')
    : (process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.mamangaldi.com/api').replace(/\/$/, '');

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const res = await fetch(`${API_BASE}${cleanPath}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    throw new Error(`API ${res.status}: ${cleanPath}`);
  }
  return res.json() as Promise<T>;
}
