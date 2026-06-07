import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { measureChangeScore, SAMPLE_WIDTH } from "../analysis/detection.js";
import { captureFrame, readDiffSample } from "../analysis/collect.js";
import { seekPreviewTo } from "../video/preview.js";
import { renderTrimMarkers, setSelectFrameHandler } from "./markers.js";
import { scheduleNoteSnapshot, scheduleLabelSnapshot, syncUndoButtonsNow } from "./undo.js";
import { flashStatus, setProgress } from "../ui/progress.js";
import { roundTime } from "../utils/format.js";
import { dataUrlToBlob } from "../utils/binary.js";
import { TRANSITION_TAGS } from "./tags.js";
import { detectCapabilities } from "../ui/capabilities.js";
import {
  clearStoryboardSession,
  collapseStoryboardFrames,
  ensureSelectedFrame,
  getSelectedFrame,
  getSelectedFrames,
  insertCapturedFrame,
  markSelectedFramesImportant,
  moveStoryboardFrame,
  removeSelectedFrames,
  removeStoryboardFrame,
  selectAdjacentStoryboardFrame,
  selectAllFrames,
  selectStoryboardFrame,
  clearFrameSelection,
  toggleFrameSelection,
  toggleFrameTag,
  toggleImportantFrame,
  toggleSelectedFrameImportance,
} from "./session.js";

export function resetFrames() {
  clearStoryboardSession();
  elements.framesGrid.innerHTML = "";
  elements.emptyState.hidden = false;
  elements.comparisonPanel.hidden = true;
  syncBulkBar();
  syncExportButtons();
  setProgress(0, "0%");
  renderTrimMarkers();
}

export function syncExportButtons() {
  const disabled = state.frames.length === 0;
  elements.downloadButton.disabled = disabled;
  elements.markdownButton.disabled = disabled;
  elements.zipButton.disabled = disabled;
  if (elements.jsonButton) elements.jsonButton.disabled = disabled;
  if (elements.htmlButton) elements.htmlButton.disabled = disabled;
  if (elements.sessionExportButton) elements.sessionExportButton.disabled = disabled;
  elements.collapseButton.disabled = state.frames.length < 3;
  elements.captureFrameButton.disabled = !state.file;
  if (elements.filterImportantButton) {
    elements.filterImportantButton.disabled = disabled;
    elements.filterImportantButton.classList.toggle("is-active", state.filterImportant);
  }
  if (elements.exportSelectedButton) {
    elements.exportSelectedButton.disabled = state.selectedFrameIds.size === 0;
  }
  syncUndoButtonsNow(elements);
  syncBulkBar();
}

function syncBulkBar() {
  if (!elements.bulkBar) return;
  const count = state.selectedFrameIds.size;
  elements.bulkBar.hidden = count === 0;
  if (elements.bulkSelectionCount) {
    elements.bulkSelectionCount.textContent = `${count} selected`;
  }
}

function applyGridZoom() {
  const zoom = Number(elements.gridZoomInput?.value) || 180;
  elements.framesGrid.style.gridTemplateColumns = `repeat(auto-fill, minmax(${zoom}px, 1fr))`;
}

function getVisibleFrames() {
  return state.filterImportant ? state.frames.filter((frame) => frame.important) : state.frames;
}

async function copyFrameToClipboard(frame) {
  const caps = detectCapabilities();
  if (!caps.clipboardImage) {
    flashStatus("Clipboard image copy is not supported in this browser.", true);
    return;
  }

  try {
    const blob = dataUrlToBlob(frame.src);
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    flashStatus("Image copied.");
  } catch (error) {
    console.error(error);
    flashStatus("Clipboard copy failed.", true);
  }
}

function renderTagChips(frame, container) {
  const row = document.createElement("div");
  row.className = "frame-tags";
  TRANSITION_TAGS.forEach((tag) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "tag-chip";
    chip.textContent = tag;
    if (frame.tags?.includes(tag)) chip.classList.add("is-active");
    chip.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleFrameTag(frame, tag);
      renderFrames();
    });
    row.append(chip);
  });
  container.append(row);
}

