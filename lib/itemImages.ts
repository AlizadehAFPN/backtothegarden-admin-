import type { DocData } from "./useCollection";

/**
 * Every item (recipe, meal plan, video, 7 Pilares class, guide, product,
 * hygiene item) carries two images:
 *
 * - `image`: the main image. Large: the Home carousel and featured cards, and
 *   the top of the item's page. It is the one every item already has.
 * - `thumbnail`: the small image on cards and lists. Optional.
 *
 * Until a thumbnail is uploaded the main image is used for it too, so older
 * items keep showing something everywhere. The mobile app applies the same
 * rule (`getThumbnail` in its helpers).
 */
export function thumbnailOf(row: DocData): string {
  for (const value of [row.thumbnail, row.image]) {
    if (typeof value === "string" && value.trim() !== "") return value.trim();
  }
  return "";
}
