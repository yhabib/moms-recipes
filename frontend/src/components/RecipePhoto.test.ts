import { describe, expect, it, vi } from "vitest";
import { photoAltText } from "./RecipePhoto";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({ backend: { getRecipePhoto: vi.fn() } }));

describe("photoAltText", () => {
  it("is empty for a decorative photo", () => {
    expect(photoAltText("Pancakes", true)).toBe("");
  });
  it("describes the photo otherwise", () => {
    expect(photoAltText("Pancakes", false)).toBe("Photo of Pancakes");
  });
});
