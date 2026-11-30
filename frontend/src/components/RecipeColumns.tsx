import { useId, type ReactNode } from "react";
import "./RecipeColumns.css";

/**
 * Ingredients and steps side by side on wide screens (the ingredients stay in
 * view while the steps scroll), stacked on narrow ones. Pass rendered Markdown.
 */
export function RecipeColumns({
  ingredients,
  steps,
  ingredientsTools,
  ingredientsFooter,
}: {
  ingredients: ReactNode;
  steps: ReactNode;
  /** Controls below the Ingredients heading, such as the serving scaler. */
  ingredientsTools?: ReactNode;
  /** Content below the ingredient list. */
  ingredientsFooter?: ReactNode;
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
        {ingredientsTools != null && <div className="recipe-columns-tools">{ingredientsTools}</div>}
        {ingredients}
        {ingredientsFooter != null && <div className="recipe-columns-footer">{ingredientsFooter}</div>}
      </section>
      <section className="recipe-columns-steps" aria-labelledby={stepsHeadingId}>
        <h2 id={stepsHeadingId}>Steps</h2>
        {steps}
      </section>
    </div>
  );
}
