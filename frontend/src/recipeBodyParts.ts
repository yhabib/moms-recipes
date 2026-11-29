/**
 * Splits a recipe's Markdown body (the `# Title` line already removed) into the
 * pieces the recipe page lays out separately: the text before the sections, the
 * Ingredients section, the Steps section and every other line.
 */
export interface RecipeBodyParts {
  intro: string;
  ingredients: string;
  steps: string;
  rest: string;
}

type SectionName = "ingredients" | "steps";

// Same heading rules as recipeSections.ts.
const HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?[ \t]*$/;
const SERVINGS = /^\s*\*\*Servings:\*\*.*$/i;

interface Range {
  /** Index of the heading line. */
  start: number;
  /** Index after the last line of the section. */
  end: number;
}

function sectionFor(level: number, text: string): SectionName | null {
  if (level < 2 || level > 3) return null;
  // Drop an optional closing sequence of #s ("## Steps ##").
  const title = text.replace(/[ \t]+#+$/, "").trim().toLowerCase();
  if (title === "ingredients") return "ingredients";
  if (title === "steps") return "steps";
  return null;
}

function levelOf(line: string): number {
  const heading = HEADING.exec(line);
  return heading ? heading[1].length : 0;
}

function trimBlank(lines: string[]): string {
  let from = 0;
  let to = lines.length;
  while (from < to && lines[from].trim() === "") from++;
  while (to > from && lines[to - 1].trim() === "") to--;
  return lines.slice(from, to).join("\n");
}

export function splitRecipeBody(body: string): RecipeBodyParts | null {
  const lines = body.split(/\r\n|\r|\n/);
  const found: Partial<Record<SectionName, Range>> = {};

  lines.forEach((line, i) => {
    const heading = HEADING.exec(line);
    if (!heading) return;
    const level = heading[1].length;
    const name = sectionFor(level, heading[2] ?? "");
    if (!name || found[name]) return;
    let end = i + 1;
    while (end < lines.length) {
      const next = levelOf(lines[end]);
      if (next > 0 && next <= level) break;
      end++;
    }
    found[name] = { start: i, end };
  });

  const { ingredients, steps } = found;
  if (!ingredients || !steps) return null;
  // One section nested inside the other cannot be shown side by side.
  if (ingredients.start < steps.end && steps.start < ingredients.end) return null;

  const firstStart = Math.min(ingredients.start, steps.start);
  const intro = lines.slice(0, firstStart).filter((line) => !SERVINGS.test(line));
  const rest = lines.filter((_, i) => {
    if (i < firstStart) return false;
    return ![ingredients, steps].some((r) => i >= r.start && i < r.end);
  });

  return {
    intro: trimBlank(intro),
    ingredients: trimBlank(lines.slice(ingredients.start + 1, ingredients.end)),
    steps: trimBlank(lines.slice(steps.start + 1, steps.end)),
    rest: trimBlank(rest),
  };
}
