/** Helpers for `npm run launch:keys`: tidy pasted values and write them into .env.launch. */

/** Accepts what people really paste: `KEY=value`, `KEY : value`, `psql '…'`, quotes, spaces. */
export function cleanPasted(raw: string): string {
  return raw
    .trim()
    .replace(/^[A-Z_]+\s*[=:]\s*/, "")
    .replace(/^psql\s+/, "")
    .replace(/^['"]|['"]$/g, "")
    .trim();
}

/** Replaces (or appends) KEY=value lines; every other line stays as it is. */
export function setEnvValues(text: string, values: Record<string, string>): string {
  const lines = text.split(/\r?\n/);
  for (const [key, value] of Object.entries(values)) {
    const i = lines.findIndex((l) => l.startsWith(`${key}=`));
    if (i >= 0) lines[i] = `${key}=${value}`;
    else lines.push(`${key}=${value}`);
  }
  return lines.join("\n");
}
