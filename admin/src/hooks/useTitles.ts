import titles from '@/config/titles.json';

/**
 * Hook to access application titles and labels
 * All hardcoded text should come from this hook
 */
export function useTitles() {
  return titles;
}

/**
 * Get a nested value from titles object
 * Usage: getTitleValue('pages.dashboard.heading')
 */
export function getTitleValue(path: string, defaultValue: string = ''): string {
  const keys = path.split('.');
  let value: any = titles;

  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key];
    } else {
      return defaultValue;
    }
  }

  return typeof value === 'string' ? value : defaultValue;
}

/**
 * Interpolate values into title strings
 * Usage: interpolateTitle('Welcome back, {name}!', { name: 'John' })
 */
export function interpolateTitle(template: string, variables: Record<string, string>): string {
  let result = template;
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(`{${key}}`, value);
  });
  return result;
}
