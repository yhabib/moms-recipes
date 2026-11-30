import { useEffect, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useAuth } from "../auth";
import { backend } from "../backend";
import type { NewRecipe, Photo } from "../backend/api/backend";
import type { RecipeFormValues } from "../recipeFormValues";
import {
  MAX_MINUTES,
  validateField,
  validateRecipeForm,
  type FieldErrors,
  type RecipeFormFields,
  type RecipeField,
} from "../recipeFormValidation";
import { resizePhoto } from "../resizePhoto";
import { hrefFor, navigate, refreshRecipes } from "../router";
import { Button, buttonClassName } from "./controls/Button";
import { TextArea } from "./controls/TextArea";
import { TextInput, inputClassName } from "./controls/TextInput";
import { PhotoDropZone } from "./PhotoDropZone";
import { RecipeFormSkeleton } from "./RecipeFormSkeleton";
import "./AddRecipeForm.css";

export type { RecipeFormValues };

const EMPTY_VALUES: RecipeFormValues = {
  name: "",
  description: "",
  servings: 4,
  tags: [],
  ingredients: [],
  steps: [],
};

/** A resized photo ready to send, with an object URL for its preview. */
interface ChosenPhoto {
  photo: Photo;
  previewUrl: string;
}

/** Ids of the form controls, in the order the fields appear on the form. */
const FIELD_IDS: Record<RecipeField, string> = {
  name: "recipe-name",
  tags: "recipe-tags",
  servings: "recipe-servings",
  prepMinutes: "recipe-prep-minutes",
  cookMinutes: "recipe-cook-minutes",
  difficulty: "recipe-difficulty",
  photo: "recipe-photo",
  ingredients: "recipe-ingredients",
  steps: "recipe-steps",
};

/** The first field with an error, in the order the fields appear on the form. */
// eslint-disable-next-line react-refresh/only-export-components
export function firstInvalidField(errors: FieldErrors): RecipeField | null {
  for (const field of Object.keys(FIELD_IDS) as RecipeField[]) {
    if (errors[field]) return field;
  }
  return null;
}

export interface RecipeFormProps {
  /** Values to prefill; textareas show one item per line, tags are joined with ", ". */
  initial?: RecipeFormValues;
  heading: string;
  submitLabel: string;
  /** Shows the optional "Photo" field and sends the chosen photo. */
  withPhoto?: boolean;
  /**
   * The recipe's saved photo, shown in the Photo section and kept when no new
   * photo is chosen. The caller owns the URL and revokes it.
   */
  currentPhotoUrl?: string | null;
  /** Where "Cancel" goes. Defaults to the home page. */
  cancelHref?: string;
  /**
   * Saves the validated recipe. Resolves to an error message to show, or null
   * on success (the caller then navigates away).
   */
  onSave: (input: NewRecipe) => Promise<string | null>;
}

