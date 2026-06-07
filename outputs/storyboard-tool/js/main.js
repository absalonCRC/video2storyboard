import { elements } from "./dom/elements.js";
import { state } from "./state.js";
import { loadFile, resetApp } from "./video/source.js";
import { playSelection, stopPreviewAtTrimEnd } from "./video/preview.js";
import {
  beginTrimThumbDrag,
  handleTrimTrackPointerDown,
  updateTrimFromControl,
  configureTrimRange,
  setTrimChangeHandler,
} from "./video/trim.js";
import { analyzeVideo, cancelAnalysis } from "./analysis/analyze.js";
import { PRESETS, applyPresetToElements, detectActivePreset } from "./analysis/presets.js";
import { scheduleEstimate } from "./analysis/preview-estimate.js";
import {
  collapseSimilarFrames,
  captureAtPlayhead,
  restoreFramesAfterUndo,
  renderFrames,
  resetFrames,
  bulkClearSelection,
  bulkDeleteSelected,
  bulkMarkImportant,
  initComparisonSlider,
  exportSelectedOnly,
  clearExportSelectedOnly,
} from "./storyboard/frames.js";
import { undoStoryboard, redoStoryboard } from "./storyboard/session.js";
import { downloadStoryboard } from "./export/png.js";
import { downloadMarkdown, downloadJson, buildMarkdown, buildManifest } from "./export/markdown.js";
import { downloadZip, createZip } from "./export/zip.js";
import { downloadHtmlReport } from "./export/html.js";
import { downloadSession, importSessionFile } from "./export/session.js";
import { initKeyboard, syncKeyboardHintVisibility } from "./keyboard.js";
import { setStatus } from "./ui/progress.js";
import { initTheme } from "./ui/theme.js";
import { formatCapabilityWarnings } from "./ui/capabilities.js";
import { createAppScenario } from "./app-scenario.js";

