import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { readSettings } from "../analysis/settings.js";
import { buildExportSnapshot } from "./package.js";
import { normalizeTags } from "../storyboard/tags.js";
import { downloadBlob } from "../utils/binary.js";
import { setStatus } from "../ui/progress.js";
import { configureTrimRange } from "../video/trim.js";
import { replaceStoryboardFrames } from "../storyboard/session.js";
import { renderFrames, syncExportButtons } from "../storyboard/frames.js";
import { clearUndoHistory } from "../storyboard/undo.js";
import {
  isSafeDataImageUrl,
  MAX_SESSION_FRAMES,
  MAX_SESSION_JSON_BYTES,
} from "../utils/frame-src.js";

export const SESSION_VERSION = 1;

export function buildSessionDocument() {
  const snapshot = buildExportSnapshot();
  const settings = readSettings(elements);

  return {
    version: SESSION_VERSION,
    tool: "video2storyboard",
    createdAt: new Date().toISOString(),
    source: snapshot.source,
    segment: snapshot.segment,
    settings: {
      sensitivity: settings.sensitivity,
      sampleRate: settings.sampleRate,
      regularInterval: settings.regularInterval,
      maxFrames: settings.maxFrames,
      columns: settings.columns,
      adaptiveSampling: state.adaptiveSampling,
    },
    frames: state.frames.map((frame, index) => ({
      id: frame.id,
      order: index + 1,
      time: frame.time,
      timeLabel: frame.label,
      customLabel: frame.customLabel || "",
      change: frame.change,
      important: frame.important,
      note: frame.note || "",
      tags: normalizeTags(frame.tags),
      src: frame.src,
      sample: frame.sample || [],
    })),
  };
}

export function downloadSession() {
  if (!state.frames.length) return;
  try {
    const session = buildSessionDocument();
    const snapshot = buildExportSnapshot();
    downloadBlob(
      new Blob([JSON.stringify(session, null, 2)], { type: "application/json;charset=utf-8" }),
      `${snapshot.fileBase}-session.json`,
    );
    setStatus("Session export ready. Check your downloads.");
  } catch (error) {
    console.error(error);
    setStatus("Session export failed.", true);
  }
}

function validateSessionDocument(session) {
  if (!session || session.version !== SESSION_VERSION) {
    throw new Error("Unsupported or invalid session file.");
  }

  if (session.tool && session.tool !== "video2storyboard") {
    throw new Error("This session file was created by another tool.");
  }

  const frames = session.frames;
  if (!Array.isArray(frames) || !frames.length) {
    throw new Error("Session file contains no frames.");
  }

  if (frames.length > MAX_SESSION_FRAMES) {
    throw new Error(`Session file has too many frames (max ${MAX_SESSION_FRAMES}).`);
  }

  frames.forEach((entry, index) => {
    if (typeof entry.time !== "number" || !Number.isFinite(entry.time)) {
      throw new Error(`Frame ${index + 1} has an invalid timestamp.`);
    }

    if (!isSafeDataImageUrl(entry.src)) {
      throw new Error(`Frame ${index + 1} has an invalid image payload.`);
    }

    if (entry.sample && (!Array.isArray(entry.sample) || entry.sample.length > 500_000)) {
      throw new Error(`Frame ${index + 1} has an invalid analysis sample.`);
    }
  });
}

function cloneFrameFromSession(entry) {
  return {
    id: entry.id || crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
    time: entry.time,
    label: entry.timeLabel || entry.label,
    customLabel: entry.customLabel || "",
    change: entry.change || 0,
    note: entry.note || "",
    important: Boolean(entry.important),
    tags: normalizeTags(entry.tags),
    sample: Array.isArray(entry.sample) ? [...entry.sample] : [],
    src: entry.src.trim(),
  };
}

export function applySessionDocument(session) {
  validateSessionDocument(session);

  const frames = [...session.frames]
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map(cloneFrameFromSession);

  state.videoWidth = session.source?.width || state.videoWidth;
  state.videoHeight = session.source?.height || state.videoHeight;
  state.duration = session.source?.duration || state.duration;
  state.trimStart = session.segment?.start ?? 0;
  state.trimEnd = session.segment?.end ?? state.duration;
  state.adaptiveSampling = Boolean(session.settings?.adaptiveSampling);

  if (session.settings) {
    elements.sensitivityInput.value = String(session.settings.sensitivity ?? elements.sensitivityInput.value);
    elements.sensitivityValue.value = elements.sensitivityInput.value;
    elements.sampleRateInput.value = String(session.settings.sampleRate ?? elements.sampleRateInput.value);
    elements.sampleRateValue.value = elements.sampleRateInput.value;
    elements.regularInput.value = String(session.settings.regularInterval ?? elements.regularInput.value);
    elements.maxFramesInput.value = String(session.settings.maxFrames ?? elements.maxFramesInput.value);
    elements.columnsInput.value = String(session.settings.columns ?? elements.columnsInput.value);
  }

  if (elements.adaptiveSamplingInput) {
    elements.adaptiveSamplingInput.checked = state.adaptiveSampling;
  }

  if (state.duration > 0) {
    elements.trimStartInput.value = String(state.trimStart);
    elements.trimEndInput.value = String(state.trimEnd);
    configureTrimRange(state.duration, false);
    elements.trimPanel.hidden = false;
  }

  clearUndoHistory();
  replaceStoryboardFrames(frames);
  state.selectedFrameIds = new Set();
  state.filterImportant = false;
  renderFrames();
  syncExportButtons();
}

export function importSessionFile(file) {
  if (file.size > MAX_SESSION_JSON_BYTES) {
    const error = new Error("Session file is too large to import safely.");
    setStatus(error.message, true);
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const session = JSON.parse(String(reader.result));
        applySessionDocument(session);
        setStatus(`Session restored (${state.frames.length} frames).`);
        resolve(session);
      } catch (error) {
        setStatus(error.message || "Session import failed.", true);
        reject(error);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
