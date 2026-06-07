import { evaluateSampleDecision } from "./detection.js";

let lastSample = null;
let lastKeptSample = null;
let lastRegularTime = Number.NEGATIVE_INFINITY;
let sensitivity = 14;
let regularInterval = 1;
let segmentDuration = 0;

self.addEventListener("message", (event) => {
  const message = event.data;

  if (message.type === "init") {
    lastSample = null;
    lastKeptSample = null;
    lastRegularTime = Number.NEGATIVE_INFINITY;
    sensitivity = message.sensitivity;
    regularInterval = message.regularInterval;
    segmentDuration = message.segmentDuration;
    return;
  }

  if (message.type === "sample") {
    const sample = new Uint8ClampedArray(message.buffer, 0, message.byteLength);
    const isRegular = message.time - lastRegularTime >= regularInterval - 0.001;
    const decision = evaluateSampleDecision({
      sample,
      time: message.time,
      isFirst: message.isFirst,
      isLast: message.isLast,
      isRegular,
      sensitivity,
      segmentDuration,
      lastSample,
      lastKeptSample,
      width: message.width,
      height: message.height,
    });

    if (decision.keep) {
      lastKeptSample = sample;
      if (isRegular || message.isFirst) lastRegularTime = message.time;
    }

    lastSample = sample;

    self.postMessage({
      type: "decision",
      index: message.index,
      keep: decision.keep,
      changeScore: decision.changeScore,
    });
  }

  if (message.type === "reset") {
    lastSample = null;
    lastKeptSample = null;
    lastRegularTime = Number.NEGATIVE_INFINITY;
  }
});
