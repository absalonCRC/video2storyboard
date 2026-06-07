export const SAMPLE_WIDTH = 96;

export function measureRgbDiff(previous, current) {
  let total = 0;
  const pixelCount = current.length / 4;

  for (let index = 0; index < current.length; index += 4) {
    total += Math.abs(current[index] - previous[index]);
    total += Math.abs(current[index + 1] - previous[index + 1]);
    total += Math.abs(current[index + 2] - previous[index + 2]);
  }

  return total / (pixelCount * 3);
}

export function measureLuminanceDiff(previous, current) {
  const bins = 16;
  const prevHist = new Float32Array(bins);
  const currHist = new Float32Array(bins);
  const pixelCount = current.length / 4;

  for (let index = 0; index < current.length; index += 4) {
    const prevLum = 0.299 * previous[index] + 0.587 * previous[index + 1] + 0.114 * previous[index + 2];
    const currLum = 0.299 * current[index] + 0.587 * current[index + 1] + 0.114 * current[index + 2];
    prevHist[Math.min(bins - 1, Math.floor((prevLum / 255) * bins))] += 1;
    currHist[Math.min(bins - 1, Math.floor((currLum / 255) * bins))] += 1;
  }

  let distance = 0;
  for (let bin = 0; bin < bins; bin += 1) {
    distance += Math.abs(prevHist[bin] - currHist[bin]);
  }

  return (distance / pixelCount) * 255;
}

export function measureStructuralDiff(previous, current, width, height) {
  const grid = 8;
  const cellW = width / grid;
  const cellH = height / grid;
  let total = 0;

  for (let gy = 0; gy < grid; gy += 1) {
    for (let gx = 0; gx < grid; gx += 1) {
      const cx = Math.min(width - 1, Math.floor((gx + 0.5) * cellW));
      const cy = Math.min(height - 1, Math.floor((gy + 0.5) * cellH));
      const index = (cy * width + cx) * 4;
      const prevLum = 0.299 * previous[index] + 0.587 * previous[index + 1] + 0.114 * previous[index + 2];
      const currLum = 0.299 * current[index] + 0.587 * current[index + 1] + 0.114 * current[index + 2];
      total += Math.abs(currLum - prevLum);
    }
  }

  return total / (grid * grid);
}

export function measureChangeScore(previous, current, width, height) {
  const rgb = measureRgbDiff(previous, current);
  const lum = measureLuminanceDiff(previous, current);
  const struct = measureStructuralDiff(previous, current, width, height);
  return Math.max(rgb, lum * 1.1, struct * 0.9);
}

export function effectiveSensitivity(sensitivity, segmentDuration) {
  if (segmentDuration > 60) return sensitivity * 1.08;
  return sensitivity;
}

export function evaluateSampleDecision({
  sample,
  time,
  isFirst,
  isLast,
  isRegular,
  sensitivity,
  segmentDuration,
  lastSample,
  lastKeptSample,
  width = SAMPLE_WIDTH,
  height,
}) {
  const sampleHeight = height || Math.max(1, Math.round(sample.length / 4 / width));
  const threshold = effectiveSensitivity(sensitivity, segmentDuration);

  const changeFromPrevious = lastSample ? measureChangeScore(lastSample, sample, width, sampleHeight) : 255;
  const changeFromKept = lastKeptSample ? measureChangeScore(lastKeptSample, sample, width, sampleHeight) : 255;
  const changeScore = Math.max(changeFromPrevious, changeFromKept);
  const isVisualChange = changeFromKept >= threshold;
  const keep = isFirst || isLast || isRegular || isVisualChange;

  return { keep, changeScore, isVisualChange };
}

/** @deprecated use measureChangeScore */
export function measureDifference(previous, current) {
  const width = SAMPLE_WIDTH;
  const height = Math.max(1, Math.round(current.length / 4 / width));
  return measureChangeScore(previous, current, width, height);
}
