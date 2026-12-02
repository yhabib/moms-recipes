import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import Markdown from "react-markdown";
import { backend } from "../backend";
import type { Recipe } from "../backend/api/backend";
import { AddedByYou } from "../components/AddedByYou";
import { AddToShoppingListButton } from "../components/AddToShoppingListButton";
import { Button } from "../components/controls/Button";
import { CookMode } from "../components/CookMode";
import { FavouriteButton } from "../components/FavouriteButton";
import { RecipeActions } from "../components/RecipeActions";
import { RecipeColumns } from "../components/RecipeColumns";
import { RecipeHero } from "../components/RecipeHero";
import { RecipeMeta } from "../components/RecipeMeta";
import { NotFound, RecipeLoadError, RecipePageSkeleton } from "../components/RecipePageStates";
import { RecipeOwnerActions } from "../components/RecipeOwnerActions";
import { PlayIcon } from "../components/icons";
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
  const [attempt, setAttempt] = useState(0);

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
  }, [id, attempt]);

  const retry = () => {
    setState(null);
    setAttempt((n) => n + 1);
  };

  // State left over from a previous id counts as still loading.
  if (state === null || state.id !== id) return <RecipePageSkeleton />;
  if (state.status === "error") {
    return <RecipeLoadError error={state.error} onRetry={retry} />;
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

/** Markdown whose first paragraph (the description) gets the `lede` class. */
function LedeMarkdown({ children }: { children: string }) {
  // A paragraph is the first block when it starts at the first non-blank character.
  const firstOffset = children.search(/\S/);
  const components = {
    ...markdownComponents,
    p: (props: ComponentPropsWithoutRef<"p"> & { node?: { position?: { start: { offset?: number } } } }) => {
      const { node, ...rest } = props;
      return <p className={node?.position?.start.offset === firstOffset ? "lede" : undefined} {...rest} />;
    },
  };
  return <Markdown components={components}>{children}</Markdown>;
}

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
      <RecipeHero id={recipe.id} title={recipe.title} tags={recipe.tags}>
        <AddedByYou author={recipe.author ?? null} />
      </RecipeHero>
      <RecipeMeta
        prepMinutes={recipe.prepMinutes}
        cookMinutes={recipe.cookMinutes}
        difficulty={recipe.difficulty}
        tags={recipe.tags}
      />
      <div className="recipe-actions">
        <Button variant="primary" ref={startButtonRef} onClick={() => setCooking(true)}>
          <PlayIcon />
          Start cooking
        </Button>
        <FavouriteButton recipeId={recipe.id} />
        <RecipeActions id={recipe.id} />
        <RecipeOwnerActions id={recipe.id} title={recipe.title} />
      </div>
      {parts ? (
        <>
          {parts.intro.trim() !== "" && (
            <div className="recipe-body">
              <LedeMarkdown>{parts.intro}</LedeMarkdown>
            </div>
          )}
          <RecipeColumns
            ingredients={<Markdown components={markdownComponents}>{parts.ingredients}</Markdown>}
            steps={<Markdown components={markdownComponents}>{parts.steps}</Markdown>}
            ingredientsTools={
              <>
                {baseServings > 0 && (
                  <ServingScaler servings={servings} onChange={setServings} baseServings={baseServings} />
                )}
                <UnitSwitch value={unitSystem} onChange={changeUnitSystem} />
              </>
            }
            ingredientsFooter={<AddToShoppingListButton recipe={recipe} servings={servings} />}
          />
          {parts.rest.trim() !== "" && (
            <div className="recipe-body">
              <Markdown components={markdownComponents}>{parts.rest}</Markdown>
            </div>
          )}
        </>
      ) : (
        <div className="recipe-body">
          <LedeMarkdown>{body}</LedeMarkdown>
        </div>
      )}
      {cooking && <CookMode title={recipe.title} markdown={markdown} onExit={() => setCooking(false)} />}
    </article>
  );
}
