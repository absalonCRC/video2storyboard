import { loadFile } from "./video/source.js";
import { analyzeVideo, cancelAnalysis } from "./analysis/analyze.js";
import { updateTrimFromControl } from "./video/trim.js";
import { buildMarkdown, buildManifest } from "./export/markdown.js";
import { buildSessionDocument, applySessionDocument, importSessionFile } from "./export/session.js";
import { buildHtmlReport } from "./export/html.js";
import { createZip } from "./export/zip.js";
import { downloadStoryboard } from "./export/png.js";
import {
  captureAtPlayhead,
  restoreFramesAfterUndo,
  getFrameTimes,
  bulkMarkImportant,
  bulkClearSelection,
} from "./storyboard/frames.js";
import { undoStoryboard, redoStoryboard } from "./storyboard/session.js";
import { toggleThemeForTest, getCurrentTheme } from "./ui/theme.js";
import { detectCapabilities } from "./ui/capabilities.js";
import { state } from "./state.js";

export function createAppScenario() {
  return {
    loadFile,
    analyzeVideo,
    cancelAnalysis,
    updateTrimFromControl,
    buildMarkdown,
    buildManifest,
    buildSessionDocument,
    applySessionDocument,
    importSessionFile,
    buildHtmlReport,
    createZip,
    downloadStoryboard,
    captureAtPlayhead,
    getFrameTimes,
    getState: () => state,
    getCapabilities: detectCapabilities,
    toggleTheme: toggleThemeForTest,
    getTheme: getCurrentTheme,
    bulkMarkImportant,
    bulkClearSelection,
    undo: () => {
      if (undoStoryboard()) restoreFramesAfterUndo();
    },
    redo: () => {
      if (redoStoryboard()) restoreFramesAfterUndo();
    },
  };
}
