import { useReducer, useRef, useState, type FormEvent } from "react";
import { backend } from "../backend";
import type { IngredientMatch } from "../backend/api/backend";
import { parseIngredients } from "../cookIngredients";
import { hrefFor } from "../router";
import { Button } from "./controls/Button";
import { TextArea } from "./controls/TextArea";
import { RecipePhoto } from "./RecipePhoto";
import { EmptyState, ErrorState, LoadingState, Skeleton } from "./StatusStates";
import "./WhatCanICookPage.css";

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

export const ERROR_MESSAGE = "Could not find recipes.";

/** The raw error text shown as the detail of the error state. */
// eslint-disable-next-line react-refresh/only-export-components
export function errorDetail(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The full one-line message for a failed search. */
// eslint-disable-next-line react-refresh/only-export-components
export function errorMessage(error: unknown): string {
  return `Could not find recipes: ${errorDetail(error)}`;
}

/** The state of the latest search. */
export type SearchState =
  | { status: "idle" }
  | { status: "empty-input" }
  | { status: "searching" }
  | { status: "done"; matches: IngredientMatch[] }
  | { status: "error"; error: string };

/** The search view plus what the retry and the stale-reply guard need. */
export interface CookState {
  view: SearchState;
  /** The last submitted ingredient list, resent by a retry. */
  lastList: string[];
  /** Token of the latest request; replies with another token are ignored. */
  token: number;
}

export type CookAction =
  | { type: "submit"; list: string[]; token: number }
  | { type: "retry"; token: number }
  | { type: "resolve"; token: number; matches: IngredientMatch[] }
  | { type: "reject"; token: number; error: unknown };

// eslint-disable-next-line react-refresh/only-export-components
export const initialCookState: CookState = { view: { status: "idle" }, lastList: [], token: 0 };

/** Pure state machine of the page: submit, retry and the replies of the backend. */
// eslint-disable-next-line react-refresh/only-export-components
export function cookReducer(state: CookState, action: CookAction): CookState {
  switch (action.type) {
    case "submit":
      if (action.list.length === 0) {
        return { ...state, view: { status: "empty-input" }, token: action.token };
      }
      return { view: { status: "searching" }, lastList: action.list, token: action.token };
    case "retry":
      if (state.lastList.length === 0 || state.view.status !== "error") return state;
      return { ...state, view: { status: "searching" }, token: action.token };
    case "resolve":
      if (action.token !== state.token) return state;
      return { ...state, view: { status: "done", matches: action.matches } };
    case "reject":
      if (action.token !== state.token) return state;
      return { ...state, view: { status: "error", error: errorDetail(action.error) } };
  }
}

/** The "What can I cook?" page: type the ingredients you have, see matching recipes. */
export function WhatCanICookPage() {
  const [text, setText] = useState("");
  const [{ view: state, lastList }, dispatch] = useReducer(cookReducer, initialCookState);
  const latest = useRef(0);

  function search(list: string[], token: number) {
    backend
      .matchIngredients(list)
      .then((matches) => dispatch({ type: "resolve", token, matches }))
      .catch((error: unknown) => dispatch({ type: "reject", token, error }));
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const token = ++latest.current;
    const list = parseIngredients(text);
    dispatch({ type: "submit", list, token });
    if (list.length > 0) search(list, token);
  }

  function onRetry() {
    const token = ++latest.current;
    dispatch({ type: "retry", token });
    search(lastList, token);
  }

  return (
    <section className="cook-page">
      <h2>What can I cook?</h2>
      <p className="muted" id="cook-hint">
        One ingredient per line, or separate them with commas.
      </p>
      <form className="cook-form" onSubmit={onSubmit}>
        <label htmlFor="cook-ingredients">Ingredients you have</label>
        <TextArea
          id="cook-ingredients"
          rows={6}
          value={text}
          aria-describedby="cook-hint"
          onChange={(e) => setText(e.target.value)}
        />
        <Button variant="primary" type="submit" disabled={state.status === "searching"}>
          Find recipes
        </Button>
      </form>

      {state.status === "empty-input" && <p className="muted">{EMPTY_INPUT_MESSAGE}</p>}
      {state.status === "searching" && (
        <LoadingState label="Finding recipes" className="cook-loading">
          {[0, 1, 2].map((i) => (
            <div className="cook-match cook-match--skeleton" key={i}>
              <Skeleton shape="block" width="4rem" height="4rem" className="cook-skeleton-photo" />
              <div className="cook-skeleton-body">
                <Skeleton width="60%" height="1.25rem" />
                <Skeleton width="30%" />
                <Skeleton width="45%" />
                <Skeleton width="40%" />
              </div>
            </div>
          ))}
        </LoadingState>
      )}
      {state.status === "error" && (
        <ErrorState message={ERROR_MESSAGE} detail={state.error} onRetry={onRetry} />
      )}
      {state.status === "done" && state.matches.length === 0 && (
        <EmptyState illustration="cook" message={NO_MATCHES_MESSAGE} />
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
