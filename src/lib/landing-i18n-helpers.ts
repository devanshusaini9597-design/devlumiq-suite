/** Build a list of translation keys like prefix.0, prefix.1, … */
export function tList(
  t: (key: string) => string,
  prefix: string,
  count: number,
): string[] {
  return Array.from({ length: count }, (_, i) => t(`${prefix}.${i}`));
}

/** Build objects from indexed translation keys */
export function tIndexed<T extends Record<string, string>>(
  t: (key: string) => string,
  prefix: string,
  count: number,
  fields: (keyof T)[],
): T[] {
  return Array.from({ length: count }, (_, i) => {
    const row = {} as T;
    for (const field of fields) {
      row[field] = t(`${prefix}.${i}.${String(field)}`) as T[keyof T];
    }
    return row;
  });
}
