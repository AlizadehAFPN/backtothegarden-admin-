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

export type ImageSection =
  | "recipes"
  | "higiene"
  | "mealPlans"
  | "videos"
  | "masterClasses"
  | "guiasPdf"
  | "tienda";

/**
 * Recommended aspect ratio (width:height) of each image, per section. The app
 * crops with "cover" almost everywhere, so keep what matters near the centre.
 *
 * Thumbnail: the card boxes are square, so 1:1. The exception is the Home
 * carousel card of videos and 7 Pilares (also used in Favorites), a 7:5 box
 * (about 1.4:1); their list rows are square and show the whole image, with a
 * thin grey band, rather than cropping it.
 *
 * Main: 16:9 for the banner on the item's page (shown at about 1.7:1 to 2:1)
 * and for the featured Home cards. Recipes are 4:3 because they also fill the
 * near-square Home hero (about 1.1:1), so 4:3 is the shape that loses the least
 * in both places. Meal plans are in the hero too, but their page and featured
 * card are wide, so they stay 16:9: the hero then trims the sides of the latest
 * plan, so keep what matters near the centre.
 *
 * The app always crops with "cover" (it never stretches), which is why the
 * subject should sit near the centre.
 */
export const IMAGE_RATIOS: Record<ImageSection, { thumbnail: string; main: string }> = {
  recipes: { thumbnail: "1:1", main: "4:3" },
  higiene: { thumbnail: "1:1", main: "16:9" },
  mealPlans: { thumbnail: "1:1", main: "16:9" },
  videos: { thumbnail: "7:5", main: "16:9" },
  masterClasses: { thumbnail: "7:5", main: "16:9" },
  guiasPdf: { thumbnail: "1:1", main: "16:9" },
  tienda: { thumbnail: "1:1", main: "16:9" },
};

/** Hint shown under the Thumbnail field: what it is for, then the recommended
 * ratios for this section on a line of their own. */
export function thumbnailHint(t: (key: string) => string, section: ImageSection): string {
  const { thumbnail, main } = IMAGE_RATIOS[section];
  const ratios = t("form.ratioHint").replace("{thumbnail}", thumbnail).replace("{main}", main);
  return `${t("form.thumbnailHint")}\n${ratios}`;
}
