import { hrefFor } from "../router";
import { EmptyState, ErrorState, LoadingState, Skeleton } from "./StatusStates";
import "./RecipePageStates.css";

/** Placeholder for the recipe page, laid out like the loaded recipe. */
export function RecipePageSkeleton() {
  return (
    <LoadingState label="Loading recipe" className="recipe-page-skeleton">
      <Skeleton width="70%" className="recipe-page-skeleton__title" />
      <div className="recipe-page-skeleton__row">
        <Skeleton shape="pill" width="2.5rem" height="2rem" />
        <Skeleton shape="pill" width="4.5rem" height="2rem" />
        <Skeleton shape="pill" width="4.5rem" height="2rem" />
        <Skeleton shape="pill" width="7rem" height="2rem" />
        <Skeleton shape="pill" width="6rem" height="2rem" />
      </div>
      <Skeleton width="40%" className="recipe-page-skeleton__facts" />
      <Skeleton shape="block" className="recipe-page-skeleton__hero" />
      <div className="recipe-page-skeleton__row">
        <Skeleton shape="pill" width="9rem" height="2.5rem" />
        <Skeleton shape="pill" width="7rem" height="2.5rem" />
        <Skeleton shape="pill" width="7rem" height="2.5rem" />
      </div>
      <div className="recipe-page-skeleton__card">
        {["80%", "65%", "75%", "55%", "70%"].map((width, i) => (
          <Skeleton key={i} width={width} />
        ))}
      </div>
      <div className="recipe-page-skeleton__steps">
        {["100%", "92%", "96%", "60%"].map((width, i) => (
          <Skeleton key={i} width={width} />
        ))}
      </div>
    </LoadingState>
  );
}

export function RecipeLoadError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return <ErrorState message="Could not load this recipe." detail={error} onRetry={onRetry} />;
}

export function NotFound({ message }: { message: string }) {
  return (
    <EmptyState
      illustration="notFound"
      message={message}
      action={<a href={hrefFor({ name: "home" })}>Back to all recipes</a>}
    />
  );
}
