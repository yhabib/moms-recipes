import { describe, expect, it, vi } from "vitest";
import type { IngredientMatch } from "../backend/api/backend";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  cookReducer,
  errorDetail,
  errorMessage,
  hasEverything,
  haveLabel,
  initialCookState,
  NO_MATCHES_MESSAGE,
  WhatCanICookPage,
} from "./WhatCanICookPage";

// The real module reads the browser's `ic_env` cookie on import.
vi.mock("../backend", () => ({
  backend: { matchIngredients: vi.fn() },
  agent: {},
  rootKey: undefined,
}));

function match(matched: string[], missing: string[]): IngredientMatch {
  return { recipe: { id: "r1", title: "Pancakes" }, matched, missing } as unknown as IngredientMatch;
}

describe("haveLabel", () => {
  it("counts matched lines out of all lines", () => {
    expect(haveLabel(match(["a", "b", "c"], ["d", "e", "f", "g"]))).toBe("You have 3 of 7 ingredients");
  });

  it("uses the singular for one ingredient", () => {
    expect(haveLabel(match(["a"], []))).toBe("You have 1 of 1 ingredient");
  });
});

describe("hasEverything", () => {
  it("is true only when nothing is missing", () => {
    expect(hasEverything(match(["a"], []))).toBe(true);
    expect(hasEverything(match(["a"], ["b"]))).toBe(false);
  });
});

describe("errorMessage", () => {
  it("uses an Error's message", () => {
    expect(errorMessage(new Error("boom"))).toBe("Could not find recipes: boom");
  });

  it("stringifies other values", () => {
    expect(errorMessage("nope")).toBe("Could not find recipes: nope");
  });
});

describe("errorDetail", () => {
  it("is the bare message", () => {
    expect(errorDetail(new Error("boom"))).toBe("boom");
    expect(errorDetail("nope")).toBe("nope");
  });
});

describe("initial render", () => {
  it("has no status panels", () => {
    const html = renderToStaticMarkup(createElement(WhatCanICookPage));
    expect(html).not.toContain("loading-state");
    expect(html).not.toContain("empty-state");
    expect(html).not.toContain("error-state");
    expect(html).not.toContain(NO_MATCHES_MESSAGE);
  });
});

describe("cookReducer", () => {
  const list = ["eggs", "flour"];

  it("goes submit → searching → done", () => {
    let s = cookReducer(initialCookState, { type: "submit", list, token: 1 });
    expect(s.view.status).toBe("searching");
    s = cookReducer(s, { type: "resolve", token: 1, matches: [] });
    expect(s.view).toEqual({ status: "done", matches: [] });
  });

  it("goes to error with the raw message", () => {
    let s = cookReducer(initialCookState, { type: "submit", list, token: 1 });
    s = cookReducer(s, { type: "reject", token: 1, error: new Error("boom") });
    expect(s.view).toEqual({ status: "error", error: "boom" });
  });

  it("retries with the last submitted list", () => {
    let s = cookReducer(initialCookState, { type: "submit", list, token: 1 });
    s = cookReducer(s, { type: "reject", token: 1, error: "x" });
    s = cookReducer(s, { type: "retry", token: 2 });
    expect(s.view.status).toBe("searching");
    expect(s.lastList).toEqual(list);
    expect(s.token).toBe(2);
  });

  it("ignores a retry when not in error", () => {
    expect(cookReducer(initialCookState, { type: "retry", token: 1 })).toBe(initialCookState);
  });

  it("ignores a stale reply, also after a retry", () => {
    let s = cookReducer(initialCookState, { type: "submit", list, token: 1 });
    s = cookReducer(s, { type: "reject", token: 1, error: "x" });
    s = cookReducer(s, { type: "retry", token: 2 });
    const stale = cookReducer(s, { type: "resolve", token: 1, matches: [] });
    expect(stale).toBe(s);
    expect(cookReducer(s, { type: "reject", token: 1, error: "y" })).toBe(s);
    expect(cookReducer(s, { type: "resolve", token: 2, matches: [] }).view.status).toBe("done");
  });

  it("shows the empty-input hint and invalidates pending replies", () => {
    let s = cookReducer(initialCookState, { type: "submit", list, token: 1 });
    s = cookReducer(s, { type: "submit", list: [], token: 2 });
    expect(s.view.status).toBe("empty-input");
    expect(cookReducer(s, { type: "resolve", token: 1, matches: [] })).toBe(s);
  });
});
