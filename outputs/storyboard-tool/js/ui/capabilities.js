export function detectCapabilities() {
  return {
    clipboardImage: Boolean(navigator.clipboard?.write && window.ClipboardItem),
    worker: typeof Worker !== "undefined",
    mediaRecorder: typeof MediaRecorder !== "undefined",
    blobDownload: typeof Blob !== "undefined" && typeof URL.createObjectURL === "function",
  };
}

export function formatCapabilityWarnings() {
  const caps = detectCapabilities();
  const warnings = [];
  if (!caps.clipboardImage) warnings.push("Image copy to clipboard is not supported in this browser.");
  if (!caps.worker) warnings.push("Background analysis worker is unavailable; analysis may be slower.");
  if (!caps.mediaRecorder) warnings.push("MediaRecorder is unavailable (synthetic test videos may fail).");
  return warnings;
}
