import { useCallback, useEffect, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import Markdown from "react-markdown";
import { backend } from "./backend";
import type { Recipe, RecipeSummary } from "./backend/api/backend";
import { AddedByYou } from "./components/AddedByYou";
import { AddRecipeForm } from "./components/AddRecipeForm";
import { AddToShoppingListButton } from "./components/AddToShoppingListButton";
import { AppNav } from "./components/AppNav";
import { AuthButton } from "./components/AuthButton";
import { CookMode } from "./components/CookMode";
import { EditRecipePage } from "./components/EditRecipePage";
import { FavouriteButton } from "./components/FavouriteButton";
import { FavouritesList } from "./components/FavouritesList";
import { RecipeList } from "./components/RecipeList";
import { RecipeActions } from "./components/RecipeActions";
import { RecipeCards } from "./components/RecipeCards";
import { RecipeCardSkeletons } from "./components/RecipeCardSkeletons";
import { RecipeColumns } from "./components/RecipeColumns";
import { RecipeHero } from "./components/RecipeHero";
import { RecipeMeta } from "./components/RecipeMeta";
import { RecipeOwnerActions } from "./components/RecipeOwnerActions";
import { RecipeSearch } from "./components/RecipeSearch";
import { SidebarActions } from "./components/SidebarActions";
import { SidebarSection } from "./components/SidebarSection";
import { ShoppingListPage } from "./components/ShoppingList";
import { TagFilter } from "./components/TagFilter";
import { UnitSwitch } from "./components/UnitSwitch";
import { WhatCanICookPage } from "./components/WhatCanICookPage";
import { pickRandomRecipeId } from "./randomRecipe";
import { splitRecipeBody } from "./recipeBodyParts";
import { splitTitle } from "./recipeMarkdown";
import { hrefFor, onRefreshRecipes, useRoute, type Route } from "./router";
import ServingScaler from "./ServingScaler";
import { scaleRecipeMarkdown, withServings } from "./scaleIngredients";
import { convertRecipeMarkdown, type UnitSystem } from "./convertUnits";
import { loadUnitSystem, saveUnitSystem } from "./unitSystemPreference";
import { distinctTags, filterByTag } from "./tagFilter";
import { Button } from "./components/controls/Button";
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

/**
 * Every recipe as a card with its photo, in `listRecipes` order. Always the full list:
 * the sidebar search does not filter it.
 */
function HomePage({ recipes, failed }: { recipes: RecipeSummary[] | null; failed: boolean }) {
  let body: ReactNode;
  if (recipes === null) {
    // When loading failed, the error above the page already says so.
    body = failed ? null : <RecipeCardSkeletons />;
  } else {
    body = <RecipeCards recipes={recipes} />;
  }
  return (
    <section className="home" aria-labelledby="home-heading">
      <h2 id="home-heading" className="home-heading">
        All recipes
      </h2>
      {body}
    </section>
  );
}

type RecipeState =
  | { id: string; status: "loaded"; recipe: Recipe | null }
  | { id: string; status: "error"; error: string };

function RecipePage({ id }: { id: string }) {
  const [state, setState] = useState<RecipeState | null>(null);

  useEffect(() => {
    let cancelled = false;
    backend
      .getRecipe(id)
      .then((r) => {
        if (!cancelled) setState({ id, status: "loaded", recipe: r ?? null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ id, status: "error", error: String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // State left over from a previous id counts as still loading.
  if (state === null || state.id !== id) return <p className="muted">Loading…</p>;
  if (state.status === "error") {
    return <p className="error">Could not load the recipe: {state.error}</p>;
  }
  if (state.recipe === null) return <NotFound message="Recipe not found." />;
  return <RecipeView key={id} recipe={state.recipe} />;
}

/** Markdown images always get an alt attribute; an image without alt text is decorative. */
const markdownComponents = {
  img: (props: ComponentPropsWithoutRef<"img"> & { node?: unknown }) => {
    const { alt, src, title, width, height } = props;
    return <img alt={alt ?? ""} src={src} title={title} width={width} height={height} />;
  },
};

function RecipeView({ recipe }: { recipe: Recipe }) {
  const baseServings = Number(recipe.servings);
  const [servings, setServings] = useState(baseServings);
  const [cooking, setCooking] = useState(false);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const wasCookingRef = useRef(false);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => loadUnitSystem());
  const changeUnitSystem = (system: UnitSystem) => {
    setUnitSystem(system);
    saveUnitSystem(system);
  };
  const markdown =
    baseServings > 0
      ? withServings(
          convertRecipeMarkdown(scaleRecipeMarkdown(recipe.markdown, servings / baseServings), unitSystem),
          servings,
        )
      : convertRecipeMarkdown(recipe.markdown, unitSystem);
  // The hero shows the title, so the Markdown body leaves out its `# Title` line.
  const { body } = splitTitle(markdown);

  // When cook mode closes, give focus back to the button that opened it.
  // This runs after CookMode has unmounted, so it has the last word on focus.
  useEffect(() => {
    if (wasCookingRef.current && !cooking) startButtonRef.current?.focus();
    wasCookingRef.current = cooking;
  }, [cooking]);

  const parts = splitRecipeBody(body);

  return (
    <article className="recipe">
      <RecipeHero id={recipe.id} title={recipe.title}>
        <AddedByYou author={recipe.author ?? null} />
      </RecipeHero>
      <RecipeMeta
        prepMinutes={recipe.prepMinutes}
        cookMinutes={recipe.cookMinutes}
        difficulty={recipe.difficulty}
        tags={recipe.tags}
        servings={
          baseServings > 0 ? (
            <ServingScaler servings={servings} onChange={setServings} baseServings={baseServings} />
          ) : undefined
        }
      />
      <div className="recipe-actions">
        <FavouriteButton recipeId={recipe.id} />
        <UnitSwitch value={unitSystem} onChange={changeUnitSystem} />
        <AddToShoppingListButton recipe={recipe} servings={servings} />
        <Button variant="primary" ref={startButtonRef} onClick={() => setCooking(true)}>
          Start cooking
        </Button>
        <RecipeActions id={recipe.id} />
        <RecipeOwnerActions id={recipe.id} title={recipe.title} />
      </div>
      {parts ? (
        <>
          {parts.intro.trim() !== "" && (
            <div className="recipe-body">
              <Markdown components={markdownComponents}>{parts.intro}</Markdown>
            </div>
          )}
          <RecipeColumns
            ingredients={<Markdown components={markdownComponents}>{parts.ingredients}</Markdown>}
            steps={<Markdown components={markdownComponents}>{parts.steps}</Markdown>}
          />
          {parts.rest.trim() !== "" && (
            <div className="recipe-body">
              <Markdown components={markdownComponents}>{parts.rest}</Markdown>
            </div>
          )}
        </>
      ) : (
        <div className="recipe-body">
          <Markdown components={markdownComponents}>{body}</Markdown>
        </div>
      )}
      {cooking && <CookMode title={recipe.title} markdown={markdown} onExit={() => setCooking(false)} />}
    </article>
  );
}

function NotFound({ message }: { message: string }) {
  return (
    <div>
      <p>{message}</p>
      <p>
        <a href={hrefFor({ name: "home" })}>Back to all recipes</a>
      </p>
    </div>
  );
}

export default App;
