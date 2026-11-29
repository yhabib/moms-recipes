import { TagChip } from "./controls/TagChip";
import "./RecipeTags.css";
/** A row of short labels for a recipe, such as "soup" or "vegetarian". Renders nothing without tags. */
export function RecipeTags({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul className="recipe-tags" aria-label="Tags">
      {tags.map((tag) => (
        <li key={tag}>
          <TagChip size="small" className="recipe-tag">
            {tag}
          </TagChip>
        </li>
      ))}
    </ul>
  );
}
