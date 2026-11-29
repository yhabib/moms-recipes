import type { ReactNode } from "react";
import { useFavourites } from "../favourites";
import { RecipeList } from "./RecipeList";
import { SidebarSection } from "./SidebarSection";
import "./FavouritesList.css";

/**
 * The sidebar's list of the signed-in user's favourite recipes, kept up to date
 * by the shared favourites store. Renders nothing when nobody is signed in.
 */
export function FavouritesList({ activeId }: { activeId: string | null }) {
  const { signedIn, favourites, error } = useFavourites();
  if (!signedIn) return null;

  let status: ReactNode = null;
  if (favourites === null) {
    // A failed add or remove keeps the list and is shown by the heart button;
    // only a failed load leaves the list empty.
    status =
      error !== null ? (
        <p className="error">Could not load your favourites: {error}</p>
      ) : (
        <p className="muted">Loading…</p>
      );
  } else if (favourites.length === 0) {
    status = <p className="muted">No favourites yet. Tap ♡ on a recipe to add it.</p>;
  }

  return (
    <SidebarSection title="Favourites">
      {status && <div className="favourites">{status}</div>}
      {favourites !== null && favourites.length > 0 && (
        <RecipeList recipes={favourites} activeId={activeId} label="Favourites" />
      )}
    </SidebarSection>
  );
}
