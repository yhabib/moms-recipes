import { useId, useRef } from "react";
import { hrefFor } from "../router";
import {
  clearShoppingList,
  toggleShoppingItem,
  useShoppingList,
  type ShoppingListRecipe,
} from "../shoppingList";
import { Button, buttonClassName } from "./controls/Button";
import { Checkbox } from "./controls/Checkbox";
import { EmptyState } from "./StatusStates";
import "./ShoppingList.css";

/** "for 1 serving", "for 4 servings", or "" when servings is 0. */
function servingsLabel(servings: number): string {
  if (servings === 0) return "";
  return `for ${servings} ${servings === 1 ? "serving" : "servings"}`;
}

function ShoppingListSection({ recipe }: { recipe: ShoppingListRecipe }) {
  const tickedCount = recipe.items.filter((item) => item.checked).length;
  const servings = servingsLabel(recipe.servings);
  const headingId = useId();

  return (
    <section className="shopping-list-recipe" aria-labelledby={headingId}>
      <div className="shopping-list-recipe-header">
        <h3 id={headingId} className="shopping-list-recipe-title overline">
          <a href={hrefFor({ name: "recipe", id: recipe.recipeId })}>{recipe.title}</a>
          {servings && <span className="shopping-list-servings"> {servings}</span>}
        </h3>
        <span className="shopping-list-count">
          {tickedCount} of {recipe.items.length} ticked off
        </span>
      </div>
      <ul className="shopping-list-items">
        {recipe.items.map((item, index) => (
          <li key={index}>
            <label
              className={
                item.checked
                  ? "shopping-list-item shopping-list-item-checked"
                  : "shopping-list-item"
              }
            >
              <Checkbox
                checked={item.checked}
                onChange={() => toggleShoppingItem(recipe.recipeId, index)}
              />
              <span className="shopping-list-text">{item.text}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The shopping list page: each recipe's items as check boxes, kept in localStorage. */
export function ShoppingListPage() {
  const list = useShoppingList();
  const headingRef = useRef<HTMLHeadingElement>(null);

  function clear() {
    if (window.confirm("Clear the shopping list?")) {
      clearShoppingList();
      // The Clear list button is disabled now; keep keyboard focus on the page.
      headingRef.current?.focus();
    }
  }

  return (
    <div className="shopping-list">
      <div className="shopping-list-header">
        <h2 ref={headingRef} tabIndex={-1} className="page-title">
          Shopping list
        </h2>
        <Button
          variant="ghost"
          size="small"
          disabled={list.length === 0}
          onClick={clear}
        >
          Clear list
        </Button>
      </div>
      <div role="status">
        {list.length === 0 && (
          <EmptyState
            message="Your shopping list is empty."
            detail="Add ingredients from any recipe page."
            action={
              <a href={hrefFor({ name: "home" })} className={buttonClassName({ variant: "secondary" })}>
                Browse recipes
              </a>
            }
          />
        )}
      </div>
      {list.map((recipe) => (
        <ShoppingListSection key={recipe.recipeId} recipe={recipe} />
      ))}
    </div>
  );
}