export function renderFrames() {
  elements.framesGrid.innerHTML = "";
  const visibleFrames = getVisibleFrames();
  elements.emptyState.hidden = visibleFrames.length > 0;
  elements.comparisonPanel.hidden = state.frames.length < 2;

  const ratio = state.videoWidth && state.videoHeight ? `${state.videoWidth} / ${state.videoHeight}` : "16 / 9";
  elements.framesGrid.style.setProperty("--frame-ratio", ratio);
  applyGridZoom();

  const fragment = document.createDocumentFragment();
  visibleFrames.forEach((frame, index) => {
    const realIndex = state.frames.findIndex((entry) => entry.id === frame.id);
    const card = document.createElement("article");
    card.className = "frame-card";
    card.dataset.frameId = frame.id;
    if (frame.id === state.selectedFrameId) card.classList.add("selected");
    if (frame.important) card.classList.add("important");
    if (state.selectedFrameIds.has(frame.id)) card.classList.add("is-checked");

    const selectBox = document.createElement("label");
    selectBox.className = "frame-select";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = state.selectedFrameIds.has(frame.id);
    checkbox.addEventListener("click", (event) => event.stopPropagation());
    checkbox.addEventListener("change", () => {
      toggleFrameSelection(frame.id);
      renderFrames();
    });
    selectBox.append(checkbox);

    const image = document.createElement("img");
    image.src = frame.src;
    image.alt = `Frame ${index + 1} at ${frame.customLabel || frame.label}`;

    const meta = document.createElement("div");
    meta.className = "frame-meta";

    const labelWrap = document.createElement("div");
    labelWrap.className = "frame-label-wrap";

    const indexLabel = document.createElement("span");
    indexLabel.className = "frame-index";
    indexLabel.textContent = `#${String(index + 1).padStart(2, "0")} · `;

    const labelInput = document.createElement("input");
    labelInput.className = "frame-label-input";
    labelInput.type = "text";
    labelInput.value = frame.customLabel || "";
    labelInput.placeholder = frame.label;
    labelInput.addEventListener("click", (event) => event.stopPropagation());
    labelInput.addEventListener("focus", () => scheduleLabelSnapshot());
    labelInput.addEventListener("input", () => {
      frame.customLabel = labelInput.value;
    });

    labelWrap.append(indexLabel, labelInput);

    const changeBar = document.createElement("span");
    changeBar.className = "change-bar";
    changeBar.style.setProperty("--d", String(Math.min(100, (frame.change / 2.55) | 0)));
    changeBar.textContent = `Δ ${frame.change}`;

    meta.append(labelWrap, changeBar);
    renderTagChips(frame, meta);

    const tools = document.createElement("div");
    tools.className = "frame-tools";

    const upButton = document.createElement("button");
    upButton.type = "button";
    upButton.textContent = "Up";
    upButton.disabled = realIndex <= 0;
    upButton.addEventListener("click", (event) => {
      event.stopPropagation();
      if (moveStoryboardFrame(frame.id, -1)) renderFrames();
    });

    const downButton = document.createElement("button");
    downButton.type = "button";
    downButton.textContent = "Down";
    downButton.disabled = realIndex >= state.frames.length - 1;
    downButton.addEventListener("click", (event) => {
      event.stopPropagation();
      if (moveStoryboardFrame(frame.id, 1)) renderFrames();
    });

    const importantButton = document.createElement("button");
    importantButton.type = "button";
    importantButton.dataset.action = "toggle-important";
    importantButton.textContent = frame.important ? "Important" : "Mark";
    importantButton.addEventListener("click", (event) => {
      event.stopPropagation();
      toggleImportantFrame(frame);
      renderFrames();
    });

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.textContent = "Copy";
    copyButton.addEventListener("click", (event) => {
      event.stopPropagation();
      copyFrameToClipboard(frame);
    });

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.dataset.action = "remove";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", (event) => {
      event.stopPropagation();
      removeFrame(frame.id);
    });

    tools.append(upButton, downButton, importantButton, copyButton, removeButton);

    const note = document.createElement("textarea");
    note.className = "frame-note";
    note.placeholder = "Add implementation notes for this frame…";
    note.value = frame.note;
    note.addEventListener("click", (event) => event.stopPropagation());
    note.addEventListener("focus", () => scheduleNoteSnapshot());
    note.addEventListener("input", () => {
      frame.note = note.value;
    });

    card.addEventListener("click", () => selectFrame(frame.id));
    card.append(selectBox, image, meta, tools, note);
    fragment.append(card);
  });

  elements.framesGrid.append(fragment);
  ensureSelectedFrame();
  updateComparison();
  syncExportButtons();
  renderTrimMarkers();
}

