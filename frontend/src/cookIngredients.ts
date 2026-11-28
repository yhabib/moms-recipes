/**
 * Turns what the user typed into a list of ingredients: one per line or
 * comma-separated, trimmed, without blanks and without duplicates (ignoring
 * case, keeping the first).
 */
export function parseIngredients(text: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of text.split(/[\r\n,]+/)) {
    const item = part.trim();
    if (item === "") continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
}
