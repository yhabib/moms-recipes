import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecipeList } from "./RecipeList";

const recipes = [
  { id: "a", title: "Apple pie" },
  { id: "b", title: "Bread" },
];

describe("RecipeList", () => {
  it("marks only the active recipe", () => {
    const html = renderToStaticMarkup(<RecipeList recipes={recipes} activeId="b" label="Recipes" />);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html.match(/recipe-link active/g)).toHaveLength(1);
    expect(html).toMatch(/class="recipe-link active"[^>]*aria-current="page">Bread</);
    expect(html).toMatch(/class="recipe-link"[^>]*>Apple pie</);
  });

  it("keeps inactive links free of the active class and current marker", () => {
    const html = renderToStaticMarkup(<RecipeList recipes={recipes} activeId="a" label="Recipes" />);
    const bread = html.match(/<a[^>]*>Bread<\/a>/)?.[0] ?? "";
    expect(bread).not.toContain("active");
    expect(bread).not.toContain("aria-current");
  });

  it("marks nothing without an active recipe", () => {
    const html = renderToStaticMarkup(<RecipeList recipes={recipes} activeId={null} label="Recipes" />);
    expect(html).not.toContain("aria-current");
  });

  it("uses the given label", () => {
    const html = renderToStaticMarkup(<RecipeList recipes={[]} activeId={null} label="Search results" />);
    expect(html).toContain('<nav aria-label="Search results">');
  });
});
