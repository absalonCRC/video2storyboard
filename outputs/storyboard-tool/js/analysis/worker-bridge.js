import { evaluateSampleDecision, SAMPLE_WIDTH } from "./detection.js";

export function createAnalysisEvaluator() {
  let worker = null;
  let pending = new Map();
  let useWorker = false;

  let syncLastSample = null;
  let syncLastKeptSample = null;
  let syncLastRegularTime = Number.NEGATIVE_INFINITY;
  let syncSensitivity = 14;
  let syncRegularInterval = 1;
  let syncSegmentDuration = 0;

  try {
    worker = new Worker(new URL("./worker.js", import.meta.url), { type: "module" });
    worker.addEventListener("message", (event) => {
      const message = event.data;
      if (message.type === "decision" && pending.has(message.index)) {
        const { resolve } = pending.get(message.index);
        pending.delete(message.index);
        resolve(message);
      }
    });
    worker.addEventListener("error", () => {
      useWorker = false;
      worker?.terminate();
      worker = null;
      pending.clear();
    });
    useWorker = true;
  } catch {
    useWorker = false;
  }

  function init(settings) {
    syncLastSample = null;
    syncLastKeptSample = null;
    syncLastRegularTime = Number.NEGATIVE_INFINITY;
    syncSensitivity = settings.sensitivity;
    syncRegularInterval = settings.regularInterval;
    syncSegmentDuration = settings.segmentDuration;

    if (worker && useWorker) {
      worker.postMessage({
        type: "init",
        sensitivity: settings.sensitivity,
        regularInterval: settings.regularInterval,
        segmentDuration: settings.segmentDuration,
      });
    }
  }

  function evaluateSync(payload) {
    const isRegular = payload.time - syncLastRegularTime >= syncRegularInterval - 0.001;
    const decision = evaluateSampleDecision({
      sample: payload.sample,
      time: payload.time,
      isFirst: payload.isFirst,
      isLast: payload.isLast,
      isRegular,
      sensitivity: syncSensitivity,
      segmentDuration: syncSegmentDuration,
      lastSample: syncLastSample,
      lastKeptSample: syncLastKeptSample,
    });

    if (decision.keep) {
      syncLastKeptSample = payload.sample;
      if (isRegular || payload.isFirst) syncLastRegularTime = payload.time;
    }

    syncLastSample = payload.sample;

    return {
      keep: decision.keep,
      changeScore: decision.changeScore,
    };
  }

  function evaluateSample(payload) {
    if (!worker || !useWorker) {
      return Promise.resolve(evaluateSync(payload));
    }

    return new Promise((resolve) => {
      const timeout = window.setTimeout(() => {
        pending.delete(payload.index);
        resolve(evaluateSync(payload));
      }, 2000);

      pending.set(payload.index, {
        resolve: (message) => {
          window.clearTimeout(timeout);
          resolve(message);
        },
      });

      const copy = new Uint8ClampedArray(payload.sample);
      const height = Math.max(1, Math.round(copy.length / 4 / SAMPLE_WIDTH));
      worker.postMessage(
        {
          type: "sample",
          index: payload.index,
          time: payload.time,
          isFirst: payload.isFirst,
          isLast: payload.isLast,
          buffer: copy.buffer,
          byteLength: copy.byteLength,
          width: SAMPLE_WIDTH,
          height,
        },
        [copy.buffer],
      );
    });
  }

  function dispose() {
    if (worker) worker.terminate();
    worker = null;
    pending.clear();
  }

  return { init, evaluateSample, dispose };
}