export function collapseSimilarFrames() {
  if (state.frames.length < 3) return;
  const removed = collapseStoryboardFrames(Number(elements.sensitivityInput.value));
  renderFrames();
  flashStatus(`Grouped similar frames: removed ${removed}.`);
}

export function removeFrame(frameId) {
  removeStoryboardFrame(frameId);
  renderFrames();
}

export function selectFrame(frameId) {
  const frame = selectStoryboardFrame(frameId);
  if (frame) seekPreviewTo(frame.time);
  renderFrames();
}

setSelectFrameHandler(selectFrame);

export function selectAdjacentFrame(direction) {
  const frame = selectAdjacentStoryboardFrame(direction);
  if (frame) selectFrame(frame.id);
}

export function toggleImportantSelected() {
  if (!toggleSelectedFrameImportance()) return;
  renderFrames();
}

export function removeSelectedFrame() {
  if (!state.selectedFrameId) return;
  removeFrame(state.selectedFrameId);
}

export function bulkDeleteSelected() {
  const removed = removeSelectedFrames();
  if (!removed) return;
  renderFrames();
  flashStatus(`Removed ${removed} frame${removed === 1 ? "" : "s"}.`);
}

export function bulkMarkImportant(value = true) {
  const count = markSelectedFramesImportant(value);
  if (!count) return;
  renderFrames();
  flashStatus(`${value ? "Marked" : "Unmarked"} ${count} frame${count === 1 ? "" : "s"}.`);
}

export function bulkSelectAll() {
  selectAllFrames();
  renderFrames();
}

export function bulkClearSelection() {
  clearFrameSelection();
  renderFrames();
}

export function exportSelectedOnly() {
  if (!state.selectedFrameIds.size) return;
  state.exportSelectedOnly = true;
}

export function clearExportSelectedOnly() {
  state.exportSelectedOnly = false;
}

function updateComparison() {
  const selectedIndex = state.frames.findIndex((frame) => frame.id === state.selectedFrameId);
  if (selectedIndex < 0 || state.frames.length < 2) {
    elements.comparisonPanel.hidden = true;
    return;
  }

  const beforeIndex = Math.max(0, selectedIndex - 1);
  const before = state.frames[beforeIndex];
  const after = state.frames[selectedIndex];
  elements.comparisonPanel.hidden = false;
  elements.compareBefore.src = before.src;
  elements.compareAfter.src = after.src;
  elements.compareBeforeLabel.textContent =
    beforeIndex === selectedIndex ? "Selected" : `Previous · ${before.customLabel || before.label}`;
  elements.compareAfterLabel.textContent = `Current · ${after.customLabel || after.label}`;
  elements.comparisonLabel.textContent = `#${String(selectedIndex + 1).padStart(2, "0")} at ${after.customLabel || after.label}`;

  if (elements.compareSlider) {
    const ratio = Number(elements.compareSlider.value) / 100;
    elements.compareAfter.style.clipPath = `inset(0 ${100 - ratio * 100}% 0 0)`;
  }
}

export function initComparisonSlider() {
  if (!elements.compareSlider) return;
  elements.compareSlider.addEventListener("input", updateComparison);
}

export async function captureAtPlayhead() {
  if (!state.file || !state.objectUrl || elements.previewVideo.hidden) return;

  const trimStart = Number(elements.trimStartInput.value) || 0;
  const trimEnd = Number(elements.trimEndInput.value) || state.duration;
  let time = roundTime(elements.previewVideo.currentTime);
  time = Math.max(trimStart, Math.min(trimEnd, time));

  const video = elements.previewVideo;
  if (video.readyState < 2) {
    await Promise.race([
      new Promise((resolve) => video.addEventListener("loadeddata", resolve, { once: true })),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }

  const sample = readDiffSample(video);
  const width = SAMPLE_WIDTH;
  const height = Math.max(1, Math.round(sample.length / 4 / width));
  const neighbor = state.frames.find((frame) => frame.time <= time);
  const changeScore = neighbor?.sample ? measureChangeScore(neighbor.sample, sample, width, height) : 255;

  const frame = captureFrame(video, time, changeScore, sample);
  const replaced = insertCapturedFrame(frame);
  renderFrames();
  flashStatus(replaced ? "Frame replaced." : "Frame captured.");
}

export function restoreFramesAfterUndo() {
  ensureSelectedFrame();
  renderFrames();
}

export function getFrameTimes() {
  return state.frames.map((frame) => frame.time);
}
