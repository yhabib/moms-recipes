import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

// A tiny hash router. Hash URLs (`#/recipes/apple-cake`) keep working on a
// page reload because the asset canister always serves index.html for `/`,
// so no server-side rewrite rules are needed.

/** Every page the app can show. Add a new variant here to add a route. */
export type Route =
  | { name: "home" }
  | { name: "newRecipe" }
  | { name: "recipe"; id: string }
  | { name: "editRecipe"; id: string }
  | { name: "shoppingList" }
  | { name: "cook" }
  | { name: "notFound"; path: string };

/** Parses a location hash such as `#/recipes/apple-cake` into a route. */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, "") || "/";
  if (path === "/") return { name: "home" };

  // Checked before `/recipes/:id` so that "new" is never read as a recipe id.
  if (/^\/recipes\/new\/?$/.test(path)) return { name: "newRecipe" };

  if (/^\/shopping-list\/?$/.test(path)) return { name: "shoppingList" };

  if (/^\/cook\/?$/.test(path)) return { name: "cook" };

  const recipe = /^\/recipes\/([^/]+)\/?$/.exec(path);
  if (recipe) {
    try {
      return { name: "recipe", id: decodeURIComponent(recipe[1]) };
    } catch {
      // Malformed percent-encoding: fall through to "not found".
    }
  }

  const editRecipe = /^\/recipes\/([^/]+)\/edit\/?$/.exec(path);
  if (editRecipe) {
    try {
      return { name: "editRecipe", id: decodeURIComponent(editRecipe[1]) };
    } catch {
      // Malformed percent-encoding: fall through to "not found".
    }
  }

  return { name: "notFound", path };
}

/** Builds the `href` for a route, encoding any path parameters. */
export function hrefFor(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "newRecipe":
      return "#/recipes/new";
    case "recipe":
      return `#/recipes/${encodeURIComponent(route.id)}`;
    case "editRecipe":
      return `#/recipes/${encodeURIComponent(route.id)}/edit`;
    case "shoppingList":
      return "#/shopping-list";
    case "cook":
      return "#/cook";
    case "notFound":
      return `#${route.path}`;
  }
}

/** Navigates to a path such as `/recipes/apple-cake` by setting the hash. */
export function navigate(path: string): void {
  window.location.hash = path.startsWith("#") ? path : `#${path}`;
}

/** True when the user asked the system for less motion. */
export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The part of the View Transitions API this file uses. */
type TransitionDocument = {
  startViewTransition?: (update: () => void) => { finished: Promise<unknown> };
};

/** The element that morphs into the recipe page's plate, and its fallback timer. */
let plateSource: HTMLElement | null = null;
let plateTimer: ReturnType<typeof setTimeout> | undefined;

function clearPlateSource(): void {
  clearTimeout(plateTimer);
  plateSource?.style.removeProperty("view-transition-name");
  plateSource = null;
}

/**
 * Names a recipe card as the source of the card-to-header transition. Only one
 * element holds the name at a time. The name is removed after the next route
 * change, or after a second if the click did not change the route.
 */
export function markPlateSource(element: HTMLElement): void {
  clearPlateSource();
  plateSource = element;
  element.style.setProperty("view-transition-name", "recipe-plate");
  plateTimer = setTimeout(clearPlateSource, 1000);
}

/**
 * Runs `update` inside a view transition when the browser has them and reduced
 * motion is off. Otherwise it calls `update` at once.
 */
export function withViewTransition(update: () => void, doc: TransitionDocument = typeof document === "undefined" ? {} : document): void {
  if (typeof doc.startViewTransition !== "function" || prefersReducedMotion()) {
    update();
    clearPlateSource();
    return;
  }
  const transition = doc.startViewTransition(update);
  transition.finished.then(clearPlateSource, clearPlateSource);
}

/** Returns the current route and re-renders when the hash changes. */
export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.hash));

  useEffect(() => {
    // flushSync makes React update the page inside the transition callback.
    const onHashChange = () =>
      withViewTransition(() => flushSync(() => setRoute(parseRoute(window.location.hash))));
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return route;
}

// Lets other code ask the mounted App to reload the recipe list, for example
// after a recipe has been added or changed.
const recipeListeners = new Set<() => void>();

/** Reloads the recipe list shown on the home page. */
export function refreshRecipes(): void {
  recipeListeners.forEach((listener) => listener());
}

/** Registers a recipe-list reload callback; returns an unsubscribe function. */
export function onRefreshRecipes(listener: () => void): () => void {
  recipeListeners.add(listener);
  return () => {
    recipeListeners.delete(listener);
  };
}
