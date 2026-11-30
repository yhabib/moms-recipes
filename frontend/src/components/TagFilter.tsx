import { TagChip } from "./controls/TagChip";
import { HeartIcon } from "./icons";
import "./TagFilter.css";

/** What the home page shows: every recipe, the favourites or the recipes of one tag. */
export type Filter = { kind: "all" } | { kind: "favourites" } | { kind: "tag"; tag: string };

type TagFilterProps = {
  /** The tags to offer, in display order. */
  tags: string[];
  /** The current selection. */
  selected: Filter;
  /** Whether to offer the Favourites chip; only true when signed in. */
  showFavourites: boolean;
  /** Called with the new selection. */
  onChange: (filter: Filter) => void;
};

/**
 * One line of toggle chips: All, Favourites (when signed in), then each tag.
 * Clicking the selected tag again goes back to All.
 */
export function TagFilter({ tags, selected, showFavourites, onChange }: TagFilterProps) {
  const all: Filter = { kind: "all" };
  return (
    <div className="tag-filter" role="group" aria-label="Filter recipes">
      <TagChip pressed={selected.kind === "all"} onClick={() => onChange(all)}>
        All
      </TagChip>
      {showFavourites && (
        <TagChip
          pressed={selected.kind === "favourites"}
          onClick={() => onChange(selected.kind === "favourites" ? all : { kind: "favourites" })}
        >
          <HeartIcon size={14} className="tag-filter-icon" />
          Favourites
        </TagChip>
      )}
      {tags.map((tag) => {
        const pressed = selected.kind === "tag" && selected.tag === tag;
        return (
          <TagChip key={tag} pressed={pressed} onClick={() => onChange(pressed ? all : { kind: "tag", tag })}>
            {tag}
          </TagChip>
        );
      })}
    </div>
  );
}
