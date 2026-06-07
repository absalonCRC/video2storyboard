import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { readSettings, enforceFrameLimit } from "../analysis/settings.js";
import { readTrimRange } from "../video/trim.js";
import { renderFrames, resetFrames, syncExportButtons } from "../storyboard/frames.js";
import { formatBytes } from "../utils/format.js";
import { setProgress, setStatus } from "../ui/progress.js";
import { cancelEstimate, scheduleEstimate } from "../analysis/preview-estimate.js";
import { clearUndoHistory } from "../storyboard/undo.js";
import { collectAnalysisRun } from "./run.js";
import { replaceStoryboardFrames } from "../storyboard/session.js";

export function cancelAnalysis() {
  if (!state.isAnalyzing) return;
  state.analysisAbortRequested = true;
  setStatus("Cancelling analysis…");
}

export async function analyzeVideo() {
  if (!state.file || state.isAnalyzing) return;

  cancelEstimate();
  state.isAnalyzing = true;
  state.analysisAbortRequested = false;
  elements.analyzeButton.disabled = true;
  if (elements.cancelAnalysisButton) elements.cancelAnalysisButton.hidden = false;
  elements.downloadButton.disabled = true;
  elements.progressWrap.hidden = false;
  elements.progressWrap.classList.add("is-running");
  resetFrames();
  clearUndoHistory();

  try {
    const settings = readSettings(elements);
    const trim = readTrimRange(state.duration);
    settings.trimStart = trim.start;
    settings.trimEnd = trim.end;
    state.trimStart = trim.start;
    state.trimEnd = trim.end;
    state.adaptiveSampling = Boolean(elements.adaptiveSamplingInput?.checked);

    const result = await collectAnalysisRun({
      objectUrl: state.objectUrl,
      trimStart: settings.trimStart,
      trimEnd: settings.trimEnd,
      settings,
      adaptiveSampling: state.adaptiveSampling,
      onProgress: (value, label) => setProgress(value, label),
      shouldAbort: () => state.analysisAbortRequested,
    });

    if (state.analysisAbortRequested || result.aborted) {
      setStatus("Analysis cancelled.");
      return;
    }

    state.duration = result.duration;
    state.videoWidth = result.videoWidth;
    state.videoHeight = result.videoHeight;
    replaceStoryboardFrames(enforceFrameLimit(result.frames, settings.maxFrames));

    renderFrames();
    syncExportButtons();
    setStatus(`${state.file.name} · ${formatBytes(state.file.size)}`);
  } catch (error) {
    console.error(error);
    setStatus(error.message || "This video could not be analyzed.", true);
  } finally {
    state.isAnalyzing = false;
    state.analysisAbortRequested = false;
    elements.progressWrap?.classList.remove("is-running");
    if (elements.cancelAnalysisButton) elements.cancelAnalysisButton.hidden = true;
    elements.analyzeButton.disabled = !state.file;
    setProgress(100, "Done");
    scheduleEstimate();
  }
}
