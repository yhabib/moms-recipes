import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({ backend: {}, agent: {}, rootKey: undefined }));

import { RecipeHero } from "./RecipeHero";

const html = renderToStaticMarkup(
  <RecipeHero id="r1" title="Lemon Cake">
    <span className="badge">Added by you</span>
  </RecipeHero>,
);

describe("RecipeHero", () => {
  it("renders the root as a recipe-hero header", () => {
    expect(html.startsWith('<header class="recipe-hero">')).toBe(true);
  });

  it("has exactly one h1 holding the title", () => {
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('<h1 class="recipe-hero-title">Lemon Cake</h1>');
  });

  it("renders children after the title", () => {
    expect(html.indexOf("Added by you")).toBeGreaterThan(html.indexOf("</h1>"));
  });

  it("shows the placeholder before a photo is loaded", () => {
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Lemon Cake"');
  });
});
