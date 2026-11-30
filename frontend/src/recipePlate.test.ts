import { describe, expect, it } from "vitest";
import { plateFor } from "./recipePlate";

describe("plateFor", () => {
  it.each([
    ["soup", "clay"],
    ["salad", "sage"],
    ["vegan", "sage"],
    ["vegetarian", "sage"],
    ["baking", "butter"],
    ["bread", "butter"],
    ["breakfast", "butter"],
    ["dessert", "beet"],
    ["fish", "steam"],
    ["quick", "steam"],
    ["beef", "oat"],
    ["chicken", "oat"],
    ["main", "oat"],
    ["pasta", "oat"],
    ["side dish", "oat"],
  ])("maps the tag %s to %s", (tag, plate) => {
    expect(plateFor("id", [tag])).toBe(plate);
  });

  it("lets the first matching tag win and skips unknown tags", () => {
    expect(plateFor("id", ["dessert", "soup"])).toBe("beet");
    expect(plateFor("id", ["soup", "dessert"])).toBe("clay");
    expect(plateFor("id", ["italian", "Salad"])).toBe("sage");
  });

  it("falls back to the FNV-1a hash of the id modulo 6", () => {
    // FNV-1a("") = 0x811c9dc5 = 2166136261; % 6 = 1 -> butter
    expect(plateFor("", [])).toBe("butter");
    // FNV-1a("a") = 0xe40c292c = 3826002220; % 6 = 4 -> steam
    expect(plateFor("a", ["unknown"])).toBe("steam");
    expect(plateFor("a", [])).toBe(plateFor("a", []));
  });
});
