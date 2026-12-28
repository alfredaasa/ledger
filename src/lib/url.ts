export type QueryValues = Record<string, string | number | undefined | null>;

/** Builds `path?query`, dropping empty values. `overrides` win over `base`. */
export function withQuery(path: string, base: QueryValues, overrides: QueryValues = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...base, ...overrides })) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${path}?${query}` : path;
}

/** Reads a single string from Next.js `searchParams` (which may hold arrays). */
export function param(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
