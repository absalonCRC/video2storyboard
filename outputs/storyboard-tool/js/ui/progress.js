import { elements } from "../dom/elements.js";
import { state } from "../state.js";

export function setProgress(value, label) {
  const rounded = Math.round(value);
  elements.progressBar.value = rounded;
  elements.progressText.textContent = label || `${rounded} %`;
}

export function setStatus(message, isError = false) {
  if (!elements.estimateLabel || !message) return;
  elements.estimateLabel.dataset.status = isError ? "error" : "info";
  if (!state.isAnalyzing) {
    elements.estimateLabel.textContent = message;
  }
}

export function flashStatus(message, isError = false) {
  if (!elements.estimateLabel) return;
  const previous = elements.estimateLabel.textContent;
  elements.estimateLabel.dataset.status = isError ? "error" : "info";
  elements.estimateLabel.textContent = message;
  window.setTimeout(() => {
    if (elements.estimateLabel.textContent === message) {
      elements.estimateLabel.textContent = previous;
      elements.estimateLabel.dataset.status = "info";
    }
  }, 2000);
}
