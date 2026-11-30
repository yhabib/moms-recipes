import type { Recipe } from "./backend/api/backend";
import { splitTitle } from "./recipeMarkdown";

const SERVINGS_LINE = /^\*\*Servings:\*\* \d+$/;

/**
 * The recipe's Markdown without the leading `# Title` line and without the
 * `**Servings:**` line, so neither shows twice in an export. Blank lines at
 * the start and end are trimmed.
 */
function exportBody(markdown: string): string {
  const lines = splitTitle(markdown)
    .body.split(/\r?\n/)
    .filter((line) => !SERVINGS_LINE.test(line.trim()));
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start].trim() === "") start++;
  while (end > start && lines[end - 1].trim() === "") end--;
  return lines.slice(start, end).join("\n");
}

/** Title block, servings, tags and body, joined the same way in both text formats. */
function assemble(
  title: string,
  servingsLabel: string,
  tagsLabel: string,
  recipe: Recipe,
  body: string,
): string {
  const facts = [`${servingsLabel} ${Number(recipe.servings)}`];
  if (recipe.tags.length > 0) facts.push(`${tagsLabel} ${recipe.tags.join(", ")}`);
  const parts = [title, facts.join("\n")];
  if (body !== "") parts.push(body);
  return `${parts.join("\n\n")}\n`;
}

/**
 * The recipe as a Markdown document: title, servings, tags and the body.
 * The title and servings are written once, even if the stored Markdown
 * repeats them.
 */
export function recipeToMarkdown(recipe: Recipe): string {
  return assemble(
    `# ${recipe.title}`,
    "**Servings:**",
    "**Tags:**",
    recipe,
    exportBody(recipe.markdown),
  );
}

/**
 * The recipe as pretty-printed JSON with the keys id, title, servings, tags
 * and markdown. Servings is a plain number, since JSON has no bigint.
 */
export function recipeToJson(recipe: Recipe): string {
  const data = {
    id: recipe.id,
    title: recipe.title,
    servings: Number(recipe.servings),
    tags: [...recipe.tags],
    markdown: recipe.markdown,
  };
  return `${JSON.stringify(data, null, 2)}\n`;
}

/** One line of Markdown with its syntax removed. */
function stripLine(line: string): string {
  return line
    .replace(/^ {0,3}#{1,6}(?:[ \t]+|$)/, "")
    .replace(/^(\s*)[*+][ \t]+/, "$1- ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/(^|[^\w])_([^_]+)_(?!\w)/g, "$1$2");
}

/**
 * The recipe as plain text: title, servings, tags and the body with its
 * Markdown syntax (headings, emphasis, code, links, bullets) removed.
 */
export function recipeToPlainText(recipe: Recipe): string {
  const body = exportBody(recipe.markdown).split("\n").map(stripLine).join("\n");
  return assemble(recipe.title, "Servings:", "Tags:", recipe, body);
}
