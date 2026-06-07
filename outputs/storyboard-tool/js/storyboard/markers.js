import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { percentOfDuration } from "../video/preview.js";

let selectFrameHandler = null;

export function setSelectFrameHandler(handler) {
  selectFrameHandler = handler;
}

export function renderTrimMarkers() {
  if (!elements.trimMarkers) return;
  elements.trimMarkers.innerHTML = "";

  if (!state.frames.length || !state.duration) return;

  const fragment = document.createDocumentFragment();
  state.frames.forEach((frame) => {
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "trim-range-marker";
    marker.style.left = `${percentOfDuration(frame.time)}%`;
    const markerLabel = frame.customLabel || frame.label;
    marker.title = markerLabel;
    marker.setAttribute("aria-label", `Frame at ${markerLabel}`);
    if (frame.id === state.selectedFrameId) marker.classList.add("is-active");

    const thumb = document.createElement("img");
    thumb.className = "marker-thumb";
    thumb.src = frame.src;
    thumb.alt = "";
    thumb.loading = "lazy";

    marker.addEventListener("click", (event) => {
      event.stopPropagation();
      if (selectFrameHandler) selectFrameHandler(frame.id);
    });
    marker.append(thumb);
    fragment.append(marker);
  });

  elements.trimMarkers.append(fragment);
}
