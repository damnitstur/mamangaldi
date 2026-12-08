/**
 * API Client utility for making authenticated requests to internal APIs
 * Automatically adds required headers for security validation
 */

const DEFAULT_HEADERS = {
  'X-Requested-By': 'elhafz-frontend',
  'Content-Type': 'application/json',
};

interface FetchOptions extends RequestInit {
  headers?: HeadersInit;
}

/**
 * Enhanced fetch with automatic authentication headers
 */
export async function apiClient(
  url: string,
  options: FetchOptions = {}
): Promise<Response> {
  const { headers = {}, ...restOptions } = options;

  // Merge default headers with custom headers
  const mergedHeaders = {
    ...DEFAULT_HEADERS,
    ...headers,
  };

  return fetch(url, {
    ...restOptions,
    headers: mergedHeaders,
  });
}

/**
 * Convenience method for GET requests
 */
export async function apiGet(url: string, options: FetchOptions = {}): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'GET',
  });
}

/**
 * Convenience method for POST requests
 */
export async function apiPost(
  url: string,
  body?: any,
  options: FetchOptions = {}
): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience method for PUT requests
 */
export async function apiPut(
  url: string,
  body?: any,
  options: FetchOptions = {}
): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });
}

/**
 * Convenience method for DELETE requests
 */
export async function apiDelete(url: string, options: FetchOptions = {}): Promise<Response> {
  return apiClient(url, {
    ...options,
    method: 'DELETE',
  });
}
