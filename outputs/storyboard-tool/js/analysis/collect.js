import { elements } from "../dom/elements.js";
import { SAMPLE_WIDTH } from "./detection.js";
import { createAnalysisEvaluator } from "./worker-bridge.js";
import { dedupeFrames } from "./settings.js";
import { formatTime, roundTime } from "../utils/format.js";
import { animationFrame, seekVideo } from "../utils/video.js";
import { setProgress } from "../ui/progress.js";

let sharedEvaluator = null;

export function readDiffSample(video) {
  const canvas = elements.diffCanvas;
  const ratio = video.videoHeight / video.videoWidth || 9 / 16;
  canvas.width = SAMPLE_WIDTH;
  canvas.height = Math.max(36, Math.round(canvas.width * ratio));

  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height).data;
}

export function captureFrame(video, time, changeScore, sample) {
  const canvas = elements.workCanvas;
  const maxWidth = 720;
  const scale = Math.min(1, maxWidth / video.videoWidth);
  canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
  canvas.height = Math.max(1, Math.round(video.videoHeight * scale));

  const context = canvas.getContext("2d");
  context.drawImage(video, 0, 0, canvas.width, canvas.height);

  return {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    time: roundTime(time),
    label: formatTime(time),
    customLabel: "",
    change: Math.round(changeScore),
    note: "",
    important: false,
    tags: [],
    sample: Array.from(sample),
    src: canvas.toDataURL("image/jpeg", 0.88),
  };
}

export async function collectFrames(
  video,
  times,
  settings,
  { dryRun = false, onProgress, shouldAbort, collectDecisions = false } = {},
) {
  const frames = [];
  const evaluator = createAnalysisEvaluator();
  sharedEvaluator = evaluator;

  const segmentDuration = Math.max(0, settings.trimEnd - settings.trimStart);
  evaluator.init({
    sensitivity: settings.sensitivity,
    regularInterval: settings.regularInterval,
    segmentDuration,
  });

  try {
    for (let index = 0; index < times.length; index += 1) {
      if (shouldAbort?.()) break;

      const time = times[index];
      await seekVideo(video, time);

      const sample = readDiffSample(video);
      const sampleForWorker = new Uint8ClampedArray(sample);
      const decision = await evaluator.evaluateSample({
        index,
        time,
        isFirst: index === 0,
        isLast: index === times.length - 1,
        sample: sampleForWorker,
      });

      if (collectDecisions) {
        frames.push({ time, changeScore: decision.changeScore });
      } else if (decision.keep) {
        if (dryRun) {
          frames.push({ time });
        } else {
          frames.push(captureFrame(video, time, decision.changeScore, sample));
        }
      }

      const progressValue = ((index + 1) / times.length) * 100;
      const progressLabel = dryRun ? `Estimation ${index + 1}/${times.length}` : `${index + 1}/${times.length} samples`;

      if (onProgress) onProgress(progressValue, progressLabel);
      else setProgress(progressValue, progressLabel);

      if (index % 8 === 0) await animationFrame();
    }
  } finally {
    evaluator.dispose();
    sharedEvaluator = null;
  }

  return dryRun ? frames : dedupeFrames(frames);
}

export function countEstimate(frames, previewDuration, segmentDuration, maxFrames) {
  if (!previewDuration || !segmentDuration) return 0;
  const extrapolated = Math.round((frames.length / previewDuration) * segmentDuration);
  return Math.min(maxFrames, Math.max(frames.length, extrapolated));
}
