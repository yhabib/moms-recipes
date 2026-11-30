import type { ReactNode } from "react";
import type { RecipeSummary } from "../backend/api/backend";
import { RecipeCards } from "../components/RecipeCards";
import { RecipeCardSkeletons } from "../components/RecipeCardSkeletons";
import "./HomePage.css";

/**
 * Every recipe as a card with its photo, in `listRecipes` order. Always the full list:
 * the sidebar search does not filter it.
 */
export function HomePage({ recipes, failed }: { recipes: RecipeSummary[] | null; failed: boolean }) {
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
