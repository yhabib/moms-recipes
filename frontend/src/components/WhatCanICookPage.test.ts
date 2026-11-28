import { describe, expect, it, vi } from "vitest";
import type { IngredientMatch } from "../backend/api/backend";
import { errorMessage, hasEverything, haveLabel } from "./WhatCanICookPage";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({
  backend: { matchIngredients: vi.fn() },
  agent: {},
  rootKey: undefined,
}));

function match(matched: string[], missing: string[]): IngredientMatch {
  return { recipe: { id: "r1", title: "Pancakes" }, matched, missing } as unknown as IngredientMatch;
}

describe("haveLabel", () => {
  it("counts matched lines out of all lines", () => {
    expect(haveLabel(match(["a", "b", "c"], ["d", "e", "f", "g"]))).toBe("You have 3 of 7 ingredients");
  });

  it("uses the singular for one ingredient", () => {
    expect(haveLabel(match(["a"], []))).toBe("You have 1 of 1 ingredient");
  });
});

describe("hasEverything", () => {
  it("is true only when nothing is missing", () => {
    expect(hasEverything(match(["a"], []))).toBe(true);
    expect(hasEverything(match(["a"], ["b"]))).toBe(false);
  });
});

describe("errorMessage", () => {
  it("uses an Error's message", () => {
    expect(errorMessage(new Error("boom"))).toBe("Could not find recipes: boom");
  });

  it("stringifies other values", () => {
    expect(errorMessage("nope")).toBe("Could not find recipes: nope");
  });
});
