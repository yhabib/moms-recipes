// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { withViewTransition } from "./router";

function stubReducedMotion(reduce: boolean) {
  vi.stubGlobal("window", { matchMedia: () => ({ matches: reduce }) });
}

afterEach(() => vi.unstubAllGlobals());

describe("withViewTransition", () => {
  it("calls the update at once when startViewTransition is missing", () => {
    stubReducedMotion(false);
    const update = vi.fn();
    withViewTransition(update, {});
    expect(update).toHaveBeenCalledTimes(1);
  });

  it("calls the update at once, without a transition, when reduced motion is on", () => {
    stubReducedMotion(true);
    const update = vi.fn();
    const startViewTransition = vi.fn();
    withViewTransition(update, { startViewTransition });
    expect(update).toHaveBeenCalledTimes(1);
    expect(startViewTransition).not.toHaveBeenCalled();
  });

  it("wraps the update in a view transition otherwise", () => {
    stubReducedMotion(false);
    const update = vi.fn();
    const startViewTransition = vi.fn(() => ({ finished: Promise.resolve() }));
    withViewTransition(update, { startViewTransition });
    expect(startViewTransition).toHaveBeenCalledWith(update);
    expect(update).not.toHaveBeenCalled();
  });
});
