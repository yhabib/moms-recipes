import { useId } from "react";
import { TextInput } from "./controls/TextInput";
import { SearchIcon } from "./icons";
import "./RecipeSearch.css";
/** The longest query the backend's `searchRecipes` accepts. */
const MAX_SEARCH_LENGTH = 100;

type RecipeSearchProps = {
  /** The current query text. */
  value: string;
  /** Called with the new query text whenever it changes. */
  onChange: (query: string) => void;
};

/** A search box that filters the recipes by name or ingredient. */
export function RecipeSearch({ value, onChange }: RecipeSearchProps) {
  const inputId = useId();
  return (
    <div className="recipe-search" role="search">
      <label htmlFor={inputId} className="visually-hidden">
        Search recipes by name or ingredient
      </label>
      <SearchIcon size={18} className="recipe-search-icon" />
      <TextInput
        id={inputId}
        type="search"
        placeholder="Search by name or ingredient"
        maxLength={MAX_SEARCH_LENGTH}
        autoComplete="off"
        spellCheck={false}
        value={value}
        // Also fires with "" when the browser's clear button is used.
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value !== "") {
            e.preventDefault();
            onChange("");
          }
        }}
      />
    </div>
  );
}
