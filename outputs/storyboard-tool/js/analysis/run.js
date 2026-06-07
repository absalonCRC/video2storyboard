import { buildCandidateTimes, assertCandidateCount } from "./settings.js";
import { collectFrames } from "./collect.js";
import { waitForEvent } from "../utils/video.js";
import { refineAdaptiveTimes, collectPeakTimes } from "./adaptive.js";

export async function collectAnalysisRun({
  objectUrl,
  trimStart,
  trimEnd,
  settings,
  dryRun = false,
  onProgress,
  shouldAbort,
  adaptiveSampling = false,
}) {
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = objectUrl;

  await waitForEvent(video, "loadedmetadata");
  if (video.readyState < 2) await waitForEvent(video, "loadeddata");

  const runSettings = {
    ...settings,
    trimStart,
    trimEnd,
  };

  let candidates = buildCandidateTimes(trimStart, trimEnd, settings.sampleRate);

  if (adaptiveSampling && !dryRun) {
    const scoutTimes = buildCandidateTimes(trimStart, trimEnd, 3);
    const scoutFrames = await collectFrames(video, scoutTimes, runSettings, {
      dryRun: true,
      onProgress: (value) => onProgress?.(value * 0.35, "Scouting changes…"),
      shouldAbort,
      collectDecisions: true,
    });
    if (shouldAbort?.()) {
      return {
        frames: [],
        duration: video.duration,
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        candidateCount: 0,
        aborted: true,
      };
    }
    const peaks = collectPeakTimes(scoutFrames);
    candidates = refineAdaptiveTimes(trimStart, trimEnd, peaks.length ? peaks : scoutTimes);
    assertCandidateCount(candidates.length);
  }

  const frames = await collectFrames(video, candidates, runSettings, {
    dryRun,
    onProgress: adaptiveSampling && !dryRun
      ? (value, label) => onProgress?.(35 + value * 0.65, label)
      : onProgress,
    shouldAbort,
  });

  return {
    frames,
    duration: video.duration,
    videoWidth: video.videoWidth,
    videoHeight: video.videoHeight,
    candidateCount: candidates.length,
    aborted: Boolean(shouldAbort?.()),
  };
}
