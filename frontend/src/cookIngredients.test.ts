// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseIngredients } from "./cookIngredients";

describe("parseIngredients", () => {
  it("splits on commas and newlines, trims, drops blanks and duplicates", () => {
    expect(parseIngredients("eggs, Flour\n\n milk ,eggs")).toEqual(["eggs", "Flour", "milk"]);
  });

  it("handles Windows line endings", () => {
    expect(parseIngredients("eggs\r\nflour\r\n\r\nmilk")).toEqual(["eggs", "flour", "milk"]);
  });

  it("drops duplicates ignoring case and keeps the first", () => {
    expect(parseIngredients("Egg\negg\nEGG")).toEqual(["Egg"]);
  });

  it("keeps multi-word ingredients", () => {
    expect(parseIngredients("olive oil, red onion")).toEqual(["olive oil", "red onion"]);
  });

  it("returns an empty list for only commas and spaces", () => {
    expect(parseIngredients(" , ,, \n ,")).toEqual([]);
    expect(parseIngredients("")).toEqual([]);
  });
});
