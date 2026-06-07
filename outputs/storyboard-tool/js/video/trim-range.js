import { clamp, roundTime } from "../utils/format.js";

const MIN_TRIM_GAP_SECONDS = 0.05;

export function normalizeTrimRange({ start, end, duration, source }) {
  const safeDuration = Math.max(0, duration || 0);
  const minGap = Math.min(MIN_TRIM_GAP_SECONDS, safeDuration);
  let nextStart = clamp(Number(start), 0, Math.max(0, safeDuration - minGap));
  let nextEnd = clamp(Number(end), Math.min(safeDuration, nextStart + minGap), safeDuration);

  if (source === "startInput" || source === "startThumb") {
    nextStart = Math.min(nextStart, Math.max(0, nextEnd - minGap));
  } else {
    nextEnd = Math.max(nextEnd, Math.min(safeDuration, nextStart + minGap));
  }

  return {
    start: roundTime(nextStart),
    end: roundTime(nextEnd),
  };
}

export function readTrimRangeValues(start, end, duration) {
  const safeDuration = Math.max(0, duration || 0);
  const safeStart = clamp(Number(start), 0, safeDuration);
  const safeEnd = clamp(Number(end), safeStart, safeDuration);
  return {
    start: roundTime(safeStart),
    end: roundTime(safeEnd),
  };
}

export function percentOfTrimDuration(value, duration) {
  if (!duration) return 0;
  return clamp((value / duration) * 100, 0, 100);
}
