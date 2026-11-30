import type { ReactNode } from "react";
import { plateFor } from "../recipePlate";
import { RecipePhoto } from "./RecipePhoto";
import "./RecipePlates.css";
import "./RecipeHero.css";

/** The top of the recipe page: a coloured plate with the first tag, the title and children, next to the photo if there is one. */
export function RecipeHero({
  id,
  title,
  tags = [],
  children,
}: {
  id: string;
  title: string;
  tags?: readonly string[];
  children?: ReactNode;
}) {
  return (
    <header className="recipe-hero">
      <RecipePhoto id={id} title={title} variant="hero" />
      <div className={`recipe-hero-plate plate--${plateFor(id, tags)}`}>
        {tags[0] !== undefined && <span className="overline recipe-hero-overline">{tags[0]}</span>}
        <h1 className="recipe-hero-title">{title}</h1>
        {children}
      </div>
    </header>
  );
}
