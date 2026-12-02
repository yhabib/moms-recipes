import { useLayoutEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "./router";

/** The longest a glide may take, whatever the token says. */
const MAX_DURATION_MS = 250;

/** Parses a CSS time such as "200ms" or "0.2s" into milliseconds; null when it is not one. */
export function parseDurationMs(value: string): number | null {
  const match = /^(\d*\.?\d+)(ms|s)$/i.exec(value.trim());
  if (!match) return null;
  const n = Number(match[1]);
  if (!Number.isFinite(n)) return null;
  return match[2].toLowerCase() === "s" ? n * 1000 : n;
}

export type FlipRect = { x: number; y: number; width: number; height: number };

/** The moves that bring cards from their old place to their new one (First, Last, Invert). */
export function planFlip(
  before: Map<string, FlipRect>,
  after: Map<string, FlipRect>,
): { key: string; dx: number; dy: number }[] {
  const moves: { key: string; dx: number; dy: number }[] = [];
  for (const [key, a] of after) {
    const b = before.get(key);
    if (!b) continue;
    if (a.width === 0 || a.height === 0 || b.width === 0 || b.height === 0) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;
    moves.push({ key, dx, dy });
  }
  return moves;
}

type Stored = { width: number; rects: Map<string, FlipRect> };

/**
 * Glides the direct children of the list (marked with data-flip-key) from their old
 * place to their new one when the sequence of keys changes. Only `transform` is animated.
 */
export function useFlipList(listRef: RefObject<HTMLElement | null>, keys: readonly string[]): void {
  const stored = useRef<Stored | null>(null);
  const running = useRef(new Map<Element, Animation>());
  const keySignature = keys.join("\n");

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) {
      stored.current = null;
      return;
    }
    const listRect = list.getBoundingClientRect();
    const items = new Map<string, HTMLElement>();
    const rects = new Map<string, FlipRect>();
    for (const child of Array.from(list.children)) {
      if (!(child instanceof HTMLElement)) continue;
      const key = child.dataset.flipKey;
      if (key === undefined) continue;
      // Measure without a running glide's transform.
      running.current.get(child)?.cancel();
      running.current.delete(child);
      const r = child.getBoundingClientRect();
      items.set(key, child);
      rects.set(key, { x: r.left - listRect.left, y: r.top - listRect.top, width: r.width, height: r.height });
    }
    const previous = stored.current;
    stored.current = { width: listRect.width, rects };

    if (!previous || previous.width !== listRect.width) return;
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    if (typeof Element === "undefined" || typeof Element.prototype.animate !== "function") return;
    if (prefersReducedMotion()) return;
    const style = getComputedStyle(list);
    const duration = parseDurationMs(style.getPropertyValue("--motion-duration-base"));
    if (duration === null || duration === 0) return;
    const easing = style.getPropertyValue("--motion-ease").trim() || "ease-out";

    for (const { key, dx, dy } of planFlip(previous.rects, rects)) {
      const element = items.get(key);
      if (!element) continue;
      const animation = element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "none" }], {
        duration: Math.min(duration, MAX_DURATION_MS),
        easing,
      });
      running.current.set(element, animation);
      animation.onfinish = () => {
        if (running.current.get(element) === animation) running.current.delete(element);
      };
    }
  }, [listRef, keySignature]);

  useLayoutEffect(() => {
    const animations = running.current;
    return () => {
      for (const animation of animations.values()) animation.cancel();
      animations.clear();
    };
  }, []);
}
