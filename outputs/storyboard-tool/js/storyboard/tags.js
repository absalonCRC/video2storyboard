export const TRANSITION_TAGS = [
  "fade",
  "scroll",
  "hover",
  "modal",
  "loading",
  "navigation",
  "state change",
];

export function normalizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return tags.filter((tag) => TRANSITION_TAGS.includes(tag));
}
