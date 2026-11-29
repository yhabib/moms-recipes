import type { ComponentPropsWithRef } from "react";
import type { ControlSize } from "./Button";
import "./TextField.css";

/** Class names of a text field. Use it on a <select>. */
// eslint-disable-next-line react-refresh/only-export-components
export function inputClassName(options: { size?: ControlSize; className?: string } = {}): string {
  const { size = "default", className } = options;
  const base = `ui-input ui-input--${size}`;
  return className ? `${base} ${className}` : base;
}

export type TextInputProps = Omit<ComponentPropsWithRef<"input">, "size"> & {
  size?: ControlSize;
};

export function TextInput({ size, className, type = "text", ...rest }: TextInputProps) {
  return <input type={type} className={inputClassName({ size, className })} {...rest} />;
}
