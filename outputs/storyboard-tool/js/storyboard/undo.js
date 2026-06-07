import { state } from "../state.js";
import { elements } from "../dom/elements.js";

const MAX_HISTORY = 40;

let past = [];
let future = [];
let editDebounceTimer = null;
let editSnapshotPending = false;

function cloneFrames(frames) {
  return frames.map((frame) => ({
    ...frame,
    tags: Array.isArray(frame.tags) ? [...frame.tags] : [],
    sample: frame.sample ? [...frame.sample] : [],
  }));
}

export function pushSnapshot() {
  past.push(cloneFrames(state.frames));
  if (past.length > MAX_HISTORY) past.shift();
  future = [];
  syncUndoButtonsNow(elements);
}

function scheduleDebouncedSnapshot() {
  if (!editSnapshotPending) {
    editSnapshotPending = true;
    pushSnapshot();
  }

  if (editDebounceTimer) window.clearTimeout(editDebounceTimer);
  editDebounceTimer = window.setTimeout(() => {
    editSnapshotPending = false;
    editDebounceTimer = null;
  }, 800);
}

export function scheduleNoteSnapshot() {
  scheduleDebouncedSnapshot();
}

export function scheduleLabelSnapshot() {
  scheduleDebouncedSnapshot();
}

export function undoFrames(currentFrames = state.frames) {
  if (!past.length) return null;
  future.push(cloneFrames(currentFrames));
  const frames = past.pop();
  syncUndoButtonsNow(elements);
  return frames;
}

export function redoFrames(currentFrames = state.frames) {
  if (!future.length) return null;
  past.push(cloneFrames(currentFrames));
  const frames = future.pop();
  syncUndoButtonsNow(elements);
  return frames;
}

export function canUndo() {
  return past.length > 0;
}

export function canRedo() {
  return future.length > 0;
}

export function clearUndoHistory() {
  past = [];
  future = [];
  editSnapshotPending = false;
  if (editDebounceTimer) {
    window.clearTimeout(editDebounceTimer);
    editDebounceTimer = null;
  }
  syncUndoButtonsNow(elements);
}

export function syncUndoButtonsNow(els) {
  if (els.undoButton) els.undoButton.disabled = !canUndo();
  if (els.redoButton) els.redoButton.disabled = !canRedo();
}
