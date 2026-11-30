import { useEffect, useId, useRef, useState, type MouseEvent } from "react";
import { AuthButton } from "./AuthButton";
import { Button, buttonClassName } from "./controls/Button";
import { MenuIcon, PlusIcon, XIcon } from "./icons";
import { hrefFor, type Route } from "../router";
import "./AppNav.css";

type AppNavProps = {
  /** The current route; its link is marked as current and the menu closes whenever it changes. */
  route: Route;
};

const links: { label: string; route: Route }[] = [
  { label: "Recipes", route: { name: "home" } },
  { label: "What can I cook?", route: { name: "cook" } },
  { label: "Shopping list", route: { name: "shoppingList" } },
];

/**
 * The sticky top header: the wordmark, the page links, "Add recipe" and the sign-in button.
 * Below 768px (see AppNav.css) it shows the wordmark and a menu button that opens a
 * full-screen panel with the same links.
 */
export function AppNav({ route }: AppNavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [scrolled, setScrolled] = useState(false);

  // A hairline appears under the header once the page has scrolled a little.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu when the page changes, for example after tapping a link.
  const [prevRoute, setPrevRoute] = useState(route);
  if (route !== prevRoute) {
    setPrevRoute(route);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Tapping the link of the page already shown does not change the route,
  // so also close the menu on any link tap inside the panel.
  const onPanelClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest("a")) setOpen(false);
  };

  const addRecipe = (
    <a
      className={buttonClassName({ variant: "primary", size: "small", className: "app-add" })}
      href={hrefFor({ name: "newRecipe" })}
      aria-current={route.name === "newRecipe" ? "page" : undefined}
    >
      <PlusIcon size={16} />
      Add recipe
    </a>
  );

  return (
    <>
      <header className={scrolled ? "app-header is-scrolled" : "app-header"}>
        <div className="app-header-inner">
          <a className="app-wordmark" href={hrefFor({ name: "home" })}>
            Mom’s Recipes
          </a>
          <nav className="app-links" aria-label="Main">
            {links.map((l) => (
              <a
                key={l.label}
                className="app-link"
                href={hrefFor(l.route)}
                aria-current={route.name === l.route.name ? "page" : undefined}
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="app-actions">
            {addRecipe}
            <AuthButton />
          </div>
          <Button
            ref={buttonRef}
            variant="icon"
            className="menu-button"
            aria-label="Menu"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <XIcon size={24} /> : <MenuIcon size={24} />}
          </Button>
        </div>
      </header>
      {open && (
        <div id={panelId} className="app-menu" onClick={onPanelClick}>
          <nav aria-label="Menu">
            {links.map((l) => (
              <a
                key={l.label}
                className="app-menu-link"
                href={hrefFor(l.route)}
                aria-current={route.name === l.route.name ? "page" : undefined}
              >
                {l.label}
              </a>
            ))}
          </nav>
          <div className="app-menu-actions">
            {addRecipe}
            <AuthButton />
          </div>
        </div>
      )}
    </>
  );
}
