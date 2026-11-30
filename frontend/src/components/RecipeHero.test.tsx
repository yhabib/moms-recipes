import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({ backend: {}, agent: {}, rootKey: undefined }));

import { RecipeHero } from "./RecipeHero";

const html = renderToStaticMarkup(
  <RecipeHero id="r1" title="Lemon Cake" tags={["dessert", "baking"]}>
    <span className="badge">Added by you</span>
  </RecipeHero>,
);

describe("RecipeHero", () => {
  it("renders the root as a recipe-hero header", () => {
    expect(html.startsWith('<header class="recipe-hero">')).toBe(true);
    expect(html).toContain("recipe-hero-plate plate--beet");
  });

  it("has exactly one h1 holding the title", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('<h1 class="recipe-hero-title">Lemon Cake</h1>');
  });

  it("shows the first tag as an overline before the title", () => {
    expect(html).toContain('<span class="overline recipe-hero-overline">dessert</span>');
    expect(html.indexOf("dessert")).toBeLessThan(html.indexOf("<h1"));
    expect(html).not.toContain(">baking<");
  });

  it("renders children after the title", () => {
    expect(html.indexOf("Added by you")).toBeGreaterThan(html.indexOf("</h1>"));
  });

  it("renders no photo element before a photo is loaded", () => {
    expect(html).not.toContain("<img");
    expect(html).not.toContain('role="img"');
  });
});
