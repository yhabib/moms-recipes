import { useId, type ReactNode } from "react";
import "./RecipeColumns.css";

/**
 * Ingredients and steps side by side on wide screens (the ingredients stay in
 * view while the steps scroll), stacked on narrow ones. Pass rendered Markdown.
 */
export function RecipeColumns({
  ingredients,
  steps,
}: {
  ingredients: ReactNode;
  steps: ReactNode;
}) {
  const ingredientsHeadingId = useId();
  const stepsHeadingId = useId();
  return (
    <div className="recipe-columns">
      <section
        className="recipe-columns-ingredients"
        aria-labelledby={ingredientsHeadingId}
      >
        <h2 id={ingredientsHeadingId}>Ingredients</h2>
        {ingredients}
      </section>
      <section className="recipe-columns-steps" aria-labelledby={stepsHeadingId}>
        <h2 id={stepsHeadingId}>Steps</h2>
        {steps}
      </section>
    </div>
  );
}
