import { useEffect, useState } from "react";
import { backend } from "../backend";
import "./RecipePhoto.css";

type Variant = "hero" | "card";

/** The photo found for an id: an object URL, or null for "no photo" (or an error). */
type PhotoState = { id: string; url: string | null };

/** Alt text of a recipe photo: empty when decorative (a nearby title already names it). */
// eslint-disable-next-line react-refresh/only-export-components
export function photoAltText(title: string, decorative: boolean): string {
  return decorative ? "" : `Photo of ${title}`;
}

/**
 * A recipe's photo, or nothing when there is none. Pass `hasPhoto={false}` (from `RecipeSummary`) to skip the backend call.
 */
export function RecipePhoto({
  id,
  title,
  hasPhoto,
  variant,
  decorative = false,
}: {
  id: string;
  title: string;
  hasPhoto?: boolean;
  variant: Variant;
  /** True when the photo sits next to its title, so it needs no alt text. */
  decorative?: boolean;
}) {
  const [photo, setPhoto] = useState<PhotoState | null>(null);
  // The url whose image has finished loading; the image fades in then.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const shouldFetch = hasPhoto !== false;

  useEffect(() => {
    if (!shouldFetch) return;
    let cancelled = false;
    let url: string | null = null;
    backend
      .getRecipePhoto(id)
      .then((p) => {
        if (cancelled) return;
        if (p) {
          // Copy into a fresh ArrayBuffer-backed array so Blob accepts it.
          url = URL.createObjectURL(new Blob([new Uint8Array(p.data)], { type: p.contentType }));
        }
        setPhoto({ id, url });
      })
      .catch(() => {
        if (!cancelled) setPhoto({ id, url: null });
      });
    return () => {
      cancelled = true;
      if (url) {
        URL.revokeObjectURL(url);
        // Drop the revoked URL so a later effect for the same id cannot show it.
        const revoked = url;
        setPhoto((prev) => (prev?.url === revoked ? null : prev));
      }
    };
  }, [id, shouldFetch]);

  // A photo left over from a previous id counts as still loading.
  const url = shouldFetch && photo?.id === id ? photo.url : null;

  if (url) {
    const img = (
      <img
        className={`recipe-photo recipe-photo--${variant}${loadedUrl === url ? " is-loaded" : ""}`}
        src={url}
        alt={photoAltText(title, decorative)}
        onLoad={() => setLoadedUrl(url)}
      />
    );
    // The card photo sits in a clipping frame so it can grow on hover without spilling out.
    return variant === "card" ? <span className="recipe-photo-frame">{img}</span> : img;
  }
  return null;
}
