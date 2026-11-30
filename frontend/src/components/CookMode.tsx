import { useEffect, useMemo, useRef, useState } from "react";
import Markdown from "react-markdown";
import { parseRecipeSections } from "../recipeSections";
import { useWakeLock } from "../useWakeLock";
import { nextStepIndex, shouldIgnoreKey, trapFocusIndex } from "./cookModeNavigation";
import { Button } from "./controls/Button";
import { XIcon } from "./icons";
import { IngredientChecklist } from "./IngredientChecklist";
import "./CookMode.css";

const FOCUSABLE =
  'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * A full-screen view for cooking: one recipe step at a time in large text,
 * Back/Next buttons and arrow keys to move between steps, the ingredient
 * check list in a side panel, and the screen kept awake.
 */
export function CookMode({
  title,
  markdown,
  onExit,
}: {
  title: string;
  markdown: string;
  onExit: () => void;
}) {
  const { ingredients, steps } = useMemo(() => parseRecipeSections(markdown), [markdown]);
  const count = steps.length;
  const [stepIndex, setStepIndex] = useState(0);
  // Keep the index in range if the recipe changes under us.
  const current = count === 0 ? 0 : Math.min(stepIndex, count - 1);
  const isFirst = current === 0;
  const isLast = current === count - 1;

  // Which way the step moved, so it can slide in from that side. Null until the first move.
  const [prevIndex, setPrevIndex] = useState(current);
  const [direction, setDirection] = useState<"forward" | "back" | null>(null);
  if (current !== prevIndex) {
    setPrevIndex(current);
    setDirection(current < prevIndex ? "back" : "forward");
  }

  const { supported } = useWakeLock(true);

  const nextRef = useRef<HTMLButtonElement>(null);
  const exitRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Read the latest values from the key handler without re-adding it.
  const latest = useRef({ current, count, onExit });
  useEffect(() => {
    latest.current = { current, count, onExit };
  });

  // Move focus into the dialog, and give it back when cook mode closes.
  useEffect(() => {
    const previous = document.activeElement;
    (nextRef.current ?? exitRef.current)?.focus();
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus();
    };
  }, []);

  // The overlay covers the page, so stop the page behind it from scrolling.
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Tab" && !event.defaultPrevented && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
        );
        const target = trapFocusIndex(
          focusable.indexOf(document.activeElement as HTMLElement),
          focusable.length,
          event.shiftKey,
        );
        if (target !== null) {
          event.preventDefault();
          focusable[target].focus();
        }
        return;
      }
      if (event.defaultPrevented || shouldIgnoreKey(event)) return;
      const { current, count, onExit } = latest.current;
      const move = nextStepIndex(event.key, current, count);
      if (move === null) return;
      event.preventDefault();
      if (move === "exit") onExit();
      else setStepIndex(move);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function goBack() {
    const previous = Math.max(current - 1, 0);
    setStepIndex(previous);
    // Back is about to be disabled, which would drop focus to the page.
    if (previous === 0) nextRef.current?.focus();
  }

  function goNext() {
    if (isLast) onExit();
    else setStepIndex(current + 1);
  }

  return (
    <div ref={dialogRef} className="cook-mode" role="dialog" aria-modal="true" aria-label={`Cook mode: ${title}`}>
      <header className="cook-mode-header">
        <h1 className="cook-mode-title overline">{title}</h1>
        <Button
          variant="icon"
          ref={exitRef}
          className="cook-mode-exit"
          aria-label="Exit cook mode"
          onClick={onExit}
        >
          <XIcon size={22} />
        </Button>
      </header>

      {count > 0 && (
        <div className="cook-mode-segments" aria-hidden="true">
          {steps.map((_, index) => (
            <span
              key={index}
              className={
                index < current
                  ? "cook-mode-segment cook-mode-segment-done"
                  : index === current
                    ? "cook-mode-segment cook-mode-segment-current"
                    : "cook-mode-segment"
              }
            />
          ))}
        </div>
      )}

      <div className="cook-mode-body">
        <div className="cook-mode-main">
          {count > 0 && (
            <p className="cook-mode-progress overline">
              Step {current + 1} of {count}
            </p>
          )}
          <div className="cook-mode-step" aria-live="polite">
            {count === 0 ? (
              <p className="cook-mode-empty">This recipe has no steps.</p>
            ) : (
              <div
                key={current}
                className={direction === null ? undefined : `cook-mode-step-enter cook-mode-step-enter--${direction}`}
              >
                <Markdown>{steps[current]}</Markdown>
              </div>
            )}
          </div>

          {count > 0 && (
            <nav className="cook-mode-nav" aria-label="Steps">
              <Button
                variant="ghost"
                className="cook-mode-button"
                onClick={goBack}
                disabled={isFirst}
              >
                Back
              </Button>
              <Button
                variant="primary"
                ref={nextRef}
                className="cook-mode-button"
                onClick={goNext}
              >
                {isLast ? "Done" : "Next"}
              </Button>
            </nav>
          )}

          {!supported && (
            <p className="cook-mode-note">Your browser cannot keep the screen awake.</p>
          )}
        </div>

        <aside className="cook-mode-panel">
          <IngredientChecklist ingredients={ingredients} />
        </aside>
      </div>
    </div>
  );
}
