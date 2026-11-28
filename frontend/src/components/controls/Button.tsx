import type { ComponentPropsWithRef } from "react";
import "./Button.css";

export type ControlSize = "small" | "default";
export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "icon";

// The class name helper lives next to Button so the two stay in sync.
// eslint-disable-next-line react-refresh/only-export-components
/** Class names of a button. Use it to give an <a> the look of a button. */
export function buttonClassName(
  options: { variant?: ButtonVariant; size?: ControlSize; className?: string } = {},
): string {
  const { variant = "secondary", size = "default", className } = options;
  const base = `ui-button ui-button--${variant} ui-button--${size}`;
  return className ? `${base} ${className}` : base;
}

export type ButtonProps = ComponentPropsWithRef<"button"> & {
  variant?: ButtonVariant;
  size?: ControlSize;
};

/** An icon button must have an aria-label. */
export function Button({ variant, size, className, type = "button", ...rest }: ButtonProps) {
  return <button type={type} className={buttonClassName({ variant, size, className })} {...rest} />;
}
