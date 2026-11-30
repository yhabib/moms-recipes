import { useEffect, useRef, useState } from "react";
import { recipeShareUrl } from "../shareLink";
import { Button } from "./controls/Button";
import { LinkIcon, PrinterIcon } from "./icons";
import "./RecipeActions.css";

/** How long the "Link copied" message stays visible. */
const MESSAGE_MS = 2000;

/** Icon buttons to copy a link to the recipe and to print it, as part of the actions row. Hidden when printing. */
export function RecipeActions({ id }: { id: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) clearTimeout(timer.current);
    },
    []
  );

  const showMessage = (text: string) => {
    setMessage(text);
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setMessage(null);
      timer.current = null;
    }, MESSAGE_MS);
  };

  const copyLink = async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard not available");
      await navigator.clipboard.writeText(recipeShareUrl(window.location, id));
      showMessage("Link copied");
    } catch {
      showMessage("Could not copy the link");
    }
  };

  return (
    <div className="recipe-actions-icons no-print">
      <Button variant="icon" aria-label="Copy link" title="Copy link" onClick={copyLink}>
        <LinkIcon />
      </Button>
      <Button variant="icon" aria-label="Print" title="Print" onClick={() => window.print()}>
        <PrinterIcon />
      </Button>
      <span role="status" className="recipe-actions-status">
        {message}
      </span>
    </div>
  );
}
