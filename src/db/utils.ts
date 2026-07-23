type Row = Record<string, unknown>;

/** Convert a snake_case DB row to camelCase for the frontend. */
export function toCamel<T = Row>(row: Row): T {
  const out: Row = {};
  for (const [key, value] of Object.entries(row)) {
    const camel = key.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
    out[camel] = value;
  }
  return out as T;
}

export function toCamelAll<T = Row>(rows: Row[]): T[] {
  return rows.map((r) => toCamel<T>(r));
}
