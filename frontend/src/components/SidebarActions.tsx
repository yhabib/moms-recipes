import type { ReactNode } from "react";
import { Button, buttonClassName } from "./controls/Button";
import { hrefFor, type Route } from "../router";
import "./SidebarActions.css";

type SidebarActionsProps = {
  /** The current route; its link is marked as current. */
  route: Route;
  /** Whether there is another recipe to open. */
  canSurprise: boolean;
  /** Called when "Surprise me" is pressed. */
  onSurprise: () => void;
};

/** A decorative 20x20 icon; the text label next to it carries the meaning. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const plusIcon = (
  <Icon>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

const shuffleIcon = (
  <Icon>
    <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />
  </Icon>
);

const basketIcon = (
  <Icon>
    <path d="M3 9h18l-2 11H5L3 9ZM8 9l3-5M16 9l-3-5" />
  </Icon>
);

const potIcon = (
  <Icon>
    <path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-6ZM2 10h2M20 10h2M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2" />
  </Icon>
);

/** The sidebar's action links and the "Surprise me" button. */
export function SidebarActions({ route, canSurprise, onSurprise }: SidebarActionsProps) {
  return (
    <div className="sidebar-actions">
      <a
        className={buttonClassName({ variant: "secondary", className: "sidebar-link" })}
        href={hrefFor({ name: "newRecipe" })}
        aria-current={route.name === "newRecipe" ? "page" : undefined}
      >
        {plusIcon}
        Add a recipe
      </a>
      <Button
        variant="secondary"
        className="sidebar-link"
        onClick={onSurprise}
        disabled={!canSurprise}
        aria-label="Open a random recipe"
        title="Open a random recipe"
      >
        {shuffleIcon}
        Surprise me
      </Button>
      <a
        className={buttonClassName({ variant: "secondary", className: "sidebar-link" })}
        href={hrefFor({ name: "shoppingList" })}
        aria-current={route.name === "shoppingList" ? "page" : undefined}
      >
        {basketIcon}
        Shopping list
      </a>
      <a
        className={buttonClassName({ variant: "secondary", className: "sidebar-link" })}
        href={hrefFor({ name: "cook" })}
        aria-current={route.name === "cook" ? "page" : undefined}
      >
        {potIcon}
        What can I cook?
      </a>
    </div>
  );
}
