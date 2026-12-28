/**
 * Minimal RFC 4180 CSV support: quoted fields, escaped quotes (""), embedded
 * commas/newlines, CRLF or LF line endings, and an optional UTF-8 BOM.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;

  const endField = () => {
    row.push(field);
    field = "";
  };
  const endRow = () => {
    endField();
    // Skip blank lines.
    if (row.length > 1 || row[0] !== "") rows.push(row);
    row = [];
  };

  for (; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"' && field === "") inQuotes = true;
    else if (ch === ",") endField();
    else if (ch === "\n") endRow();
    else if (ch === "\r") {
      if (text[i + 1] === "\n") i++;
      endRow();
    } else field += ch;
  }

  if (field !== "" || row.length > 0) endRow();
  return rows;
}

/**
 * Spreadsheet apps execute cells starting with these characters as formulas,
 * so exported text values get a leading apostrophe ("CSV injection").
 */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeField(value: string | number, { text }: { text: boolean }): string {
  let str = String(value);
  if (text && FORMULA_PREFIX.test(str)) str = `'${str}`;
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

/** Serializes rows to CSV. Numbers are written as-is; strings are escaped and neutralized. */
export function toCsv(rows: (string | number)[][]): string {
  return rows
    .map((row) => row.map((value) => escapeField(value, { text: typeof value === "string" })).join(","))
    .join("\r\n")
    .concat("\r\n");
}
