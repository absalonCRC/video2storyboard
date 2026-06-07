import { roundTime } from "../utils/format.js";
import { buildCandidateTimes } from "./settings.js";

const PEAK_WINDOW_SECONDS = 0.45;
const DENSE_SAMPLE_RATE = 12;
const LIGHT_SAMPLE_RATE = 3;
const PEAK_THRESHOLD = 18;

export function buildAdaptiveCandidateTimes(trimStart, trimEnd, baseSampleRate) {
  const lightTimes = buildCandidateTimes(trimStart, trimEnd, LIGHT_SAMPLE_RATE);
  const baseTimes = buildCandidateTimes(trimStart, trimEnd, baseSampleRate);
  const merged = new Set([...lightTimes, ...baseTimes]);

  for (const time of lightTimes) {
    merged.add(roundTime(Math.max(trimStart, time - PEAK_WINDOW_SECONDS)));
    merged.add(roundTime(Math.min(trimEnd - 0.04, time + PEAK_WINDOW_SECONDS)));
  }

  return [...merged].sort((a, b) => a - b);
}

export function refineAdaptiveTimes(trimStart, trimEnd, peakTimes) {
  const merged = new Set(buildCandidateTimes(trimStart, trimEnd, LIGHT_SAMPLE_RATE));

  for (const peak of peakTimes) {
    const start = Math.max(trimStart, peak - PEAK_WINDOW_SECONDS);
    const end = Math.min(trimEnd - 0.04, peak + PEAK_WINDOW_SECONDS);
    for (const time of buildCandidateTimes(start, end, DENSE_SAMPLE_RATE)) {
      merged.add(time);
    }
  }

  return [...merged].sort((a, b) => a - b);
}

export function collectPeakTimes(decisions, threshold = PEAK_THRESHOLD) {
  return decisions
    .filter((entry) => entry.changeScore >= threshold)
    .map((entry) => entry.time);
}
