import type { ReactNode } from "react";
import type { RecipeSummary } from "../backend/api/backend";
import { Button } from "../components/controls/Button";
import { ShuffleIcon } from "../components/icons";
import { RecipeCards } from "../components/RecipeCards";
import { RecipeCardSkeletons } from "../components/RecipeCardSkeletons";
import { RecipeSearch } from "../components/RecipeSearch";
import { TagFilter, type Filter } from "../components/TagFilter";
import { useFavourites } from "../favourites";
import "./HomePage.css";

/** The search state of the page: the text and what the backend answered for it. */
export type HomeSearch =
  | { status: "idle" }
  | { status: "searching" }
  | { status: "done"; results: RecipeSummary[] }
  | { status: "error"; error: string };

type HomePageProps = {
  recipes: RecipeSummary[] | null;
  failed: boolean;
  query: string;
  onQueryChange: (query: string) => void;
  search: HomeSearch;
  filter: Filter;
  onFilterChange: (filter: Filter) => void;
  tags: string[];
  canSurprise: boolean;
  onSurprise: () => void;
};

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * The home page: the recipe count, a title, a toolbar (search, filter chips, "Surprise me")
 * and the card grid of the search results, the favourites or the recipes of the tag.
 */
export function HomePage({
  recipes,
  failed,
  query,
  onQueryChange,
  search,
  filter,
  onFilterChange,
  tags,
  canSurprise,
  onSurprise,
}: HomePageProps) {
  const { signedIn, favourites } = useFavourites();
  const searchText = query.trim();

  // The source is the search results while searching, else the full list.
  let shown: RecipeSummary[] | null = searchText === "" ? recipes : search.status === "done" ? search.results : null;
  if (shown !== null && filter.kind === "favourites") {
    const ids = new Set((favourites ?? []).map((r) => r.id));
    shown = shown.filter((r) => ids.has(r.id));
  } else if (shown !== null && filter.kind === "tag") {
    const tag = filter.tag;
    shown = shown.filter((r) => r.tags.includes(tag));
  }

  const title =
    searchText !== ""
      ? `Results for “${searchText}”`
      : filter.kind === "tag"
        ? capitalize(filter.tag)
        : filter.kind === "favourites"
          ? "Favourites"
          : "All recipes";

  let body: ReactNode;
  if (searchText !== "" && search.status === "error") {
    body = <p className="error" role="status">Could not search the recipes: {search.error}</p>;
  } else if (shown === null) {
    // When loading failed, the error above the page already says so.
    body = failed ? null : searchText !== "" ? <p className="muted" role="status">Searching…</p> : <RecipeCardSkeletons />;
  } else if (shown.length === 0 && (recipes?.length ?? 0) > 0) {
    body = <p className="lede" role="status">No recipes match.</p>;
  } else {
    body = <RecipeCards recipes={shown} />;
  }

  return (
    <section className="home" aria-labelledby="home-heading">
      <p className="overline home-count">
        {shown?.length ?? recipes?.length ?? 0} {(shown?.length ?? recipes?.length ?? 0) === 1 ? "recipe" : "recipes"}
      </p>
      <h1 id="home-heading" className="home-heading">
        {title}
      </h1>
      <div className="home-toolbar">
        <RecipeSearch value={query} onChange={onQueryChange} />
        <TagFilter tags={tags} selected={filter} showFavourites={signedIn} onChange={onFilterChange} />
        <Button
          variant="ghost"
          size="small"
          className="home-surprise"
          onClick={onSurprise}
          disabled={!canSurprise}
          aria-label="Open a random recipe"
          title="Open a random recipe"
        >
          <ShuffleIcon size={16} />
          Surprise me
        </Button>
      </div>
      {body}
    </section>
  );
}
