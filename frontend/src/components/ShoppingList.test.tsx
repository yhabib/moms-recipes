import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { addRecipeToShoppingList } from "../shoppingList";
import { ShoppingListPage } from "./ShoppingList";

// Server rendering always sees the store's empty server snapshot, so the hook
// reads what the store saved to localStorage instead.
vi.mock("../shoppingList", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../shoppingList")>();
  return { ...actual, useShoppingList: () => actual.loadShoppingList() };
});

function createStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key) => data.get(key) ?? null,
    key: (index) => [...data.keys()][index] ?? null,
    removeItem: (key) => {
      data.delete(key);
    },
    setItem: (key, value) => {
      data.set(key, String(value));
    },
  };
}

beforeEach(() => {
  vi.stubGlobal("localStorage", createStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ShoppingListPage", () => {
  it("shows the empty state with a link to browse recipes", () => {
    const html = renderToStaticMarkup(<ShoppingListPage />);
    expect(html).toContain("empty-state");
    expect(html).toContain("Your shopping list is empty.");
    expect(html).toContain("Add ingredients from any recipe page.");
    expect(html).toContain('href="#/"');
    expect(html).toContain("ui-button--secondary");
    expect(html).toContain("Browse recipes");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Clear list/);
    expect(html).toContain("ui-button--ghost");
  });

  it("shows the recipe and no empty state when the list has one", () => {
    addRecipeToShoppingList({ recipeId: "1", title: "Cake", servings: 4, items: ["2 eggs"] });
    const html = renderToStaticMarkup(<ShoppingListPage />);
    expect(html).toContain("Cake");
    expect(html).toContain("2 eggs");
    expect(html).toContain("ui-checkbox");
    expect(html).toContain("overline");
    expect(html).not.toContain("empty-state");
  });
});
