import { useFavourites } from "../favourites";
import { RecipeList } from "./RecipeList";
import { SidebarSection } from "./SidebarSection";
import { EmptyState, ErrorState, LoadingState, Skeleton } from "./StatusStates";
import "./FavouritesList.css";

/**
 * The sidebar's list of the signed-in user's favourite recipes, kept up to date
 * by the shared favourites store. Renders nothing when nobody is signed in.
 */
export function FavouritesList({ activeId }: { activeId: string | null }) {
  const { signedIn, favourites, error, reload } = useFavourites();
  if (!signedIn) return null;

  let body;
  if (favourites === null) {
    // A failed add or remove keeps the list and is shown by the heart button;
    // only a failed load leaves the list empty.
    body =
      error !== null ? (
        <ErrorState
          compact
          message="Could not load your favourites."
          detail={error}
          onRetry={reload}
        />
      ) : (
        <LoadingState
          label="Loading favourites"
          className="favourites__loading"
        >
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </LoadingState>
      );
  } else if (favourites.length === 0) {
    body = (
      <EmptyState
        compact
        illustration="favourites"
        message="No favourites yet. Tap ♡ on a recipe to keep it here."
      />
    );
  } else {
    body = (
      <RecipeList recipes={favourites} activeId={activeId} label="Favourites" />
    );
  }

  return <SidebarSection title="Favourites">{body}</SidebarSection>;
}
