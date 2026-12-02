import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import type { RecipeSummary } from "../backend/api/backend";
import { plateFor } from "../recipePlate";
import { hrefFor, markPlateSource } from "../router";
import { RecipePhoto } from "./RecipePhoto";
import "./RecipeCards.css";

/** Set once the grid has been shown, so the entrance plays only on the first load. */
let entranceShown = false;

/** How many cards take part in the entrance, and the extra delay for each one. */
const ENTRANCE_CARDS = 9;

/**
 * A grid of recipe cards, in the given order. Each card is a coloured plate
 * with the first tag, the title, the description and one line of details.
 * The whole card is clickable, but there is still one link per card for
 * keyboard and screen reader users.
 */
export function RecipeCards({ recipes }: { recipes: RecipeSummary[] }) {
  // The first cards fade in on the first load only, never when the filter or the search changes.
  const [enter] = useState(() => !entranceShown);
  useEffect(() => {
    entranceShown = true;
  }, []);

  // The clicked card gets the view-transition name that the recipe page's plate also has.
  const onClick = (event: MouseEvent<HTMLUListElement>) => {
    if (!(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>(".recipe-cards__card");
    if (card) markPlateSource(card);
  };

  if (recipes.length === 0) {
    return (
      <p className="muted">
        No recipes yet. <a href={hrefFor({ name: "newRecipe" })}>Add the first one</a>
      </p>
    );
  }
  return (
    <ul className={`recipe-cards${recipes.length >= 4 ? " recipe-cards--feature" : ""}`} onClick={onClick}>
      {recipes.map((r, index) => (
        <RecipeCardItem key={r.id} recipe={r} enterIndex={enter && index < ENTRANCE_CARDS ? index : null} />
      ))}
    </ul>
  );
}

function RecipeCardItem({ recipe, enterIndex }: { recipe: RecipeSummary; enterIndex: number | null }) {
  const servings = Number(recipe.servings);
  const details = [servings > 0 ? `Serves ${servings}` : null, ...recipe.tags.slice(0, 2)].filter(Boolean).join(" · ");
  const classes = ["recipe-cards__card", `plate--${plateFor(recipe.id, recipe.tags)}`];
  if (recipe.hasPhoto) classes.push("recipe-cards__card--photo");
  if (enterIndex !== null) classes.push("recipe-cards__card--enter");
  return (
    <li
      className={classes.join(" ")}
      style={enterIndex !== null ? ({ "--enter-index": enterIndex } as CSSProperties) : undefined}
    >
      {recipe.hasPhoto && <RecipePhoto variant="card" decorative id={recipe.id} title={recipe.title} hasPhoto />}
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
