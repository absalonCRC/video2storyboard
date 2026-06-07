import { state } from "../state.js";
import { measureChangeScore, SAMPLE_WIDTH } from "../analysis/detection.js";
import { pushSnapshot, undoFrames, redoFrames } from "./undo.js";
import { normalizeTags } from "./tags.js";

export function clearStoryboardSession() {
  state.frames = [];
  state.selectedFrameId = null;
  state.selectedFrameIds = new Set();
  state.filterImportant = false;
}

export function replaceStoryboardFrames(frames) {
  state.frames = frames.map((frame) => ({
    ...frame,
    tags: normalizeTags(frame.tags),
    sample: frame.sample ? [...frame.sample] : [],
  }));
  ensureSelectedFrame();
}

export function ensureSelectedFrame() {
  if (state.frames.length && !state.frames.some((frame) => frame.id === state.selectedFrameId)) {
    state.selectedFrameId = state.frames[0]?.id || null;
  }

  if (!state.frames.length) {
    state.selectedFrameId = null;
  }

  state.selectedFrameIds.forEach((id) => {
    if (!state.frames.some((frame) => frame.id === id)) state.selectedFrameIds.delete(id);
  });
}

export function selectStoryboardFrame(frameId) {
  state.selectedFrameId = frameId;
  ensureSelectedFrame();
  return getSelectedFrame();
}

export function getSelectedFrame() {
  return state.frames.find((frame) => frame.id === state.selectedFrameId) || null;
}

export function selectAdjacentStoryboardFrame(direction) {
  if (!state.frames.length) return null;

  const currentIndex = state.frames.findIndex((frame) => frame.id === state.selectedFrameId);
  const baseIndex = currentIndex >= 0 ? currentIndex : 0;
  const nextIndex = Math.max(0, Math.min(state.frames.length - 1, baseIndex + direction));
  return selectStoryboardFrame(state.frames[nextIndex].id);
}

export function toggleImportantFrame(frame) {
  if (!frame) return false;
  pushSnapshot();
  frame.important = !frame.important;
  return true;
}

export function toggleSelectedFrameImportance() {
  return toggleImportantFrame(getSelectedFrame());
}

export function removeStoryboardFrame(frameId) {
  if (!state.frames.some((frame) => frame.id === frameId)) return false;
  pushSnapshot();
  state.frames = state.frames.filter((frame) => frame.id !== frameId);
  state.selectedFrameIds.delete(frameId);
  ensureSelectedFrame();
  return true;
}

export function collapseStoryboardFrames(sensitivity) {
  if (state.frames.length < 3) return 0;

  pushSnapshot();
  const threshold = Math.max(2, sensitivity * 0.45);
  const kept = [state.frames[0]];
  let removed = 0;

  for (let index = 1; index < state.frames.length - 1; index += 1) {
    const frame = state.frames[index];
    const previous = kept[kept.length - 1];
    const height = Math.max(1, Math.round(previous.sample.length / 4 / SAMPLE_WIDTH));
    const difference = measureChangeScore(previous.sample, frame.sample, SAMPLE_WIDTH, height);

    if (!frame.important && difference < threshold) {
      removed += 1;
      continue;
    }

    kept.push(frame);
  }

  kept.push(state.frames[state.frames.length - 1]);
  state.frames = kept;
  ensureSelectedFrame();
  return removed;
}

export function insertCapturedFrame(frame) {
  const duplicateIndex = state.frames.findIndex((candidate) => Math.abs(candidate.time - frame.time) < 0.1);
  pushSnapshot();

  if (duplicateIndex >= 0) {
    state.frames.splice(duplicateIndex, 1);
  }

  state.frames.push({ ...frame, tags: normalizeTags(frame.tags) });
  state.frames.sort((a, b) => a.time - b.time);
  state.selectedFrameId = frame.id;
  return duplicateIndex >= 0;
}

export function moveStoryboardFrame(frameId, direction) {
  const index = state.frames.findIndex((frame) => frame.id === frameId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= state.frames.length) return false;

  pushSnapshot();
  const [frame] = state.frames.splice(index, 1);
  state.frames.splice(target, 0, frame);
  state.selectedFrameId = frame.id;
  return true;
}

export function toggleFrameSelection(frameId) {
  if (state.selectedFrameIds.has(frameId)) state.selectedFrameIds.delete(frameId);
  else state.selectedFrameIds.add(frameId);
}

export function clearFrameSelection() {
  state.selectedFrameIds.clear();
}

export function selectAllFrames() {
  state.selectedFrameIds = new Set(state.frames.map((frame) => frame.id));
}

export function getSelectedFrames() {
  if (!state.selectedFrameIds.size) return [];
  return state.frames.filter((frame) => state.selectedFrameIds.has(frame.id));
}

export function removeSelectedFrames() {
  const ids = getSelectedFrames().map((frame) => frame.id);
  if (!ids.length) return 0;
  pushSnapshot();
  state.frames = state.frames.filter((frame) => !ids.includes(frame.id));
  state.selectedFrameIds.clear();
  ensureSelectedFrame();
  return ids.length;
}

export function markSelectedFramesImportant(value = true) {
  const frames = getSelectedFrames();
  if (!frames.length) return 0;
  pushSnapshot();
  frames.forEach((frame) => {
    frame.important = value;
  });
  return frames.length;
}

export function toggleFrameTag(frame, tag) {
  if (!frame) return false;
  pushSnapshot();
  frame.tags = normalizeTags(frame.tags);
  if (frame.tags.includes(tag)) frame.tags = frame.tags.filter((entry) => entry !== tag);
  else frame.tags = [...frame.tags, tag];
  return true;
}

export function updateFrameCustomLabel(frame, value) {
  if (!frame) return;
  frame.customLabel = value;
}

export function undoStoryboard() {
  const frames = undoFrames(state.frames);
  if (!frames) return false;
  state.frames = frames.map((frame) => ({ ...frame, tags: normalizeTags(frame.tags) }));
  ensureSelectedFrame();
  return true;
}

export function redoStoryboard() {
  const frames = redoFrames(state.frames);
  if (!frames) return false;
  state.frames = frames.map((frame) => ({ ...frame, tags: normalizeTags(frame.tags) }));
  ensureSelectedFrame();
  return true;
}
