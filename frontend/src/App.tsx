import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { backend } from "./backend";
import type { RecipeSummary } from "./backend/api/backend";
import { AddRecipeForm } from "./components/AddRecipeForm";
import { AppNav } from "./components/AppNav";
import { EditRecipePage } from "./components/EditRecipePage";
import { NotFound } from "./components/NotFound";
import { ShoppingListPage } from "./components/ShoppingList";
import { WhatCanICookPage } from "./components/WhatCanICookPage";
import { HomePage, type HomeSearch } from "./pages/HomePage";
import type { Filter } from "./components/TagFilter";
import { RecipePage } from "./pages/RecipePage";
import { pickRandomRecipeId } from "./randomRecipe";
import { hrefFor, onRefreshRecipes, useRoute, type Route } from "./router";
import { distinctTags } from "./tagFilter";
import "./App.css";

/** How long to wait after the last keystroke before searching. */
const SEARCH_DEBOUNCE_MS = 250;

/** The latest search reply, with the query it answers. */
type SearchState =
  | { query: string; status: "done"; results: RecipeSummary[] }
  | { query: string; status: "error"; error: string };

function App() {
  const route = useRoute();
  const mainRef = useRef<HTMLElement>(null);
  const lastRouteKey = useRef(hrefFor(route));
  const routeKey = hrefFor(route);

  // After a route change, move focus to the page so keyboard and screen reader users
  // land on it instead of on a link that may have vanished. Not on the first render.
  useEffect(() => {
    if (lastRouteKey.current === routeKey) return;
    lastRouteKey.current = routeKey;
    mainRef.current?.focus();
  }, [routeKey]);
  const [recipes, setRecipes] = useState<RecipeSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>({ kind: "all" });

  const refreshRecipes = useCallback(
    () =>
      backend
        .listRecipes()
        .then((list) => {
          setRecipes(list);
          setError(null);
          // Drop a selected tag that no recipe has any more.
          setFilter((f) =>
            f.kind === "tag" && !list.some((r) => r.tags.includes(f.tag)) ? { kind: "all" } : f
          );
        })
        .catch((e: unknown) => setError(String(e))),
    []
  );

  useEffect(() => {
    refreshRecipes();
    return onRefreshRecipes(refreshRecipes);
  }, [refreshRecipes]);

  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState | null>(null);
  const searchText = query.trim();

  const changeQuery = (text: string) => {
    setQuery(text);
    // Start the next search from scratch instead of showing old results.
    if (text.trim() === "") setSearch(null);
  };

  useEffect(() => {
    if (searchText === "") return;
    let cancelled = false;
    const timer = setTimeout(() => {
      backend
        .searchRecipes(searchText)
        .then((results) => {
          if (!cancelled) setSearch({ query: searchText, status: "done", results });
        })
        .catch((e: unknown) => {
          if (!cancelled) setSearch({ query: searchText, status: "error", error: String(e) });
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // `recipes` is a dependency so that the results follow a reloaded list.
  }, [searchText, recipes]);

  // The recipe being edited counts as open too.
  const activeId = route.name === "recipe" || route.name === "editRecipe" ? route.id : null;
  const tags = recipes === null ? [] : distinctTags(recipes);

  // Picks from the full list, not the search results, and never the open recipe.
  const recipeIds = recipes?.map((r) => r.id) ?? [];
  const canSurprise = recipeIds.some((id) => id !== activeId);
  const openRandomRecipe = () => {
    const id = pickRandomRecipeId(recipeIds, activeId);
    if (id !== null) window.location.hash = hrefFor({ name: "recipe", id });
  };

  let homeSearch: HomeSearch = { status: "idle" };
  if (searchText !== "") {
    // Only a reply for the current query counts; an older reply stays "searching"
    // until the new one arrives.
    if (search?.query === searchText) {
      homeSearch =
        search.status === "done"
          ? { status: "done", results: search.results }
          : { status: "error", error: search.error };
    } else {
      homeSearch = { status: "searching" };
    }
  }

  return (
    <div className="layout">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          // The hash router would read "#main-content" as a page path, so focus <main> instead.
          event.preventDefault();
          mainRef.current?.focus();
        }}
      >
        Skip to main content
      </a>
      <AppNav route={route} />
      {/* The key remounts <main> on each page change, which restarts its fade-in animation. */}
      <main key={routeKey} id="main-content" tabIndex={-1} ref={mainRef} className="content">
        {error && <p className="error">Could not reach the backend: {error}</p>}
        <Page
          route={route}
          recipes={recipes}
          failed={error !== null}
          home={{
            query,
            onQueryChange: changeQuery,
            search: homeSearch,
            filter,
            onFilterChange: setFilter,
            tags,
            canSurprise,
            onSurprise: openRandomRecipe,
          }}
        />
      </main>
    </div>
  );
}

type HomeProps = Omit<ComponentProps<typeof HomePage>, "recipes" | "failed">;

function Page({
  route,
  recipes,
  failed,
  home,
}: {
  route: Route;
  recipes: RecipeSummary[] | null;
  failed: boolean;
  home: HomeProps;
}) {
  switch (route.name) {
    case "home":
      return <HomePage recipes={recipes} failed={failed} {...home} />;
    case "newRecipe":
      return <AddRecipeForm />;
    case "recipe":
      return <RecipePage id={route.id} />;
    case "editRecipe":
      return <EditRecipePage id={route.id} />;
    case "shoppingList":
      return <ShoppingListPage />;
    case "cook":
      return <WhatCanICookPage />;
    case "notFound":
      return <NotFound message="Page not found." />;
  }
}

export default App;
