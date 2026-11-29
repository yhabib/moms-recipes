import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RecipeFormSkeleton } from "./RecipeFormSkeleton";

describe("RecipeFormSkeleton", () => {
  const html = renderToStaticMarkup(<RecipeFormSkeleton label="Loading recipe" />);

  it("is a busy status region with the label", () => {
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Loading recipe");
  });

  it("renders placeholders for the heading, fields and button", () => {
    expect(html.match(/skeleton--line/g)?.length).toBe(1 + 9);
    expect(html.match(/recipe-form-skeleton__input--tall/g)?.length).toBe(2);
    expect(html).toContain("skeleton--pill");
    expect(html).toContain('aria-hidden="true"');
  });
});
