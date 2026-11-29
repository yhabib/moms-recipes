import type { ReactNode } from "react";
import { RecipePhoto } from "./RecipePhoto";
import "./RecipeHero.css";

/** The top of the recipe page: a large photo with the title (and children) over it. */
export function RecipeHero({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <header className="recipe-hero">
      <RecipePhoto id={id} title={title} variant="hero" />
      <div className="recipe-hero-text">
        <h1 className="recipe-hero-title">{title}</h1>
        {children}
      </div>
    </header>
  );
}
