import type { ComponentPropsWithRef } from "react";
import { CheckIcon } from "../icons";
import "./Checkbox.css";

export type CheckboxProps = Omit<ComponentPropsWithRef<"input">, "type" | "size">;

/** A native checkbox with a 22px box. Give it a label or an aria-label. */
export function Checkbox({ className, ...rest }: CheckboxProps) {
  const classes = className ? `ui-checkbox ${className}` : "ui-checkbox";
  return (
    <span className={classes}>
      <input type="checkbox" className="ui-checkbox__input" {...rest} />
      <span className="ui-checkbox__box" aria-hidden="true">
        <CheckIcon size={16} strokeWidth={2} />
      </span>
    </span>
  );
}