function bindEvents() {
  setTrimChangeHandler(resetFrames);

  elements.sensitivityInput.addEventListener("input", () => {
    elements.sensitivityValue.value = elements.sensitivityInput.value;
    updatePresetSelection();
    scheduleEstimate();
  });

  elements.sampleRateInput.addEventListener("input", () => {
    elements.sampleRateValue.value = elements.sampleRateInput.value;
    updatePresetSelection();
    scheduleEstimate();
  });

  elements.regularInput.addEventListener("input", () => {
    updatePresetSelection();
    scheduleEstimate();
  });

  elements.maxFramesInput.addEventListener("input", () => {
    updatePresetSelection();
    scheduleEstimate();
  });

  elements.adaptiveSamplingInput?.addEventListener("change", () => {
    state.adaptiveSampling = elements.adaptiveSamplingInput.checked;
  });

  elements.fileInput.addEventListener("change", (event) => {
    const [file] = event.target.files;
    if (file) loadFile(file);
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    elements.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropZone.classList.add("drag-over");
    });
  });

  ["dragleave", "drop"].forEach((eventName) => {
    elements.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      elements.dropZone.classList.remove("drag-over");
    });
  });

  elements.dropZone.addEventListener("drop", (event) => {
    const [file] = event.dataTransfer.files;
    if (file) loadFile(file);
  });

  elements.analyzeButton.addEventListener("click", analyzeVideo);
  elements.cancelAnalysisButton?.addEventListener("click", cancelAnalysis);
  elements.downloadButton.addEventListener("click", () => {
    clearExportSelectedOnly();
    downloadStoryboard();
  });
  elements.markdownButton.addEventListener("click", () => {
    clearExportSelectedOnly();
    downloadMarkdown();
  });
  elements.jsonButton?.addEventListener("click", () => {
    clearExportSelectedOnly();
    downloadJson();
  });
  elements.htmlButton?.addEventListener("click", () => {
    clearExportSelectedOnly();
    downloadHtmlReport();
  });
  elements.zipButton.addEventListener("click", () => {
    clearExportSelectedOnly();
    downloadZip();
  });
  elements.sessionExportButton?.addEventListener("click", downloadSession);
  elements.sessionImportButton?.addEventListener("click", () => elements.sessionImportInput?.click());
  elements.sessionImportInput?.addEventListener("change", (event) => {
    const [file] = event.target.files;
    if (file) importSessionFile(file).finally(() => {
      event.target.value = "";
    });
  });
  elements.collapseButton.addEventListener("click", collapseSimilarFrames);
  elements.resetButton.addEventListener("click", resetApp);
  elements.clearSourceButton.addEventListener("click", resetApp);
  elements.captureFrameButton.addEventListener("click", () => captureAtPlayhead());
  elements.trimStartThumb.addEventListener("pointerdown", (event) => beginTrimThumbDrag("start", event));
  elements.trimEndThumb.addEventListener("pointerdown", (event) => beginTrimThumbDrag("end", event));
  elements.trimRangeTrack.addEventListener("pointerdown", handleTrimTrackPointerDown);
  elements.trimStartInput.addEventListener("input", () => updateTrimFromControl("startInput"));
  elements.trimEndInput.addEventListener("input", () => updateTrimFromControl("endInput"));
  elements.playSelectionButton.addEventListener("click", playSelection);
  elements.fullRangeButton.addEventListener("click", () => {
    configureTrimRange(state.duration, true);
    renderFrames();
  });
  elements.previewVideo.addEventListener("timeupdate", stopPreviewAtTrimEnd);

  elements.undoButton.addEventListener("click", () => {
    if (undoStoryboard()) restoreFramesAfterUndo();
  });

  elements.redoButton.addEventListener("click", () => {
    if (redoStoryboard()) restoreFramesAfterUndo();
  });

  elements.filterImportantButton?.addEventListener("click", () => {
    state.filterImportant = !state.filterImportant;
    renderFrames();
  });

  elements.gridZoomInput?.addEventListener("input", () => {
    elements.framesGrid.style.gridTemplateColumns = `repeat(auto-fill, minmax(${elements.gridZoomInput.value}px, 1fr))`;
  });

  elements.bulkMarkButton?.addEventListener("click", () => bulkMarkImportant(true));
  elements.bulkUnmarkButton?.addEventListener("click", () => bulkMarkImportant(false));
  elements.bulkDeleteButton?.addEventListener("click", bulkDeleteSelected);
  elements.bulkClearButton?.addEventListener("click", bulkClearSelection);
  elements.exportSelectedButton?.addEventListener("click", () => {
    exportSelectedOnly();
    downloadZip().finally(clearExportSelectedOnly);
  });

  initPresetButtons();
  initComparisonSlider();
  initKeyboard();
  syncKeyboardHintVisibility();
  initTheme(document.querySelector("#themeToggle"));

  const warnings = formatCapabilityWarnings();
  setStatus(warnings.length ? `${warnings[0]} Load a video to begin.` : "No video loaded");
}

function initPresetButtons() {
  if (!elements.presetGroup) return;

  PRESETS.forEach((preset) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset-chip";
    button.dataset.presetId = preset.id;
    button.textContent = preset.label;
    button.addEventListener("click", () => {
      applyPresetToElements(elements, preset);
      updatePresetSelection();
      scheduleEstimate();
    });
    elements.presetGroup.append(button);
  });

  updatePresetSelection();
}

function updatePresetSelection() {
  if (!elements.presetGroup) return;
  const active = detectActivePreset(elements);
  elements.presetGroup.querySelectorAll(".preset-chip").forEach((chip) => {
    chip.classList.toggle("is-active", chip.dataset.presetId === active);
  });
}

bindEvents();

const appScenario = createAppScenario();
window.appScenario = appScenario;
Object.assign(window, appScenario);

export {
  loadFile,
  analyzeVideo,
  updateTrimFromControl,
  buildMarkdown,
  buildManifest,
  createZip,
  downloadStoryboard,
  captureAtPlayhead,
};
