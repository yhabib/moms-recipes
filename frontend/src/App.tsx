import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { backend } from "./backend";
import type { RecipeSummary } from "./backend/api/backend";
import { AddRecipeForm } from "./components/AddRecipeForm";
import { AppNav } from "./components/AppNav";
import { AuthButton } from "./components/AuthButton";
import { EditRecipePage } from "./components/EditRecipePage";
import { FavouritesList } from "./components/FavouritesList";
import { NotFound } from "./components/NotFound";
import { RecipeList } from "./components/RecipeList";
import { RecipeSearch } from "./components/RecipeSearch";
import { SidebarActions } from "./components/SidebarActions";
import { SidebarSection } from "./components/SidebarSection";
import { ShoppingListPage } from "./components/ShoppingList";
import { TagFilter } from "./components/TagFilter";
import { WhatCanICookPage } from "./components/WhatCanICookPage";
import { HomePage } from "./pages/HomePage";
import { RecipePage } from "./pages/RecipePage";
import { pickRandomRecipeId } from "./randomRecipe";
import { hrefFor, onRefreshRecipes, useRoute, type Route } from "./router";
import { distinctTags, filterByTag } from "./tagFilter";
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
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const refreshRecipes = useCallback(
    () =>
      backend
        .listRecipes()
        .then((list) => {
          setRecipes(list);
          setError(null);
          // Drop a selected tag that no recipe has any more.
          setSelectedTag((tag) =>
            tag !== null && !list.some((r) => r.tags.includes(tag)) ? null : tag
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

  // The recipe being edited stays highlighted in the sidebar too.
  const activeId = route.name === "recipe" || route.name === "editRecipe" ? route.id : null;
  const tags = recipes === null ? [] : distinctTags(recipes);

  // Picks from the full list, not the search results, and never the open recipe.
  const recipeIds = recipes?.map((r) => r.id) ?? [];
  const canSurprise = recipeIds.some((id) => id !== activeId);
  const openRandomRecipe = () => {
    const id = pickRandomRecipeId(recipeIds, activeId);
    if (id !== null) window.location.hash = hrefFor({ name: "recipe", id });
  };

  let shown: RecipeSummary[] | null;
  let status: ReactNode = null;
  if (searchText === "") {
    shown = recipes;
    if (recipes === null && !error) status = <p className="muted">Loading…</p>;
    if (recipes?.length === 0) status = <p className="muted">No recipes yet.</p>;
  } else if (search?.status === "done" && search.query === searchText) {
    // Only a reply for the current query counts; an older reply falls
    // through to "Searching…" below until the new one arrives.
    shown = search.results;
    if (search.results.length === 0) status = <p className="muted">No recipes match.</p>;
  } else if (search?.status === "error" && search.query === searchText) {
    shown = null;
    status = <p className="error">Could not search the recipes: {search.error}</p>;
  } else {
    shown = null;
    status = <p className="muted">Searching…</p>;
  }
  // The tag narrows both the full list and the search results.
  if (shown !== null && shown.length > 0 && selectedTag !== null) {
    shown = filterByTag(shown, selectedTag);
    if (shown.length === 0) status = <p className="muted">No recipes match.</p>;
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
      <AppNav route={route}>
        <AuthButton />
        <SidebarSection title="Actions">
          <SidebarActions route={route} canSurprise={canSurprise} onSurprise={openRandomRecipe} />
        </SidebarSection>
        <FavouritesList activeId={activeId} />
        {tags.length > 0 && (
          <SidebarSection title="Tags">
            <TagFilter tags={tags} selected={selectedTag} onChange={setSelectedTag} />
          </SidebarSection>
        )}
        <SidebarSection title="Recipes">
          <RecipeSearch value={query} onChange={changeQuery} />
          <div role="status">{status}</div>
          <RecipeList
            recipes={shown ?? []}
            activeId={activeId}
            label={searchText === "" ? "Recipes" : "Search results"}
          />
        </SidebarSection>
      </AppNav>
      <main id="main-content" tabIndex={-1} ref={mainRef} className={route.name === "home" ? "content content-wide" : route.name === "recipe" ? "content content-recipe" : "content"}>
        {error && <p className="error">Could not reach the backend: {error}</p>}
        <Page route={route} recipes={recipes} failed={error !== null} />
      </main>
    </div>
  );
}

function Page({
  route,
  recipes,
  failed,
}: {
  route: Route;
  recipes: RecipeSummary[] | null;
  failed: boolean;
}) {
  switch (route.name) {
    case "home":
      return <HomePage recipes={recipes} failed={failed} />;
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
