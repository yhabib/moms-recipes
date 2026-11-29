import { hrefFor, type Route } from "../router";
import "./SidebarActions.css";

type SidebarActionsProps = {
  /** The current route; its link is marked as current. */
  route: Route;
  /** Whether there is another recipe to open. */
  canSurprise: boolean;
  /** Called when "Surprise me" is pressed. */
  onSurprise: () => void;
};

/** The sidebar's action links and the "Surprise me" button. */
export function SidebarActions({ route, canSurprise, onSurprise }: SidebarActionsProps) {
  return (
    <>
      <a
        className={route.name === "newRecipe" ? "add-recipe-link active" : "add-recipe-link"}
        href={hrefFor({ name: "newRecipe" })}
        aria-current={route.name === "newRecipe" ? "page" : undefined}
      >
        + Add a recipe
      </a>
      <button
        type="button"
        className="surprise-button"
        onClick={onSurprise}
        disabled={!canSurprise}
        aria-label="Open a random recipe"
        title="Open a random recipe"
      >
        Surprise me
      </button>
      <a
        className={route.name === "shoppingList" ? "shopping-list-link active" : "shopping-list-link"}
        href={hrefFor({ name: "shoppingList" })}
        aria-current={route.name === "shoppingList" ? "page" : undefined}
      >
        Shopping list
      </a>
      <a
        className={route.name === "cook" ? "cook-link active" : "cook-link"}
        href={hrefFor({ name: "cook" })}
        aria-current={route.name === "cook" ? "page" : undefined}
      >
        What can I cook?
      </a>
    </>
  );
}
