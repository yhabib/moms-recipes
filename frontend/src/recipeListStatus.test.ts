import { describe, expect, it } from "vitest";
import type { RecipeSummary } from "./backend/api/backend";
import { recipeListStatus, type SearchReply } from "./recipeListStatus";

const recipe = (id: string, tags: string[]) => ({ id, tags }) as unknown as RecipeSummary;
const soup = recipe("1", ["soup"]);
const cake = recipe("2", ["dessert"]);

describe("recipeListStatus", () => {
  it("loads while there is no list and no error", () => {
    expect(recipeListStatus(null, null, "", null, null)).toEqual({ kind: "loading" });
  });

  it("reports a list error", () => {
    expect(recipeListStatus(null, "boom", "", null, null)).toEqual({ kind: "listError", error: "boom" });
  });

  it("is empty for an empty list, even with a tag", () => {
    expect(recipeListStatus([], null, "", null, null)).toEqual({ kind: "empty" });
    expect(recipeListStatus([], null, "", null, "soup")).toEqual({ kind: "empty" });
  });

  it("lists everything without a tag", () => {
    expect(recipeListStatus([soup, cake], null, "", null, null)).toEqual({ kind: "list", recipes: [soup, cake] });
  });

  it("narrows the list by tag, and has no matches when the tag has none", () => {
    expect(recipeListStatus([soup, cake], null, "", null, "soup")).toEqual({ kind: "list", recipes: [soup] });
    expect(recipeListStatus([soup], null, "", null, "dessert")).toEqual({ kind: "noMatches" });
  });

  it("searches while there is no reply", () => {
    expect(recipeListStatus([soup], null, "pie", null, null)).toEqual({ kind: "searching" });
  });

  it("ignores a reply for an older query", () => {
    const old: SearchReply = { query: "pi", status: "done", results: [soup] };
    expect(recipeListStatus([soup], null, "pie", old, null)).toEqual({ kind: "searching" });
    const oldError: SearchReply = { query: "pi", status: "error", error: "x" };
    expect(recipeListStatus([soup], null, "pie", oldError, null)).toEqual({ kind: "searching" });
  });

  it("lists the results of the current query", () => {
    const reply: SearchReply = { query: "pie", status: "done", results: [soup, cake] };
    expect(recipeListStatus(null, null, "pie", reply, null)).toEqual({ kind: "list", recipes: [soup, cake] });
  });

  it("narrows the search results by tag", () => {
    const reply: SearchReply = { query: "pie", status: "done", results: [soup, cake] };
    expect(recipeListStatus([soup, cake], null, "pie", reply, "dessert")).toEqual({ kind: "list", recipes: [cake] });
    expect(recipeListStatus([soup, cake], null, "pie", reply, "salad")).toEqual({ kind: "noMatches" });
  });

  it("has no matches for empty results", () => {
    const reply: SearchReply = { query: "pie", status: "done", results: [] };
    expect(recipeListStatus([soup], null, "pie", reply, null)).toEqual({ kind: "noMatches" });
  });

  it("reports a search error for the current query", () => {
    const reply: SearchReply = { query: "pie", status: "error", error: "down" };
    expect(recipeListStatus([soup], null, "pie", reply, null)).toEqual({ kind: "searchError", error: "down" });
  });
});
