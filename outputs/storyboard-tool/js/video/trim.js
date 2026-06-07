import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { clamp, formatTime, roundTime } from "../utils/format.js";
import { scheduleEstimate } from "../analysis/preview-estimate.js";
import { renderTrimMarkers } from "../storyboard/markers.js";
import { seekPreviewTo, readTrimRange, percentOfDuration } from "./preview.js";
import { normalizeTrimRange } from "./trim-range.js";

const trimDrag = { active: null };
let onTrimChange = () => {};

export function setTrimChangeHandler(handler) {
  onTrimChange = handler;
}

export function beginTrimThumbDrag(point, event) {
  if (!state.duration) return;
  event.preventDefault();
  event.stopPropagation();
  trimDrag.active = point;
  elements.trimStartThumb.classList.toggle("is-dragging", point === "start");
  elements.trimEndThumb.classList.toggle("is-dragging", point === "end");
  document.addEventListener("pointermove", handleTrimThumbDrag);
  document.addEventListener("pointerup", endTrimThumbDrag);
  document.addEventListener("pointercancel", endTrimThumbDrag);
  handleTrimThumbDrag(event);
}

export function handleTrimTrackPointerDown(event) {
  if (!state.duration || event.target.closest(".trim-range-thumb") || event.target.closest(".trim-range-marker")) return;
  const time = timeFromTrimPointer(event.clientX);
  const trim = readTrimRange(state.duration);
  const point = Math.abs(time - trim.start) <= Math.abs(time - trim.end) ? "start" : "end";
  if (point === "start") {
    elements.trimStartInput.value = String(time);
    updateTrimFromControl("startInput");
    return;
  }

  elements.trimEndInput.value = String(time);
  updateTrimFromControl("endInput");
}

function handleTrimThumbDrag(event) {
  if (!trimDrag.active || !state.duration) return;
  const time = timeFromTrimPointer(event.clientX);
  if (trimDrag.active === "start") {
    elements.trimStartInput.value = String(time);
    updateTrimFromControl("startInput");
    return;
  }

  elements.trimEndInput.value = String(time);
  updateTrimFromControl("endInput");
}

function endTrimThumbDrag() {
  trimDrag.active = null;
  elements.trimStartThumb.classList.remove("is-dragging");
  elements.trimEndThumb.classList.remove("is-dragging");
  document.removeEventListener("pointermove", handleTrimThumbDrag);
  document.removeEventListener("pointerup", endTrimThumbDrag);
  document.removeEventListener("pointercancel", endTrimThumbDrag);
}

function timeFromTrimPointer(clientX) {
  const rect = elements.trimRangeTrack.getBoundingClientRect();
  const ratio = rect.width ? clamp((clientX - rect.left) / rect.width, 0, 1) : 0;
  return roundTime(ratio * Math.max(0, state.duration || 0));
}

export function syncTrimThumbs() {
  const duration = Math.max(0, state.duration || 0);
  const trim = readTrimRange(duration);
  const startPercent = percentOfDuration(trim.start);
  const endPercent = percentOfDuration(trim.end);

  elements.trimStartThumb.style.left = `${startPercent}%`;
  elements.trimEndThumb.style.left = `${endPercent}%`;
  for (const thumb of [elements.trimStartThumb, elements.trimEndThumb]) {
    thumb.setAttribute("aria-valuemin", "0");
    thumb.setAttribute("aria-valuemax", String(roundTime(duration)));
  }
  elements.trimStartThumb.setAttribute("aria-valuenow", String(trim.start));
  elements.trimEndThumb.setAttribute("aria-valuenow", String(trim.end));
  renderTrimMarkers();
}

export function configureTrimRange(duration, resetValues = false) {
  const safeDuration = Math.max(0, duration || 0);
  const endValue = resetValues ? safeDuration : readTrimRange(safeDuration).end;
  const startValue = resetValues ? 0 : readTrimRange(safeDuration).start;
  const rangeMax = String(roundTime(safeDuration));

  for (const input of [elements.trimStartInput, elements.trimEndInput]) {
    input.max = rangeMax;
  }

  elements.trimStartInput.value = String(roundTime(startValue));
  elements.trimEndInput.value = String(roundTime(endValue));
  elements.trimPanel.hidden = !safeDuration;
  syncTrimThumbs();
  updateTrimSummary();
  setSelectionLabel();
  syncTrimState();
}

export function updateTrimFromControl(source) {
  const duration = Math.max(0, state.duration || 0);
  const { start, end } = normalizeTrimRange({
    start: elements.trimStartInput.value,
    end: elements.trimEndInput.value,
    duration,
    source,
  });

  elements.trimStartInput.value = String(roundTime(start));
  elements.trimEndInput.value = String(roundTime(end));
  syncTrimThumbs();
  updateTrimSummary();
  seekPreviewTo(source === "endInput" || source === "endThumb" ? end : start);
  syncTrimState();
  onTrimChange();
  scheduleEstimate();
}

function syncTrimState() {
  if (!state.duration) {
    state.trimStart = 0;
    state.trimEnd = 0;
    return;
  }

  const trim = readTrimRange(state.duration);
  state.trimStart = trim.start;
  state.trimEnd = trim.end;
}

export { readTrimRange, percentOfDuration } from "./preview.js";

function updateTrimSummary() {
  const trim = readTrimRange(state.duration);
  const length = Math.max(0, trim.end - trim.start);
  elements.trimWindow.style.left = `${percentOfDuration(trim.start)}%`;
  elements.trimWindow.style.width = `${Math.max(1, percentOfDuration(length))}%`;
  setSelectionLabel(trim);
}

export function setSelectionLabel(trim = readTrimRange(state.duration)) {
  if (!state.duration) {
    elements.selectionLabel.textContent = "segment --:--";
    return;
  }

  elements.selectionLabel.textContent = `segment ${formatTime(trim.end - trim.start)}`;
}
