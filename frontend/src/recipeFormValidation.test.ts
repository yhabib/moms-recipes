import { describe, expect, it } from "vitest";
import { Difficulty } from "./backend/api/backend";
import {
  validateField,
  validateRecipeForm,
  type RecipeFormFields,
} from "./recipeFormValidation";

const valid: RecipeFormFields = {
  name: "Tomato soup",
  description: "",
  servings: "4",
  prepMinutes: "",
  cookMinutes: "",
  difficulty: "",
  tags: "",
  ingredients: "tomatoes",
  steps: "cook",
};

const with_ = (o: Partial<RecipeFormFields>): RecipeFormFields => ({ ...valid, ...o });

describe("validateField", () => {
  it("accepts a valid form", () => {
    for (const f of ["name", "servings", "prepMinutes", "cookMinutes", "difficulty", "tags", "photo", "ingredients", "steps"] as const) {
      expect(validateField(f, valid)).toBeUndefined();
    }
  });

  it("checks the name", () => {
    expect(validateField("name", with_({ name: "   " }))).toBe("Enter a name.");
  });

  it("checks servings", () => {
    const msg = "Servings must be a whole number of at least 1.";
    for (const servings of ["", "0", "1.5", "-2", "abc"]) {
      expect(validateField("servings", with_({ servings }))).toBe(msg);
    }
    expect(validateField("servings", with_({ servings: " 2 " }))).toBeUndefined();
  });

  it("checks prep and cook time", () => {
    for (const v of ["-1", "1.5", "1441", "x"]) {
      expect(validateField("prepMinutes", with_({ prepMinutes: v }))).toBe(
        "Prep time must be a whole number of minutes from 0 to 1440.",
      );
      expect(validateField("cookMinutes", with_({ cookMinutes: v }))).toBe(
        "Cook time must be a whole number of minutes from 0 to 1440.",
      );
    }
    expect(validateField("prepMinutes", with_({ prepMinutes: "1440" }))).toBeUndefined();
    expect(validateField("cookMinutes", with_({ cookMinutes: "0" }))).toBeUndefined();
  });

  it("checks tags", () => {
    const eleven = Array.from({ length: 11 }, (_, i) => `t${i}`).join(",");
    expect(validateField("tags", with_({ tags: eleven }))).toBe("Use at most 10 tags.");
    expect(validateField("tags", with_({ tags: "a".repeat(31) }))).toBe(
      "Each tag can be at most 30 characters.",
    );
    expect(validateField("tags", with_({ tags: "a".repeat(30) }))).toBeUndefined();
  });

  it("checks ingredients and steps", () => {
    expect(validateField("ingredients", with_({ ingredients: " \n " }))).toBe(
      "Add at least one ingredient.",
    );
    expect(validateField("steps", with_({ steps: "" }))).toBe("Add at least one step.");
  });

  it("never checks photo", () => {
    expect(validateField("photo", valid)).toBeUndefined();
  });
});

describe("validateRecipeForm", () => {
  it("builds the recipe, leaving blank optional fields undefined", () => {
    const { errors, recipe } = validateRecipeForm(with_({ name: " Soup ", description: " hi " }));
    expect(errors).toEqual({});
    expect(recipe).toEqual({
      name: "Soup",
      description: "hi",
      servings: 4n,
      ingredients: ["tomatoes"],
      steps: ["cook"],
      tags: [],
      prepMinutes: undefined,
      cookMinutes: undefined,
      difficulty: undefined,
    });
  });

  it("parses optional fields, lowercases and dedupes tags, drops blank lines", () => {
    const { recipe } = validateRecipeForm(
      with_({
        prepMinutes: "10",
        cookMinutes: "0",
        difficulty: "hard",
        tags: "Soup, soup, , Veg",
        ingredients: "a\n\n b \r\n",
        steps: "\none\ntwo",
      }),
    );
    expect(recipe).toMatchObject({
      prepMinutes: 10n,
      cookMinutes: 0n,
      difficulty: Difficulty.hard,
      tags: ["soup", "veg"],
      ingredients: ["a", "b"],
      steps: ["one", "two"],
    });
  });

  it("returns a null recipe whenever there are errors", () => {
    const bad = [
      with_({ name: "" }),
      with_({ servings: "0" }),
      with_({ prepMinutes: "2000" }),
      with_({ cookMinutes: "-1" }),
      with_({ tags: "a".repeat(40) }),
      with_({ ingredients: "" }),
      with_({ steps: "" }),
    ];
    for (const fields of bad) {
      const { errors, recipe } = validateRecipeForm(fields);
      expect(Object.keys(errors).length).toBeGreaterThan(0);
      expect(recipe).toBeNull();
    }
  });

  it("reports all errors at once", () => {
    const { errors } = validateRecipeForm(with_({ name: "", steps: "" }));
    expect(Object.keys(errors).sort()).toEqual(["name", "steps"]);
  });
});
