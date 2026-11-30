import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import Markdown from "react-markdown";
import { backend } from "../backend";
import type { Recipe } from "../backend/api/backend";
import { AddedByYou } from "../components/AddedByYou";
import { AddToShoppingListButton } from "../components/AddToShoppingListButton";
import { Button } from "../components/controls/Button";
import { CookMode } from "../components/CookMode";
import { FavouriteButton } from "../components/FavouriteButton";
import { NotFound } from "../components/NotFound";
import { RecipeActions } from "../components/RecipeActions";
import { RecipeColumns } from "../components/RecipeColumns";
import { RecipeHero } from "../components/RecipeHero";
import { RecipeMeta } from "../components/RecipeMeta";
import { RecipeOwnerActions } from "../components/RecipeOwnerActions";
import { UnitSwitch } from "../components/UnitSwitch";
import { convertRecipeMarkdown, type UnitSystem } from "../convertUnits";
import { splitRecipeBody } from "../recipeBodyParts";
import { splitTitle } from "../recipeMarkdown";
import { scaleRecipeMarkdown, withServings } from "../scaleIngredients";
import ServingScaler from "../ServingScaler";
import { loadUnitSystem, saveUnitSystem } from "../unitSystemPreference";
import "./RecipePage.css";

type RecipeState =
  | { id: string; status: "loaded"; recipe: Recipe | null }
  | { id: string; status: "error"; error: string };

export function RecipePage({ id }: { id: string }) {
  const [state, setState] = useState<RecipeState | null>(null);

  useEffect(() => {
    let cancelled = false;
    backend
      .getRecipe(id)
      .then((r) => {
        if (!cancelled) setState({ id, status: "loaded", recipe: r ?? null });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ id, status: "error", error: String(e) });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // State left over from a previous id counts as still loading.
  if (state === null || state.id !== id) return <p className="muted">Loading…</p>;
  if (state.status === "error") {
    return <p className="error">Could not load the recipe: {state.error}</p>;
  }
  if (state.recipe === null) return <NotFound message="Recipe not found." />;
  return <RecipeView key={id} recipe={state.recipe} />;
}

/** Markdown images always get an alt attribute; an image without alt text is decorative. */
const markdownComponents = {
  img: (props: ComponentPropsWithoutRef<"img"> & { node?: unknown }) => {
    const { alt, src, title, width, height } = props;
    return <img alt={alt ?? ""} src={src} title={title} width={width} height={height} />;
  },
};

function RecipeView({ recipe }: { recipe: Recipe }) {
  const baseServings = Number(recipe.servings);
  const [servings, setServings] = useState(baseServings);
  const [cooking, setCooking] = useState(false);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const wasCookingRef = useRef(false);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() => loadUnitSystem());
  const changeUnitSystem = (system: UnitSystem) => {
    setUnitSystem(system);
    saveUnitSystem(system);
  };
  const markdown =
    baseServings > 0
      ? withServings(
          convertRecipeMarkdown(scaleRecipeMarkdown(recipe.markdown, servings / baseServings), unitSystem),
          servings,
        )
      : convertRecipeMarkdown(recipe.markdown, unitSystem);
  // The hero shows the title, so the Markdown body leaves out its `# Title` line.
  const { body } = splitTitle(markdown);

  // When cook mode closes, give focus back to the button that opened it.
  // This runs after CookMode has unmounted, so it has the last word on focus.
  useEffect(() => {
    if (wasCookingRef.current && !cooking) startButtonRef.current?.focus();
    wasCookingRef.current = cooking;
  }, [cooking]);

  const parts = splitRecipeBody(body);

  return (
    <article className="recipe">
      <RecipeHero id={recipe.id} title={recipe.title}>
        <AddedByYou author={recipe.author ?? null} />
      </RecipeHero>
      <RecipeMeta
        prepMinutes={recipe.prepMinutes}
        cookMinutes={recipe.cookMinutes}
        difficulty={recipe.difficulty}
        tags={recipe.tags}
        servings={
          baseServings > 0 ? (
            <ServingScaler servings={servings} onChange={setServings} baseServings={baseServings} />
          ) : undefined
        }
      />
      <div className="recipe-actions">
        <FavouriteButton recipeId={recipe.id} />
        <UnitSwitch value={unitSystem} onChange={changeUnitSystem} />
        <AddToShoppingListButton recipe={recipe} servings={servings} />
        <Button variant="primary" ref={startButtonRef} onClick={() => setCooking(true)}>
          Start cooking
        </Button>
        <RecipeActions id={recipe.id} />
        <RecipeOwnerActions id={recipe.id} title={recipe.title} />
      </div>
      {parts ? (
        <>
          {parts.intro.trim() !== "" && (
            <div className="recipe-body">
              <Markdown components={markdownComponents}>{parts.intro}</Markdown>
            </div>
          )}
          <RecipeColumns
            ingredients={<Markdown components={markdownComponents}>{parts.ingredients}</Markdown>}
            steps={<Markdown components={markdownComponents}>{parts.steps}</Markdown>}
          />
          {parts.rest.trim() !== "" && (
            <div className="recipe-body">
              <Markdown components={markdownComponents}>{parts.rest}</Markdown>
            </div>
          )}
        </>
      ) : (
        <div className="recipe-body">
          <Markdown components={markdownComponents}>{body}</Markdown>
        </div>
      )}
      {cooking && <CookMode title={recipe.title} markdown={markdown} onExit={() => setCooking(false)} />}
    </article>
  );
}
