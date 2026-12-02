import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { RecipeSummary } from "../backend/api/backend";
import { RECIPE_CARD_SKELETON_COUNT, RecipeCards, RecipeCardsSkeleton } from "./RecipeCards";

vi.mock("../backend", () => ({ backend: {} }));

describe("RecipeCardsSkeleton", () => {
  const html = renderToStaticMarkup(<RecipeCardsSkeleton />);

  it("announces the loading state", () => {
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading recipes");
  });

  it("renders the placeholder cards without links", () => {
    const cards = html.match(/recipe-cards__card--skeleton/g) ?? [];
    expect(cards).toHaveLength(RECIPE_CARD_SKELETON_COUNT);
    expect(html).not.toContain("<a");
  });

  it("takes another label", () => {
    expect(renderToStaticMarkup(<RecipeCardsSkeleton label="Searching" />)).toContain("Searching");
  });
});

describe("RecipeCards", () => {
  it("shows the empty state with a link to add a recipe", () => {
    const html = renderToStaticMarkup(<RecipeCards recipes={[]} />);
    expect(html).toContain("No recipes yet.");
    expect(html).toContain("Add the first one to start the family cookbook.");
    expect(html).toContain('href="#/recipes/new"');
    expect(html).toContain("Add a recipe");
  });

  it("lists the recipes", () => {
    const recipe = { id: "7", title: "Lentil soup", description: "", servings: 4n, tags: ["soup"], hasPhoto: false };
    const html = renderToStaticMarkup(<RecipeCards recipes={[recipe as unknown as RecipeSummary]} />);
    expect(html).toContain("Lentil soup");
    expect(html).not.toContain("No recipes yet.");
  });
});
