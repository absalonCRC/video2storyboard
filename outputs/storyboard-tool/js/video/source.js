import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { formatBytes } from "../utils/format.js";
import { setStatus } from "../ui/progress.js";
import { resetFrames } from "../storyboard/frames.js";
import { configureTrimRange, setSelectionLabel } from "./trim.js";
import { clearUndoHistory } from "../storyboard/undo.js";
const MAX_VIDEO_FILE_BYTES = 2 * 1024 * 1024 * 1024;
let loadGeneration = 0;

export function loadFile(file) {
  resetFrames();
  clearUndoHistory();
  elements.trimPanel.hidden = true;

  if (file.type && !file.type.startsWith("video/")) {
    setStatus("The selected file is not a readable video.", true);
    return;
  }

  if (file.size > MAX_VIDEO_FILE_BYTES) {
    setStatus("The selected video is too large to analyze safely in the browser.", true);
    return;
  }

  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);

  state.file = file;
  state.objectUrl = URL.createObjectURL(file);
  elements.previewVideo.src = state.objectUrl;
  elements.previewVideo.hidden = false;
  elements.dropZone.hidden = true;
  elements.clearSourceButton.hidden = false;
  elements.sourceCard.classList.add("is-loaded");
  elements.analyzeButton.disabled = false;
  elements.captureFrameButton.disabled = false;
  setStatus(`${file.name} · ${formatBytes(file.size)}`);

  const generation = ++loadGeneration;
  elements.previewVideo.addEventListener(
    "loadedmetadata",
    () => {
      if (generation !== loadGeneration) return;

      state.duration = elements.previewVideo.duration || 0;
      state.videoWidth = elements.previewVideo.videoWidth || 0;
      state.videoHeight = elements.previewVideo.videoHeight || 0;
      configureTrimRange(state.duration, true);
      setSelectionLabel();
    },
    { once: true },
  );
}

export function resetApp() {
  if (state.objectUrl) URL.revokeObjectURL(state.objectUrl);
  state.file = null;
  state.objectUrl = null;
  state.duration = 0;
  state.trimStart = 0;
  state.trimEnd = 0;
  state.videoWidth = 0;
  state.videoHeight = 0;
  elements.fileInput.value = "";
  elements.previewVideo.removeAttribute("src");
  elements.previewVideo.hidden = true;
  elements.dropZone.hidden = false;
  elements.clearSourceButton.hidden = true;
  elements.sourceCard.classList.remove("is-loaded");
  elements.trimPanel.hidden = true;
  elements.selectionLabel.textContent = "segment --:--";
  elements.analyzeButton.disabled = true;
  elements.captureFrameButton.disabled = true;
  elements.progressWrap.hidden = true;
  clearUndoHistory();
  resetFrames();
  setStatus("No video loaded");
}
