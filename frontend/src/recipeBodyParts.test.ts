import { describe, expect, it } from "vitest";
import { splitRecipeBody } from "./recipeBodyParts";

const SAMPLE = `A short description.

**Servings:** 4

## Ingredients

- 200 g plain flour
- 2 eggs

## Steps

1. Whisk.
2. Fry.

> Tip: serve with syrup.
`;

describe("splitRecipeBody", () => {
  it("splits the backend layout", () => {
    expect(splitRecipeBody(SAMPLE)).toEqual({
      intro: "A short description.",
      ingredients: "- 200 g plain flour\n- 2 eggs",
      steps: "1. Whisk.\n2. Fry.\n\n> Tip: serve with syrup.",
      rest: "",
    });
  });

  it("returns null without a Steps section", () => {
    expect(splitRecipeBody("Hi\n\n## Ingredients\n\n- egg\n")).toBeNull();
  });

  it("returns null without an Ingredients section", () => {
    expect(splitRecipeBody("Hi\n\n## Steps\n\n1. Fry.\n")).toBeNull();
  });

  it("handles Steps before Ingredients", () => {
    const parts = splitRecipeBody(
      "Intro\n\n## Steps\n\n1. Fry.\n\n## Ingredients\n\n- egg\n",
    );
    expect(parts).toEqual({
      intro: "Intro",
      ingredients: "- egg",
      steps: "1. Fry.",
      rest: "",
    });
  });

  it("keeps a ### subsection inside Ingredients", () => {
    const parts = splitRecipeBody(
      "## Ingredients\n\n- egg\n\n### For the sauce\n\n- milk\n\n## Steps\n\n1. Fry.\n",
    );
    expect(parts?.ingredients).toBe("- egg\n\n### For the sauce\n\n- milk");
    expect(parts?.steps).toBe("1. Fry.");
    expect(parts?.rest).toBe("");
  });

  it("puts a later section into rest", () => {
    const parts = splitRecipeBody(`${SAMPLE}\n## Notes\n\nKeeps for two days.\n`);
    expect(parts?.steps).toBe("1. Whisk.\n2. Fry.\n\n> Tip: serve with syrup.");
    expect(parts?.rest).toBe("## Notes\n\nKeeps for two days.");
  });

  it("puts text between the sections into rest", () => {
    const parts = splitRecipeBody(
      "## Ingredients\n\n- egg\n\n## Notes\n\nHello.\n\n## Steps\n\n1. Fry.\n",
    );
    expect(parts?.rest).toBe("## Notes\n\nHello.");
  });

  it("accepts level-3 section headings", () => {
    const parts = splitRecipeBody("### Ingredients\n\n- egg\n\n### Steps\n\n1. Fry.\n");
    expect(parts).toEqual({
      intro: "",
      ingredients: "- egg",
      steps: "1. Fry.",
      rest: "",
    });
  });

  it("accepts a closing # run", () => {
    const parts = splitRecipeBody("## Ingredients ##\n\n- egg\n\n## Steps ##\n\n1. Fry.\n");
    expect(parts?.ingredients).toBe("- egg");
    expect(parts?.steps).toBe("1. Fry.");
  });

  it("accepts CRLF input", () => {
    const parts = splitRecipeBody(SAMPLE.replace(/\n/g, "\r\n"));
    expect(parts?.intro).toBe("A short description.");
    expect(parts?.ingredients).toBe("- 200 g plain flour\n- 2 eggs");
    expect(parts?.steps).toBe("1. Whisk.\n2. Fry.\n\n> Tip: serve with syrup.");
  });

  it("leaves intro empty without a description", () => {
    const parts = splitRecipeBody("**Servings:** 2\n\n## Ingredients\n\n- egg\n\n## Steps\n\n1. Fry.\n");
    expect(parts?.intro).toBe("");
  });
});
