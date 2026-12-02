import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react";
import { backend } from "./backend";
import type { RecipeSummary } from "./backend/api/backend";
import { AddRecipeForm } from "./components/AddRecipeForm";
import { AppNav } from "./components/AppNav";
import { EditRecipePage } from "./components/EditRecipePage";
import { NotFound } from "./components/RecipePageStates";
import { ShoppingListPage } from "./components/ShoppingList";
import { WhatCanICookPage } from "./components/WhatCanICookPage";
import { HomePage } from "./pages/HomePage";
import type { Filter } from "./components/TagFilter";
import { RecipePage } from "./pages/RecipePage";
import { pickRandomRecipeId } from "./randomRecipe";
import { recipeListStatus, type SearchReply } from "./recipeListStatus";
import { hrefFor, onRefreshRecipes, useRoute, type Route } from "./router";
import { distinctTags } from "./tagFilter";
import "./App.css";

/** How long to wait after the last keystroke before searching. */
const SEARCH_DEBOUNCE_MS = 250;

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

  // "Try again" on the list error: clear it so the skeleton shows, then reload.
  const retryList = () => {
    setError(null);
    void refreshRecipes();
  };

  useEffect(() => {
    refreshRecipes();
    return onRefreshRecipes(refreshRecipes);
  }, [refreshRecipes]);

  const [query, setQuery] = useState("");
  const [searchRetry, setSearchRetry] = useState(0);
  const [search, setSearch] = useState<SearchReply | null>(null);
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
  }, [searchText, recipes, searchRetry]);

  // "Try again" on the search error: forget the failed reply and run the same search again.
  const retrySearch = () => {
    setSearch(null);
    setSearchRetry((n) => n + 1);
  };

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

  const status = recipeListStatus(recipes, error, searchText, search, filter.kind === "tag" ? filter.tag : null);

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
        <Page
          route={route}
          recipes={recipes}
          home={{
            query,
            onQueryChange: changeQuery,
            status,
            onRetryList: retryList,
            onRetrySearch: retrySearch,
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

type HomeProps = Omit<ComponentProps<typeof HomePage>, "recipes">;

function Page({
  route,
  recipes,
  home,
}: {
  route: Route;
  recipes: RecipeSummary[] | null;
  home: HomeProps;
}) {
  switch (route.name) {
    case "home":
      return <HomePage recipes={recipes} {...home} />;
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
