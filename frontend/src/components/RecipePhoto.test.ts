import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import { photoAltText } from "./RecipePhoto";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({ backend: { getRecipePhoto: vi.fn() } }));

const dir = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(resolve(dir, "RecipePhoto.css"), "utf8");

describe("RecipePhoto.css", () => {
  it("dims photos with the --photo-filter token", () => {
    const rules = [...css.matchAll(/([^{}]+){([^{}]*)}/g)];
    const hit = rules.some(
      ([, selector, body]) =>
        selector.trim() === "img.recipe-photo" && /filter:\s*var\(--photo-filter\)/.test(body),
    );
    expect(hit).toBe(true);
  });

  it("has no hex color and no prefers-color-scheme", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(css).not.toContain("prefers-color-scheme");
  });

  it("does not transition filter", () => {
    const transitions = css.match(/transition(?:-property)?\s*:[^;]*;/g) ?? [];
    for (const t of transitions) expect(t).not.toMatch(/filter/);
  });
});

describe("photoAltText", () => {
  it("is empty for a decorative photo", () => {
    expect(photoAltText("Pancakes", true)).toBe("");
  });
  it("describes the photo otherwise", () => {
    expect(photoAltText("Pancakes", false)).toBe("Photo of Pancakes");
  });
});
