import "./RecipeCards.css";
import "./RecipeCardSkeletons.css";

/** Fills 3×2, 2×3 or 1×6 depending on the grid columns. */
export const RECIPE_CARD_SKELETON_COUNT = 6;

/** Grey placeholder cards shown on the home page while the recipes load. */
export function RecipeCardSkeletons() {
  return (
    <div role="status" aria-busy="true">
      <span className="visually-hidden">Loading recipes…</span>
      <ul className="recipe-cards" aria-hidden="true">
        {Array.from({ length: RECIPE_CARD_SKELETON_COUNT }, (_, i) => (
          <li key={i} className="recipe-cards__card recipe-cards__card--skeleton">
            <div className="recipe-card-skeleton__photo" />
            <div className="recipe-card-skeleton__title" />
            <div className="recipe-card-skeleton__line" />
            <div className="recipe-card-skeleton__line" />
          </li>
        ))}
      </ul>
    </div>
  );
}
