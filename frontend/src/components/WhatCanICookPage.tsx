import { useRef, useState, type FormEvent } from "react";
import { backend } from "../backend";
import type { IngredientMatch } from "../backend/api/backend";
import { parseIngredients } from "../cookIngredients";
import { hrefFor } from "../router";
import { RecipePhoto } from "./RecipePhoto";
import "./WhatCanICookPage.css";

/** The state of the latest search. */
type SearchState =
  | { status: "idle" }
  | { status: "empty-input" }
  | { status: "searching" }
  | { status: "done"; matches: IngredientMatch[] }
  | { status: "error"; error: string };

/** "You have 3 of 7 ingredients" (singular for one ingredient). */
// eslint-disable-next-line react-refresh/only-export-components
export function haveLabel(match: IngredientMatch): string {
  const have = match.matched.length;
  const total = have + match.missing.length;
  return `You have ${have} of ${total} ${total === 1 ? "ingredient" : "ingredients"}`;
}

/** True when the user has every ingredient of the recipe. */
// eslint-disable-next-line react-refresh/only-export-components
export function hasEverything(match: IngredientMatch): boolean {
  return match.missing.length === 0;
}

export const EMPTY_INPUT_MESSAGE = "Add at least one ingredient to search.";
export const NO_MATCHES_MESSAGE =
  "No recipes use these ingredients. Try adding more, or check the spelling.";

/** The message shown when a search fails. */
// eslint-disable-next-line react-refresh/only-export-components
export function errorMessage(error: unknown): string {
  return `Could not find recipes: ${error instanceof Error ? error.message : String(error)}`;
}

/** The "What can I cook?" page: type the ingredients you have, see matching recipes. */
export function WhatCanICookPage() {
  const [text, setText] = useState("");
  const [state, setState] = useState<SearchState>({ status: "idle" });
  const latest = useRef(0);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const submit = ++latest.current;
    const list = parseIngredients(text);
    if (list.length === 0) {
      setState({ status: "empty-input" });
      return;
    }
    setState({ status: "searching" });
    backend
      .matchIngredients(list)
      .then((matches) => {
        if (latest.current === submit) setState({ status: "done", matches });
      })
      .catch((e: unknown) => {
        if (latest.current === submit) setState({ status: "error", error: errorMessage(e) });
      });
  }

  return (
    <section className="cook-page">
      <h2>What can I cook?</h2>
      <p className="muted" id="cook-hint">
        One ingredient per line, or separate them with commas.
      </p>
      <form className="cook-form" onSubmit={onSubmit}>
        <label htmlFor="cook-ingredients">Ingredients you have</label>
        <textarea
          id="cook-ingredients"
          rows={6}
          value={text}
          aria-describedby="cook-hint"
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" className="button-primary" disabled={state.status === "searching"}>
          Find recipes
        </button>
      </form>

      {state.status === "empty-input" && <p className="muted">{EMPTY_INPUT_MESSAGE}</p>}
      {state.status === "searching" && <p className="muted">Searching…</p>}
      {state.status === "error" && <p className="error">{state.error}</p>}
      {state.status === "done" && state.matches.length === 0 && (
        <p className="muted" role="status">
          {NO_MATCHES_MESSAGE}
        </p>
      )}
      {state.status === "done" && state.matches.length > 0 && (
        <ul className="cook-results">
          {state.matches.map((match) => (
            <MatchItem key={match.recipe.id} match={match} />
          ))}
        </ul>
      )}
    </section>
  );
}

function MatchItem({ match }: { match: IngredientMatch }) {
  const { recipe } = match;
  return (
    <li className="cook-match">
      {recipe.hasPhoto && (
        <div className="cook-match-photo">
          <RecipePhoto variant="card" id={recipe.id} title={recipe.title} hasPhoto={recipe.hasPhoto} />
        </div>
      )}
      <div>
        <a className="cook-match-title" href={hrefFor({ name: "recipe", id: recipe.id })}>
          {recipe.title}
        </a>
        <p className="cook-match-count muted">{haveLabel(match)}</p>
        {hasEverything(match) ? (
          <p>You have everything!</p>
        ) : (
          <>
            <p>Missing:</p>
            <ul className="cook-missing">
              {match.missing.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    </li>
  );
}
