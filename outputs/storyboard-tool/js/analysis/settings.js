import { state } from "../state.js";
import { clamp, roundTime } from "../utils/format.js";

export const MAX_CANDIDATE_TIMES = 6000;

export function readSettings(elements) {
  return {
    sensitivity: clamp(Number(elements.sensitivityInput.value), 4, 40),
    sampleRate: clamp(Number(elements.sampleRateInput.value), 2, 16),
    regularInterval: clamp(Number(elements.regularInput.value), 0.25, 10),
    maxFrames: Math.round(clamp(Number(elements.maxFramesInput.value), 8, 240)),
    columns: Math.round(clamp(Number(elements.columnsInput.value), 2, 8)),
    trimStart: 0,
    trimEnd: state.duration,
  };
}

export function estimateCandidateCount(start, end, sampleRate) {
  const safeStart = Math.max(0, start || 0);
  const safeEnd = Math.max(safeStart, end || safeStart);
  return Math.ceil((safeEnd - safeStart) * sampleRate) + 1;
}

export function assertCandidateBudget(start, end, sampleRate) {
  assertCandidateCount(estimateCandidateCount(start, end, sampleRate));
}

export function assertCandidateCount(count) {
  if (count > MAX_CANDIDATE_TIMES) {
    throw new Error(
      `Segment too large for one analysis (${count} samples). Shorten the timeline or use a lower sample rate.`,
    );
  }
}

export function buildCandidateTimes(start, end, sampleRate) {
  assertCandidateBudget(start, end, sampleRate);
  const safeStart = Math.max(0, start || 0);
  const safeEnd = Math.max(safeStart, end || safeStart);
  const step = 1 / sampleRate;
  const times = [];

  for (let time = safeStart; time < safeEnd; time += step) {
    times.push(roundTime(time));
  }

  const lastTime = Math.max(safeStart, safeEnd - 0.04);
  times.push(roundTime(lastTime));
  return [...new Set(times)].sort((a, b) => a - b);
}

export function dedupeFrames(frames) {
  const seen = new Set();
  return frames.filter((frame) => {
    const key = frame.time.toFixed(2);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function enforceFrameLimit(frames, maxFrames) {
  if (frames.length <= maxFrames) return frames;

  const first = frames[0];
  const last = frames[frames.length - 1];
  const middle = frames.slice(1, -1);
  const budget = Math.max(0, maxFrames - 2);
  const important = middle.filter((frame) => frame.important);
  const regular = middle.filter((frame) => !frame.important);
  const kept = [];

  if (important.length <= budget) {
    kept.push(...important);
    const remaining = budget - important.length;
    if (remaining > 0 && regular.length) {
      const step = regular.length / remaining;
      for (let index = 0; index < remaining; index += 1) {
        kept.push(regular[Math.floor(index * step)]);
      }
    }
  } else {
    const step = important.length / budget;
    for (let index = 0; index < budget; index += 1) {
      kept.push(important[Math.floor(index * step)]);
    }
  }

  kept.sort((a, b) => a.time - b.time);
  return [first, ...kept, last];
}
