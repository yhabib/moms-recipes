import type { RecipeSummary } from "./backend/api/backend";

/** The latest search reply, with the query it answers. */
export type SearchReply =
  | { query: string; status: "done"; results: RecipeSummary[] }
  | { query: string; status: "error"; error: string };

/** What the recipe list should show, and the recipes to list when there are some. */
export type RecipeListStatus =
  | { kind: "loading" }
  | { kind: "searching" }
  | { kind: "empty" }
  | { kind: "noMatches" }
  | { kind: "listError"; error: string }
  | { kind: "searchError"; error: string }
  | { kind: "list"; recipes: RecipeSummary[] };

/**
 * Decides which state the recipe list shows. `searchText` is the trimmed query;
 * only a reply for exactly that query counts. `tag` narrows the full list and the
 * search results alike.
 */
export function recipeListStatus(
  list: RecipeSummary[] | null,
  listError: string | null,
  searchText: string,
  search: SearchReply | null,
  tag: string | null
): RecipeListStatus {
  const narrow = (recipes: RecipeSummary[]) => (tag === null ? recipes : recipes.filter((r) => r.tags.includes(tag)));

  if (searchText !== "") {
    if (search === null || search.query !== searchText) return { kind: "searching" };
    if (search.status === "error") return { kind: "searchError", error: search.error };
    const recipes = narrow(search.results);
    return recipes.length === 0 ? { kind: "noMatches" } : { kind: "list", recipes };
  }

  if (list === null) return listError !== null ? { kind: "listError", error: listError } : { kind: "loading" };
  if (list.length === 0) return { kind: "empty" };
  const recipes = narrow(list);
  return recipes.length === 0 ? { kind: "noMatches" } : { kind: "list", recipes };
}
