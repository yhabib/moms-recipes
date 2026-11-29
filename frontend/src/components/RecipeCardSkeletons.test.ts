import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RECIPE_CARD_SKELETON_COUNT, RecipeCardSkeletons } from "./RecipeCardSkeletons";

describe("RecipeCardSkeletons", () => {
  const html = renderToStaticMarkup(createElement(RecipeCardSkeletons));

  it("renders one skeleton card per placeholder", () => {
    const cards = html.match(/class="[^"]*\brecipe-cards__card--skeleton\b[^"]*"/g) ?? [];
    expect(cards).toHaveLength(RECIPE_CARD_SKELETON_COUNT);
  });

  it("announces the loading state", () => {
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Loading recipes…");
  });

  it("has no links", () => {
    expect(html).not.toContain("<a");
  });
});
