import { useEffect, useRef, useState } from "react";
import { useAuth } from "../auth";
import { backend } from "../backend";
import type { NewRecipe, Recipe } from "../backend/api/backend";
import { recipeToFormValues, type RecipeFormValues } from "../recipeFormValues";
import { hrefFor, navigate, refreshRecipes } from "../router";
import { buttonClassName } from "./controls/Button";
import { RecipeForm } from "./AddRecipeForm";
import { RecipeFormSkeleton } from "./RecipeFormSkeleton";
import { EmptyState, ErrorState } from "./StatusStates";

/**
 * The reply for one recipe id and one signed-in user. `key` tells which, so a
 * reply for an older id or user is never shown.
 */
type EditState =
  | { key: string; status: "loaded"; recipe: Recipe | null; canEdit: boolean; photoUrl: string | null }
  | { key: string; status: "error"; error: string };

/**
 * The "Edit recipe" page. Loads the recipe and whether the caller may edit it,
 * and shows the prefilled form only to the recipe's author. Calls go through
 * the shared `backend` actor, whose agent `auth.ts` signs as the current user.
 */
export function EditRecipePage({ id }: { id: string }) {
  const { status, principal } = useAuth();
  const user = status === "signedIn" && principal !== null ? principal.toText() : "";
  // Re-check `canEditRecipe` whenever the id or the signed-in user changes.
  const key = `${status}|${user}|${id}`;
  const [state, setState] = useState<EditState | null>(null);
  // Bumped by "Try again" to run both calls again for the same key.
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Wait until the session is restored, so the check runs as the right user.
    if (status === "loading") return;
    let cancelled = false;
    let photoUrl: string | null = null;
    Promise.all([
      backend.getRecipe(id),
      backend.canEditRecipe(id),
      // A photo that cannot be read counts as no photo.
      backend.getRecipePhoto(id).catch(() => undefined),
    ])
      .then(([recipe, canEdit, photo]) => {
        if (cancelled) return;
        if (photo) {
          // Copy into a fresh ArrayBuffer-backed array so Blob accepts it.
          photoUrl = URL.createObjectURL(
            new Blob([new Uint8Array(photo.data)], { type: photo.contentType }),
          );
        }
        setState({ key, status: "loaded", recipe: recipe ?? null, canEdit, photoUrl });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ key, status: "error", error: String(e) });
      });
    return () => {
      cancelled = true;
      // The key check below hides the state of an older run, so the revoked URL is never shown.
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [id, key, status, attempt]);

  const recipeHref = hrefFor({ name: "recipe", id });

  // State left over from a previous id or user counts as still loading.
  if (state === null || state.key !== key) return <RecipeFormSkeleton label="Loading recipe" />;
  if (state.status === "error") {
    return (
      <ErrorState
        message="Could not load this recipe."
        detail={state.error}
        onRetry={() => {
          setState(null);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  if (state.recipe === null) {
    return (
      <EmptyState
        message="This recipe doesn't exist any more."
        action={
          <a href={hrefFor({ name: "home" })} className={buttonClassName({ variant: "secondary" })}>
            Back to all recipes
          </a>
        }
      />
    );
  }
  if (!state.canEdit) {
    return (
      <EditMessage recipeHref={recipeHref}>
        {status === "signedIn"
          ? "Only the person who added this recipe can edit it."
          : "Sign in as the person who added this recipe to edit it."}
      </EditMessage>
    );
  }

  const initial = recipeToFormValues(state.recipe);
  if (initial === null) {
    return <EditMessage recipeHref={recipeHref}>This recipe can't be edited here.</EditMessage>;
  }

  // Keyed by id and user, so switching either starts from fresh values.
  return (
    <EditRecipeForm
      key={key}
      id={id}
      initial={initial}
      photoUrl={state.photoUrl}
      recipeHref={recipeHref}
    />
  );
}

function EditMessage({ recipeHref, children }: { recipeHref: string; children: string }) {
  return (
    <div className="recipe-form">
      <h2 className="page-title">Edit recipe</h2>
      <p className="lede">{children}</p>
      <p>
        <a href={recipeHref}>Back to the recipe</a>
      </p>
    </div>
  );
}

/**
 * The prefilled form. It is unmounted when the id or the user changes; a save
 * still running then does not navigate.
 */
function EditRecipeForm({
  id,
  initial,
  photoUrl,
  recipeHref,
}: {
  id: string;
  initial: RecipeFormValues;
  photoUrl: string | null;
  recipeHref: string;
}) {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function save(input: NewRecipe): Promise<string | null> {
    if (!active.current) return "The page changed before the recipe was saved";
    const result = await backend.updateRecipe(id, input);
    if (result.__kind__ !== "ok") return result.err;
    refreshRecipes();
    if (active.current) navigate(recipeHref);
    return null;
  }

  return (
    <RecipeForm
      initial={initial}
      heading="Edit recipe"
      submitLabel="Save changes"
      withPhoto
      currentPhotoUrl={photoUrl}
      cancelHref={recipeHref}
      onSave={save}
    />
  );
}
