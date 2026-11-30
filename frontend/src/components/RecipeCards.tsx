import type { RecipeSummary } from "../backend/api/backend";
import { plateFor } from "../recipePlate";
import { hrefFor } from "../router";
import { RecipePhoto } from "./RecipePhoto";
import "./RecipeCards.css";

/**
 * A grid of recipe cards, in the given order. Each card is a coloured plate
 * with the first tag, the title, the description and one line of details.
 * The whole card is clickable, but there is still one link per card for
 * keyboard and screen reader users.
 */
export function RecipeCards({ recipes }: { recipes: RecipeSummary[] }) {
  if (recipes.length === 0) {
    return (
      <p className="muted">
        No recipes yet. <a href={hrefFor({ name: "newRecipe" })}>Add the first one</a>
      </p>
    );
  }
  return (
    <ul className={`recipe-cards${recipes.length >= 4 ? " recipe-cards--feature" : ""}`}>
      {recipes.map((r) => (
        <RecipeCardItem key={r.id} recipe={r} />
      ))}
    </ul>
  );
}

function RecipeCardItem({ recipe }: { recipe: RecipeSummary }) {
  const servings = Number(recipe.servings);
  const details = [servings > 0 ? `Serves ${servings}` : null, ...recipe.tags.slice(0, 2)].filter(Boolean).join(" · ");
  const classes = ["recipe-cards__card", `plate--${plateFor(recipe.id, recipe.tags)}`];
  if (recipe.hasPhoto) classes.push("recipe-cards__card--photo");
  return (
    <li className={classes.join(" ")}>
      {recipe.hasPhoto && <RecipePhoto variant="card" id={recipe.id} title={recipe.title} hasPhoto />}
      <div className="recipe-cards__top">
        <span className="overline recipe-cards__overline">{recipe.tags[0] ?? "Recipe"}</span>
      </div>
      <div className="recipe-cards__body">
        <a className="recipe-cards__link" href={hrefFor({ name: "recipe", id: recipe.id })}>
          <span className="recipe-cards__title">{recipe.title}</span>
        </a>
        {recipe.description !== "" && <p className="recipe-cards__description">{recipe.description}</p>}
        {details !== "" && <p className="recipe-cards__details">{details}</p>}
      </div>
    </li>
  );
}
