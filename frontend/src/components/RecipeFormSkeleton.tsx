import { LoadingState, Skeleton } from "./StatusStates";
import "./RecipeFormSkeleton.css";

/** Label widths and input kinds, in the order of the fields of the real form. */
const FIELDS: { label: string; input: "input" | "textarea" | "tall" }[] = [
  { label: "7rem", input: "input" },
  { label: "9rem", input: "textarea" },
  { label: "5rem", input: "input" },
  { label: "10rem", input: "input" },
  { label: "10rem", input: "input" },
  { label: "6rem", input: "input" },
  { label: "4rem", input: "input" },
  { label: "6rem", input: "tall" },
  { label: "4rem", input: "tall" },
];

/**
 * Placeholder for the add and edit recipe form while the session or the recipe
 * loads. Spaced like `.recipe-form`, so the page does not jump when it appears.
 */
export function RecipeFormSkeleton({ label }: { label: string }) {
  return (
    <LoadingState label={label} className="recipe-form-skeleton">
      <Skeleton width="40%" className="recipe-form-skeleton__heading" />
      {FIELDS.map((field, i) => (
        <div key={i} className="recipe-form-skeleton__field">
          <Skeleton width={field.label} className="recipe-form-skeleton__label" />
          <Skeleton
            shape="block"
            className={`recipe-form-skeleton__input recipe-form-skeleton__input--${field.input}`}
          />
        </div>
      ))}
      <Skeleton shape="pill" width="8rem" className="recipe-form-skeleton__button" />
    </LoadingState>
  );
}
