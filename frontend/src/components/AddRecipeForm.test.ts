import { describe, expect, it, vi } from "vitest";
import { firstInvalidField } from "./AddRecipeForm";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({
  backend: {},
  agent: {},
  rootKey: undefined,
}));

describe("firstInvalidField", () => {
  it("returns null when there are no errors", () => {
    expect(firstInvalidField({})).toBeNull();
  });

  it("ignores empty messages", () => {
    expect(firstInvalidField({ name: "" })).toBeNull();
  });

  it("returns the only invalid field", () => {
    expect(firstInvalidField({ steps: "Add a step." })).toBe("steps");
  });

  it("picks the first field in form order, not insertion order", () => {
    expect(
      firstInvalidField({ steps: "x", ingredients: "x", photo: "x", difficulty: "x" }),
    ).toBe("difficulty");
    expect(firstInvalidField({ cookMinutes: "x", prepMinutes: "x" })).toBe("prepMinutes");
    expect(firstInvalidField({ servings: "x", name: "x" })).toBe("name");
    expect(firstInvalidField({ tags: "x", servings: "x" })).toBe("tags");
  });
});
