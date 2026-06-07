import { state } from "../state.js";
import { readTrimRange } from "../video/preview.js";
import { safeTime, formatTime, roundTime, filenameBase } from "../utils/format.js";
import { normalizeTags } from "../storyboard/tags.js";

export function buildFrameFileName(frame, index) {
  return `frame-${String(index + 1).padStart(3, "0")}-${safeTime(frame.time)}.jpg`;
}

export function getExportFrames() {
  const selected = state.exportSelectedOnly
    ? state.frames.filter((frame) => state.selectedFrameIds.has(frame.id))
    : state.frames;
  return selected;
}

export function buildExportSnapshot() {
  const frames = getExportFrames();
  const trim = readTrimRange(state.duration);
  return {
    fileBase: filenameBase(state.file?.name || "video"),
    source: {
      fileName: state.file?.name || "video",
      fileSize: state.file?.size || 0,
      duration: roundTime(state.duration),
      durationLabel: formatTime(state.duration),
      width: state.videoWidth,
      height: state.videoHeight,
    },
    segment: {
      start: trim.start,
      startLabel: formatTime(trim.start),
      end: trim.end,
      endLabel: formatTime(trim.end),
      duration: roundTime(trim.end - trim.start),
      durationLabel: formatTime(trim.end - trim.start),
    },
    frames: frames.map((frame, index) => ({
      ...frame,
      tags: normalizeTags(frame.tags),
      label: frame.customLabel || frame.label,
      index: index + 1,
      indexLabel: `Frame ${String(index + 1).padStart(3, "0")}`,
      fileName: buildFrameFileName(frame, index),
    })),
  };
}
