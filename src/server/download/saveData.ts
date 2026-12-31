import { xlsx, type Sheet } from './xlsx';

export type Kind = 'xlsx' | 'json';
const TYPES: Readonly<Record<Kind, string>> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  json: 'application/json',
};

/** A file's name from what people typed: no folders, no hidden type, no control characters. */
export const fileName = (title: string, day: string, kind: Kind): string => {
  const safe = title
    .replace(/\p{Variation_Selector}|[^\p{L}\p{N}\p{M} _-]/gu, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60);
  return `${safe || 'data'}_${day}.${kind}`;
};

/**
 * Saves data as a file made here on the device: one shape for both kinds, the JSON as it is and
 * the spreadsheet as its tables. Whoever calls passes only what this person may see now.
 */
export function saveData(
  kind: Kind,
  { title, data, sheets, rtl }: { title: string; data: unknown; sheets: Sheet[]; rtl: boolean },
): void {
  const file = kind === 'json' ? JSON.stringify(data, null, 2) : xlsx(sheets, rtl);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([file], { type: TYPES[kind] }));
  // The day here, not in UTC.
  link.download = fileName(title, new Date().toLocaleDateString('sv'), kind);
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
