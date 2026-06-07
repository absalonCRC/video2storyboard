export const MAX_SESSION_FRAMES = 240;
export const MAX_SESSION_JSON_BYTES = 50 * 1024 * 1024;
export const MAX_FRAME_SRC_CHARS = 2 * 1024 * 1024;

const SAFE_DATA_IMAGE_PATTERN = /^data:image\/(?:jpeg|jpg|png|webp);base64,[a-z0-9+/=\s]+$/i;

export function isSafeDataImageUrl(src) {
  if (typeof src !== "string" || !src) return false;
  if (src.length > MAX_FRAME_SRC_CHARS) return false;
  return SAFE_DATA_IMAGE_PATTERN.test(src.trim());
}

export function sanitizeFrameSrc(src) {
  return isSafeDataImageUrl(src) ? src.trim() : "";
}
