import { useState, type ReactNode } from "react";
import type { RecipeSummary } from "../backend/api/backend";
import { Button } from "../components/controls/Button";
import { ShuffleIcon } from "../components/icons";
import { RecipeCards, RecipeCardsSkeleton } from "../components/RecipeCards";
import { RecipeSearch } from "../components/RecipeSearch";
import { TagFilter, type Filter } from "../components/TagFilter";
import { EmptyState, ErrorState } from "../components/StatusStates";
import { useFavourites } from "../favourites";
import type { RecipeListStatus } from "../recipeListStatus";
import "./HomePage.css";

type HomePageProps = {
  recipes: RecipeSummary[] | null;
  query: string;
  onQueryChange: (query: string) => void;
  status: RecipeListStatus;
  onRetryList: () => void;
  onRetrySearch: () => void;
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
  query,
  onQueryChange,
  status,
  onRetryList,
  onRetrySearch,
  filter,
  onFilterChange,
  tags,
  canSurprise,
  onSurprise,
}: HomePageProps) {
  const { signedIn, favourites } = useFavourites();
  const searchText = query.trim();

  // The last list that was on screen (search results or all recipes, before the favourites filter).
  // While a new search reply is pending it stays, so the cards can glide to their new places.
  const [lastSource, setLastSource] = useState<RecipeSummary[] | null>(null);
  const source: RecipeSummary[] | null = status.kind === "list" ? status.recipes : null;
  const nextLastSource = source ?? (status.kind === "searching" ? lastSource : null);
  if (nextLastSource !== lastSource) setLastSource(nextLastSource);

  // The tag already narrowed the list; the favourites filter is applied here.
  let shown: RecipeSummary[] | null = nextLastSource;
  if (shown !== null && filter.kind === "favourites") {
    const ids = new Set((favourites ?? []).map((r) => r.id));
    shown = shown.filter((r) => ids.has(r.id));
  }
  // Nothing was on screen before: show "Searching…" instead.
  if (source === null && shown !== null && shown.length === 0) shown = null;

  const title =
    searchText !== ""
      ? `Results for “${searchText}”`
      : filter.kind === "tag"
        ? capitalize(filter.tag)
        : filter.kind === "favourites"
          ? "Favourites"
          : "All recipes";

  let body: ReactNode;
  if (shown !== null && shown.length > 0) {
    body = <RecipeCards recipes={shown} />;
  } else if (shown !== null || status.kind === "noMatches") {
    body = <EmptyState message="No recipes match." detail="Try another word or clear the tag." />;
  } else {
    switch (status.kind) {
      case "empty":
        body = <RecipeCards recipes={[]} />;
        break;
      case "listError":
        body = <ErrorState message="Could not load the recipes." detail={status.error} onRetry={onRetryList} />;
        break;
      case "searchError":
        body = <ErrorState message="Could not search the recipes." detail={status.error} onRetry={onRetrySearch} />;
        break;
      default:
        body = <RecipeCardsSkeleton label={status.kind === "searching" ? "Searching" : "Loading recipes"} />;
    }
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
