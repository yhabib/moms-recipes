import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("../backend", () => ({ backend: {} }));

import { NotFound, RecipeLoadError, RecipePageSkeleton } from "./RecipePageStates";

describe("RecipePageSkeleton", () => {
  const html = renderToStaticMarkup(<RecipePageSkeleton />);
  it("is a status region with the label", () => {
    expect(html).toContain('role="status"');
    expect(html).toContain("Loading recipe");
  });
});

describe("RecipeLoadError", () => {
  const html = renderToStaticMarkup(<RecipeLoadError error="Error: boom" onRetry={() => {}} />);
  it("shows the message, detail and retry", () => {
    expect(html).toContain('role="alert"');
    expect(html).toContain("Could not load this recipe.");
    expect(html).toContain("Error: boom");
    expect(html).toContain("Try again");
  });
});

describe("NotFound", () => {
  const html = renderToStaticMarkup(<NotFound message="Recipe not found." />);
  it("shows the message and a link home", () => {
    expect(html).toContain("Recipe not found.");
    expect(html).toContain('href="#/"');
    expect(html).toContain("Back to all recipes");
  });
});
