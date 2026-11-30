import { useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { pickDroppedFile } from "../pickDroppedFile";
import { Button, buttonClassName } from "./controls/Button";
import "./PhotoDropZone.css";

export interface PhotoDropZoneProps {
  /** id of the file input inside the zone; the form's <label htmlFor> points at it. */
  id: string;
  /** Space-separated ids for the input's aria-describedby (the form's hint and error). */
  describedBy?: string;
  /** Sets aria-invalid on the input and the invalid look on the zone. */
  invalid?: boolean;
  /** URL of the image to preview, or null for the empty zone. The caller owns and revokes it. */
  previewUrl: string | null;
  previewAlt: string;
  /** True while the caller prepares the chosen file; the zone shows "Preparing photo…" with role="status". */
  busy: boolean;
  /** Called with the file picked in the file dialog or dropped on the zone. */
  onFile: (file: File) => void;
  /** When given, a remove button shows while there is a preview or busy is true. */
  onRemove?: () => void;
  /** Text of the remove button. Defaults to "Remove photo". */
  removeLabel?: string;
}

export function PhotoDropZone({
  id,
  describedBy,
  invalid,
  previewUrl,
  previewAlt,
  busy,
  onFile,
  onRemove,
  removeLabel = "Remove photo",
}: PhotoDropZoneProps) {
  const [dragging, setDragging] = useState(false);

  function handleDrag(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    setDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = pickDroppedFile(event.dataTransfer.files);
    if (file) onFile(file);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file) onFile(file);
    input.value = "";
  }

  const classes = ["photo-drop-zone"];
  if (dragging) classes.push("photo-drop-zone-active");
  if (invalid) classes.push("photo-drop-zone-invalid");

  return (
    <div
      className={classes.join(" ")}
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        id={id}
        className="photo-drop-zone-input"
        type="file"
        accept="image/*"
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        onChange={handleChange}
      />
      {previewUrl && (
        <img className="photo-drop-zone-preview" src={previewUrl} alt={previewAlt} />
      )}
      {busy && (
        <p className="photo-drop-zone-text" role="status">
          Preparing photo…
        </p>
      )}
      {!busy && !previewUrl && (
        <>
          <p className="photo-drop-zone-text">Drag a photo here, or choose one.</p>
          <label
            className={buttonClassName({ variant: "secondary", className: "photo-drop-zone-label" })}
            htmlFor={id}
          >
            Choose a file
          </label>
        </>
      )}
      {!busy && previewUrl && (
        <label
          className={buttonClassName({ variant: "secondary", className: "photo-drop-zone-label" })}
          htmlFor={id}
        >
          Choose another photo
        </label>
      )}
      {onRemove && (previewUrl || busy) && (
        <Button variant="secondary" className="photo-drop-zone-remove" onClick={onRemove}>
          {removeLabel}
        </Button>
      )}
    </div>
  );
}
