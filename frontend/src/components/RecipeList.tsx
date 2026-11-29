import { hrefFor } from "../router";
import "./RecipeList.css";

type RecipeListProps = {
  recipes: { id: string; title: string }[];
  /** The id of the open recipe, marked as current. */
  activeId: string | null;
  /** The accessible name of the navigation. */
  label: string;
};

/** A navigation list of links to recipes. */
export function RecipeList({ recipes, activeId, label }: RecipeListProps) {
  return (
    <nav aria-label={label}>
      <ul className="recipe-list">
        {recipes.map((r) => (
          <li key={r.id}>
            <a
              className={r.id === activeId ? "recipe-link active" : "recipe-link"}
              href={hrefFor({ name: "recipe", id: r.id })}
              aria-current={r.id === activeId ? "page" : undefined}
            >
              {r.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
