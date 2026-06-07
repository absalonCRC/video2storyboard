import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { clamp } from "../utils/format.js";
import { readTrimRangeValues, percentOfTrimDuration } from "./trim-range.js";

export function percentOfDuration(value) {
  return percentOfTrimDuration(value, state.duration);
}

export function readTrimRange(duration) {
  return readTrimRangeValues(elements.trimStartInput.value, elements.trimEndInput.value, duration);
}

export function seekPreviewTo(time) {
  if (!state.duration || elements.previewVideo.hidden) return;
  elements.previewVideo.currentTime = clamp(time, 0, state.duration);
}

export async function playSelection() {
  if (!state.duration) return;
  const trim = readTrimRange(state.duration);
  state.isPlayingSelection = true;
  elements.previewVideo.currentTime = trim.start;
  await elements.previewVideo.play().catch(() => {
    state.isPlayingSelection = false;
  });
}

export function togglePlaySelection() {
  if (!state.duration) return;
  if (!elements.previewVideo.paused && state.isPlayingSelection) {
    elements.previewVideo.pause();
    state.isPlayingSelection = false;
    return;
  }
  playSelection();
}

export function stopPreviewAtTrimEnd() {
  if (!state.isPlayingSelection) return;
  const trim = readTrimRange(state.duration);
  if (elements.previewVideo.currentTime >= trim.end) {
    elements.previewVideo.pause();
    elements.previewVideo.currentTime = trim.end;
    state.isPlayingSelection = false;
  }
}