/** A recipe form that validates its fields and hands the recipe to `onSave`. */
export function RecipeForm({
  initial = EMPTY_VALUES,
  heading,
  submitLabel,
  withPhoto = false,
  currentPhotoUrl = null,
  cancelHref = hrefFor({ name: "home" }),
  onSave,
}: RecipeFormProps) {
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [servings, setServings] = useState(String(initial.servings));
  const [prepMinutes, setPrepMinutes] = useState(
    initial.prepMinutes === undefined ? "" : String(initial.prepMinutes),
  );
  const [cookMinutes, setCookMinutes] = useState(
    initial.cookMinutes === undefined ? "" : String(initial.cookMinutes),
  );
  const [difficulty, setDifficulty] = useState<string>(initial.difficulty ?? "");
  const [tags, setTags] = useState(initial.tags.join(", "));
  const [ingredients, setIngredients] = useState(initial.ingredients.join("\n"));
  const [steps, setSteps] = useState(initial.steps.join("\n"));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [chosenPhoto, setChosenPhoto] = useState<ChosenPhoto | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  // Counts photo choices and removals, so a resize that finishes after the
  // user picked another file or removed the photo is ignored.
  const photoRequest = useRef(0);

  // Revoke a preview URL once its photo is replaced, removed or unmounted.
  useEffect(() => {
    if (!chosenPhoto) return;
    return () => URL.revokeObjectURL(chosenPhoto.previewUrl);
  }, [chosenPhoto]);

  // Ignore a resize still running when the form goes away.
  useEffect(() => {
    const requests = photoRequest;
    return () => {
      requests.current += 1;
    };
  }, []);

  const fields: RecipeFormFields = {
    name,
    description,
    servings,
    prepMinutes,
    cookMinutes,
    difficulty,
    tags,
    ingredients,
    steps,
  };
  // A new photo (chosen or being prepared) hides the current one.
  const showNew = chosenPhoto !== null || preparingPhoto;
  const formRef = useRef<HTMLFormElement>(null);
  const submitTried = useRef(false);
  // Fields the user has typed in; blur only validates those (or all after a submit).
  const typedIn = useRef(new Set<RecipeField>());

  /** Called when the user types in a field: remembers it and clears its error. */
  function edited(field: RecipeField) {
    typedIn.current.add(field);
    clearError(field);
  }

  /** Called when the user leaves a field: shows its message if it is invalid. */
  function blurred(field: RecipeField) {
    if (!submitTried.current && !typedIn.current.has(field)) return;
    const message = validateField(field, fields);
    setErrors((current) => ({ ...current, [field]: message }));
  }

  const clearError = (field: RecipeField) =>
    setErrors((current) => ({ ...current, [field]: undefined }));

  async function handlePhotoFile(file: File) {
    const request = ++photoRequest.current;
    setChosenPhoto(null);
    clearError("photo");
    setPreparingPhoto(true);
    try {
      const photo = await resizePhoto(file);
      if (request !== photoRequest.current) return;
      const previewUrl = URL.createObjectURL(
        new Blob([photo.data as Uint8Array<ArrayBuffer>], { type: photo.contentType }),
      );
      setChosenPhoto({ photo, previewUrl });
    } catch (e: unknown) {
      if (request !== photoRequest.current) return;
      const message = e instanceof Error ? e.message : String(e);
      setErrors((current) => ({ ...current, photo: message }));
    } finally {
      if (request === photoRequest.current) setPreparingPhoto(false);
    }
  }

  function removePhoto() {
    photoRequest.current += 1;
    setChosenPhoto(null);
    setPreparingPhoto(false);
    clearError("photo");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || preparingPhoto) return;

    const { errors: found, recipe } = validateRecipeForm(fields);
    submitTried.current = true;
    // Render the errors now so aria-invalid is in the DOM before focusing.
    flushSync(() => {
      setErrors(found);
      setSubmitError(null);
    });
    if (!recipe) {
      const first = firstInvalidField(found);
      if (first) document.getElementById(FIELD_IDS[first])?.focus();
      return;
    }

    setSaving(true);
    let error: string | null;
    try {
      error = await onSave({ ...recipe, photo: chosenPhoto?.photo });
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : String(e);
    }
    if (error === null) return;
    setSubmitError(error);
    setSaving(false);
  }

  return (
    <form ref={formRef} className="recipe-form" onSubmit={handleSubmit} noValidate>
      <h2 className="page-title">{heading}</h2>

      <fieldset className="form-section">
        <legend className="overline">About the recipe</legend>
        <div className="field">
          <label htmlFor="recipe-name">Name</label>
          <TextInput
            id="recipe-name"
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              edited("name");
            }}
            onBlur={() => blurred("name")}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "recipe-name-error" : undefined}
          />
          {errors.name && (
            <p id="recipe-name-error" className="field-error">
              {errors.name}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="recipe-description">Short description</label>
          <TextArea
            id="recipe-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="recipe-tags">Tags</label>
          <p className="field-hint" id="recipe-tags-hint">
            Optional. Separate tags with commas, e.g. soup, vegetarian.
          </p>
          <TextInput
            id="recipe-tags"
            type="text"
            autoComplete="off"
            value={tags}
            onChange={(e) => {
              setTags(e.target.value);
              edited("tags");
            }}
            onBlur={() => blurred("tags")}
            aria-invalid={errors.tags ? true : undefined}
            aria-describedby={
              errors.tags ? "recipe-tags-hint recipe-tags-error" : "recipe-tags-hint"
            }
          />
          {errors.tags && (
            <p id="recipe-tags-error" className="field-error">
              {errors.tags}
            </p>
          )}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="overline">Servings and time</legend>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="recipe-servings">Servings</label>
            <TextInput
              id="recipe-servings"
              className="servings-input"
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              required
              value={servings}
              onChange={(e) => {
                setServings(e.target.value);
                edited("servings");
              }}
              onBlur={() => blurred("servings")}
              aria-invalid={errors.servings ? true : undefined}
              aria-describedby={errors.servings ? "recipe-servings-error" : undefined}
            />
            {errors.servings && (
              <p id="recipe-servings-error" className="field-error">
                {errors.servings}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="recipe-prep-minutes">Prep time (minutes)</label>
            <p className="field-hint" id="recipe-prep-minutes-hint">
              Optional.
            </p>
            <TextInput
              id="recipe-prep-minutes"
              className="servings-input"
              type="number"
              min={0}
              max={MAX_MINUTES}
              step={1}
              inputMode="numeric"
              value={prepMinutes}
              onChange={(e) => {
                setPrepMinutes(e.target.value);
                edited("prepMinutes");
              }}
              onBlur={() => blurred("prepMinutes")}
              aria-invalid={errors.prepMinutes ? true : undefined}
              aria-describedby={
                errors.prepMinutes ? "recipe-prep-minutes-hint recipe-prep-minutes-error" : "recipe-prep-minutes-hint"
              }
            />
            {errors.prepMinutes && (
              <p id="recipe-prep-minutes-error" className="field-error">
                {errors.prepMinutes}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="recipe-cook-minutes">Cook time (minutes)</label>
            <p className="field-hint" id="recipe-cook-minutes-hint">
              Optional.
            </p>
            <TextInput
              id="recipe-cook-minutes"
              className="servings-input"
              type="number"
              min={0}
              max={MAX_MINUTES}
              step={1}
              inputMode="numeric"
              value={cookMinutes}
              onChange={(e) => {
                setCookMinutes(e.target.value);
                edited("cookMinutes");
              }}
              onBlur={() => blurred("cookMinutes")}
              aria-invalid={errors.cookMinutes ? true : undefined}
              aria-describedby={
                errors.cookMinutes ? "recipe-cook-minutes-hint recipe-cook-minutes-error" : "recipe-cook-minutes-hint"
              }
            />
            {errors.cookMinutes && (
              <p id="recipe-cook-minutes-error" className="field-error">
                {errors.cookMinutes}
              </p>
            )}
          </div>

          <div className="field">
            <label htmlFor="recipe-difficulty">Difficulty</label>
            <p className="field-hint" id="recipe-difficulty-hint">
              Optional.
            </p>
            <select
              id="recipe-difficulty"
              className={inputClassName({ className: "servings-input" })}
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                clearError("difficulty");
              }}
              aria-invalid={errors.difficulty ? true : undefined}
              aria-describedby={
                errors.difficulty
                  ? "recipe-difficulty-hint recipe-difficulty-error"
                  : "recipe-difficulty-hint"
              }
            >
              <option value="">Not set</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            {errors.difficulty && (
              <p id="recipe-difficulty-error" className="field-error">
                {errors.difficulty}
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {withPhoto && (
        <fieldset className="form-section">
          <legend className="overline">Photo</legend>
          <div className="field">
            <label htmlFor="recipe-photo">Photo</label>
            <p className="field-hint" id="recipe-photo-hint">
              {currentPhotoUrl
                ? "Optional. Drag in or choose a new photo to replace the current one; it is resized to at most 1200 px."
                : "Optional. Drag a photo in or choose one; it is resized to at most 1200 px."}
            </p>
            <PhotoDropZone
              id="recipe-photo"
              describedBy={
                errors.photo ? "recipe-photo-hint recipe-photo-error" : "recipe-photo-hint"
              }
              invalid={!!errors.photo}
              previewUrl={showNew ? (chosenPhoto?.previewUrl ?? null) : currentPhotoUrl}
              previewAlt={showNew ? "Preview of the chosen photo" : "Current photo"}
              busy={preparingPhoto}
              onFile={(file) => void handlePhotoFile(file)}
              onRemove={removePhoto}
              removeLabel={currentPhotoUrl ? "Keep current photo" : "Remove photo"}
            />
            {errors.photo && (
              <p id="recipe-photo-error" className="field-error">
                {errors.photo}
              </p>
            )}
          </div>
        </fieldset>
      )}

      <fieldset className="form-section">
        <legend className="overline">Ingredients</legend>
        <div className="field">
          <label htmlFor="recipe-ingredients">Ingredients</label>
          <p className="field-hint" id="recipe-ingredients-hint">
            One per line.
          </p>
          <TextArea
            id="recipe-ingredients"
            rows={6}
            value={ingredients}
            onChange={(e) => {
              setIngredients(e.target.value);
              edited("ingredients");
            }}
            onBlur={() => blurred("ingredients")}
            aria-invalid={errors.ingredients ? true : undefined}
            aria-describedby={
              errors.ingredients
                ? "recipe-ingredients-hint recipe-ingredients-error"
                : "recipe-ingredients-hint"
            }
          />
          {errors.ingredients && (
            <p id="recipe-ingredients-error" className="field-error">
              {errors.ingredients}
            </p>
          )}
        </div>
      </fieldset>

      <fieldset className="form-section">
        <legend className="overline">Steps</legend>
        <div className="field">
          <label htmlFor="recipe-steps">Steps</label>
          <p className="field-hint" id="recipe-steps-hint">
            One per line.
          </p>
          <TextArea
            id="recipe-steps"
            rows={6}
            value={steps}
            onChange={(e) => {
              setSteps(e.target.value);
              edited("steps");
            }}
            onBlur={() => blurred("steps")}
            aria-invalid={errors.steps ? true : undefined}
            aria-describedby={
              errors.steps ? "recipe-steps-hint recipe-steps-error" : "recipe-steps-hint"
            }
          />
          {errors.steps && (
            <p id="recipe-steps-error" className="field-error">
              {errors.steps}
            </p>
          )}
        </div>
      </fieldset>

      <div className="recipe-form-bar">
        {submitError && (
          <p className="error" role="alert">
            Could not save the recipe: {submitError}
          </p>
        )}
        <div className="recipe-form-bar-row">
          <a href={cancelHref} className={buttonClassName({ variant: "ghost" })}>
            Cancel
          </a>
          <Button variant="primary" type="submit" disabled={saving || preparingPhoto}>
            {saving ? "Saving…" : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * The "Add a recipe" form for a signed-in user. It is unmounted on sign-out,
 * which drops its field state; a save still running then does not navigate.
 */
function SignedInAddRecipeForm() {
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function addRecipe(input: NewRecipe): Promise<string | null> {
    if (!active.current) return "Sign in to add a recipe";
    const result = await backend.addRecipe(input);
    if (result.__kind__ !== "ok") return result.err;
    refreshRecipes();
    if (active.current) navigate(hrefFor({ name: "recipe", id: result.ok }));
    return null;
  }

  return <RecipeForm heading="Add a recipe" submitLabel="Save recipe" withPhoto onSave={addRecipe} />;
}

/**
 * Shows the "Add a recipe" form to a signed-in user and saves the recipe in
 * the backend; asks everyone else to sign in first.
 */
export function AddRecipeForm() {
  const { status, principal, signIn } = useAuth();

  if (status === "loading") return <RecipeFormSkeleton label="Loading" />;

  if (status === "signedOut") {
    return (
      <div className="recipe-form">
        <h2 className="page-title">Add a recipe</h2>
        <p className="lede">Sign in with Internet Identity to add a recipe.</p>
        <div className="form-actions">
          <Button variant="primary" onClick={() => void signIn()}>
            Sign in
          </Button>
        </div>
      </div>
    );
  }

  // Keyed by principal, so switching accounts starts from an empty form.
  return <SignedInAddRecipeForm key={principal?.toText()} />;
}
