import type { ReactNode } from "react";
import type { Difficulty } from "../backend/api/backend";
import { formatMinutes } from "../formatMinutes";
import { difficultyLabel } from "./RecipeFacts";
import { RecipeTags } from "./RecipeTags";
import "./RecipeMeta.css";

/**
 * The Time item: the total with a "Prep 10 min · Cook 40 min" detail when both
 * times are given, or the single time with a "Prep" / "Cook" detail.
 * Returns null when neither is given.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function timeSummary(
  prepMinutes?: number,
  cookMinutes?: number,
): { value: string; detail: string } | null {
  if (prepMinutes !== undefined && cookMinutes !== undefined) {
    return {
      value: formatMinutes(prepMinutes + cookMinutes),
      detail: `Prep ${formatMinutes(prepMinutes)} · Cook ${formatMinutes(cookMinutes)}`,
    };
  }
  if (prepMinutes !== undefined) return { value: formatMinutes(prepMinutes), detail: "Prep" };
  if (cookMinutes !== undefined) return { value: formatMinutes(cookMinutes), detail: "Cook" };
  return null;
}

/** One row with a recipe's time, servings, difficulty and tags. Renders nothing when none is given. */
export function RecipeMeta({
  prepMinutes,
  cookMinutes,
  difficulty,
  tags,
  servings,
}: {
  prepMinutes?: bigint;
  cookMinutes?: bigint;
  difficulty?: Difficulty;
  tags: string[];
  servings?: ReactNode;
}) {
  const time = timeSummary(
    prepMinutes === undefined ? undefined : Number(prepMinutes),
    cookMinutes === undefined ? undefined : Number(cookMinutes),
  );
  const items: { key: string; label: string; value: ReactNode }[] = [];
  if (time !== null) {
    items.push({
      key: "time",
      label: "Time",
      value: (
        <>
          {time.value}
          <span className="recipe-meta-row-detail">{time.detail}</span>
        </>
      ),
    });
  }
  if (servings !== null && servings !== undefined) {
    items.push({ key: "servings", label: "Servings", value: servings });
  }
  if (difficulty !== undefined) {
    items.push({ key: "difficulty", label: "Difficulty", value: difficultyLabel(difficulty) });
  }
  if (tags.length > 0) {
    items.push({ key: "tags", label: "Tags", value: <RecipeTags tags={tags} /> });
  }
  if (items.length === 0) return null;

  return (
    <dl className="recipe-meta-row">
      {items.map((item) => (
        <div key={item.key} className="recipe-meta-row-item">
          <dt className="recipe-meta-row-label">{item.label}</dt>
          <dd className="recipe-meta-row-value">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
