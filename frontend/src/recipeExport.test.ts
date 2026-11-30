import { describe, expect, it } from "vitest";
import type { Recipe } from "./backend/api/backend";
import { recipeToJson, recipeToMarkdown, recipeToPlainText } from "./recipeExport";

function makeRecipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: "r1",
    title: "Pancakes",
    servings: 4n,
    tags: ["breakfast", "sweet"],
    markdown: [
      "# Pancakes",
      "",
      "**Servings:** 4",
      "",
      "## Ingredients",
      "",
      "* 200 g **flour**",
      "+ 2 *eggs*",
      "- `1 tsp` salt",
      "",
      "## Steps",
      "",
      "1. Mix the batter, see [this guide](https://example.com/guide).",
      "2. Fry in a pan. ![pan](https://example.com/pan.png)",
      "",
    ].join("\n"),
    author: undefined,
    ...overrides,
  } as Recipe;
}

const countOf = (text: string, part: string) => text.split(part).length - 1;

describe("recipeToMarkdown", () => {
  it("writes the title and servings once", () => {
    const out = recipeToMarkdown(makeRecipe());
    expect(countOf(out, "Pancakes")).toBe(1);
    expect(countOf(out, "Servings:")).toBe(1);
    expect(out.startsWith("# Pancakes\n\n**Servings:** 4\n**Tags:** breakfast, sweet\n\n## Ingredients")).toBe(true);
  });

  it("leaves out the Tags line without tags", () => {
    const out = recipeToMarkdown(makeRecipe({ tags: [] }));
    expect(out).not.toContain("Tags");
    expect(out.startsWith("# Pancakes\n\n**Servings:** 4\n\n## Ingredients")).toBe(true);
  });

  it("keeps ingredients and steps and ends with one newline", () => {
    const out = recipeToMarkdown(makeRecipe());
    expect(out).toContain("* 200 g **flour**");
    expect(out).toContain("1. Mix the batter");
    expect(out).toContain("2. Fry in a pan.");
    expect(out.endsWith("\n")).toBe(true);
    expect(out.endsWith("\n\n")).toBe(false);
  });

  it("handles Markdown without H1 and servings line", () => {
    const out = recipeToMarkdown(makeRecipe({ markdown: "Just stir.\n", tags: [] }));
    expect(out).toBe("# Pancakes\n\n**Servings:** 4\n\nJust stir.\n");
  });

  it("omits the body and its blank line when empty", () => {
    const out = recipeToMarkdown(makeRecipe({ markdown: "# Pancakes\n\n**Servings:** 4\n", tags: [] }));
    expect(out).toBe("# Pancakes\n\n**Servings:** 4\n");
  });
});

describe("recipeToJson", () => {
  it("round-trips the exported fields with a numeric servings", () => {
    const recipe = makeRecipe();
    const out = recipeToJson(recipe);
    const parsed = JSON.parse(out);
    expect(parsed).toEqual({
      id: "r1",
      title: "Pancakes",
      servings: 4,
      tags: ["breakfast", "sweet"],
      markdown: recipe.markdown,
    });
    expect(typeof parsed.servings).toBe("number");
    expect(parsed).not.toHaveProperty("author");
    expect(Object.keys(parsed)).toEqual(["id", "title", "servings", "tags", "markdown"]);
    expect(out.endsWith("}\n")).toBe(true);
    expect(out).toContain('\n  "id"');
  });

  it("does not throw for bigint servings", () => {
    expect(() => recipeToJson(makeRecipe({ servings: 12345678901234n }))).not.toThrow();
  });
});

describe("recipeToPlainText", () => {
  it("strips Markdown syntax", () => {
    const out = recipeToPlainText(makeRecipe());
    expect(out).not.toMatch(/#|\*\*|\]\(|!\[|`/);
    expect(out).toContain("flour");
    expect(out).toContain("see this guide.");
    expect(out).toContain("Fry in a pan. pan");
  });

  it("writes title, servings and tags lines", () => {
    const out = recipeToPlainText(makeRecipe());
    expect(out.startsWith("Pancakes\n\nServings: 4\nTags: breakfast, sweet\n\nIngredients\n")).toBe(true);
    expect(countOf(out, "Pancakes")).toBe(1);
  });

  it("leaves out the Tags line without tags", () => {
    expect(recipeToPlainText(makeRecipe({ tags: [] }))).not.toContain("Tags");
  });

  it("keeps list items and step numbers", () => {
    const out = recipeToPlainText(makeRecipe());
    expect(out).toContain("- 200 g flour");
    expect(out).toContain("- 2 eggs");
    expect(out).toContain("- 1 tsp salt");
    expect(out).toContain("1. Mix the batter");
    expect(out).toContain("2. Fry in a pan.");
    expect(out.endsWith("\n")).toBe(true);
    expect(out.endsWith("\n\n")).toBe(false);
  });

  it("handles Markdown without H1 and servings line", () => {
    const out = recipeToPlainText(makeRecipe({ markdown: "Just stir.", tags: [] }));
    expect(out).toBe("Pancakes\n\nServings: 4\n\nJust stir.\n");
  });
});
