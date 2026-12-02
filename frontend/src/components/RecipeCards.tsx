import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import type { RecipeSummary } from "../backend/api/backend";
import { plateFor } from "../recipePlate";
import { useFlipList } from "../useFlipList";
import { hrefFor, markPlateSource } from "../router";
import { buttonClassName } from "./controls/Button";
import { RecipePhoto } from "./RecipePhoto";
import { EmptyState, LoadingState, Skeleton } from "./StatusStates";
import "./RecipeCards.css";

/** Set once the grid has been shown, so the entrance plays only on the first load. */
let entranceShown = false;

/** How many cards take part in the entrance, and the extra delay for each one. */
const ENTRANCE_CARDS = 9;

/** Fills 3×2, 2×3 or 1×6 depending on the grid columns. */
export const RECIPE_CARD_SKELETON_COUNT = 6;

/** Placeholder cards in the grid of the recipe cards, shown while the recipes load. */
export function RecipeCardsSkeleton({ label = "Loading recipes" }: { label?: string }) {
  return (
    <LoadingState label={label}>
      <ul className="recipe-cards" aria-hidden="true">
        {Array.from({ length: RECIPE_CARD_SKELETON_COUNT }, (_, i) => (
          <li key={i} className="recipe-cards__card recipe-cards__card--skeleton">
            <Skeleton shape="block" height="7rem" />
            <Skeleton width="70%" height="1.25rem" />
            <Skeleton width="90%" />
            <Skeleton width="55%" />
          </li>
        ))}
      </ul>
    </LoadingState>
  );
}

/**
 * A grid of recipe cards, in the given order. Each card is a coloured plate
 * with the first tag, the title, the description and one line of details.
 * The whole card is clickable, but there is still one link per card for
 * keyboard and screen reader users.
 */
export function RecipeCards({ recipes }: { recipes: RecipeSummary[] }) {
  // The first cards fade in on the first load only, never when the filter or the search changes.
  // Only the cards shown on the very first render take part, so cards that arrive later never fade in.
  const [entering] = useState<ReadonlyMap<string, number> | null>(() =>
    entranceShown ? null : new Map(recipes.slice(0, ENTRANCE_CARDS).map((r, i) => [r.id, i])),
  );
  useEffect(() => {
    entranceShown = true;
  }, []);

  const listRef = useRef<HTMLUListElement>(null);
  useFlipList(
    listRef,
    recipes.map((r) => r.id),
  );

  // The clicked card gets the view-transition name that the recipe page's plate also has.
  const onClick = (event: MouseEvent<HTMLUListElement>) => {
    if (!(event.target instanceof Element)) return;
    const card = event.target.closest<HTMLElement>(".recipe-cards__card");
    if (card) markPlateSource(card);
  };

  if (recipes.length === 0) {
    return (
      <EmptyState
        message="No recipes yet."
        detail="Add the first one to start the family cookbook."
        action={
          <a className={buttonClassName({ variant: "secondary" })} href={hrefFor({ name: "newRecipe" })}>
            Add a recipe
          </a>
        }
      />
    );
  }
  return (
    <ul
      ref={listRef}
      className={`recipe-cards${recipes.length >= 4 ? " recipe-cards--feature" : ""}`}
      onClick={onClick}
    >
      {recipes.map((r) => (
        <RecipeCardItem key={r.id} recipe={r} enterIndex={entering?.get(r.id) ?? null} />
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
    <li className="recipe-cards__item" data-flip-key={recipe.id}>
      <div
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
      </div>
    </li>
  );
}
