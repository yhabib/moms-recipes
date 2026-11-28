/** The first image among the dropped files, else the first file, else null. */
export function pickDroppedFile<T extends { type: string }>(
  files: ArrayLike<T> | null | undefined,
): T | null {
  if (!files || files.length === 0) return null;
  for (let i = 0; i < files.length; i++) {
    if (files[i].type.startsWith("image/")) return files[i];
  }
  return files[0];
}
