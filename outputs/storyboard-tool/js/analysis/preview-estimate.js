import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { readSettings } from "./settings.js";
import { countEstimate } from "./collect.js";
import { readTrimRange } from "../video/trim.js";
import { collectAnalysisRun } from "./run.js";

let estimateToken = 0;
let debounceTimer = null;

export function cancelEstimate() {
  estimateToken += 1;
  if (debounceTimer) {
    window.clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

export function scheduleEstimate() {
  if (state.isAnalyzing) return;
  if (debounceTimer) window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => runEstimate(), 400);
}

export async function runEstimate() {
  if (!state.file || !state.objectUrl || state.isAnalyzing) {
    updateEstimateLabel(null);
    return;
  }

  const token = ++estimateToken;
  updateEstimateLabel("Estimating…");

  try {
    const settings = readSettings(elements);
    const trim = readTrimRange(state.duration);
    settings.trimStart = trim.start;
    settings.trimEnd = trim.end;

    const segmentDuration = Math.max(0, trim.end - trim.start);
    const previewEnd = Math.min(trim.end, trim.start + Math.min(10, segmentDuration));
    const previewDuration = Math.max(0, previewEnd - trim.start);

    if (previewDuration <= 0) {
      updateEstimateLabel("~0 frames estimated");
      return;
    }

    if (token !== estimateToken || state.isAnalyzing) return;

    const result = await collectAnalysisRun({
      objectUrl: state.objectUrl,
      trimStart: trim.start,
      trimEnd: previewEnd,
      settings,
      dryRun: true,
      shouldAbort: () => token !== estimateToken || state.isAnalyzing,
    });

    if (token !== estimateToken) return;

    const estimate = countEstimate(result.frames, previewDuration, segmentDuration, settings.maxFrames);
    updateEstimateLabel(`~${estimate} frames estimated`);
  } catch {
    if (token === estimateToken) updateEstimateLabel("Estimate unavailable");
  }
}

function updateEstimateLabel(text) {
  if (!elements.estimateLabel) return;
  elements.estimateLabel.textContent = text || "-";
}

export function clearEstimateLabel() {
  updateEstimateLabel(null);
}
