import { elements } from "./dom/elements.js";
import { restoreFramesAfterUndo } from "./storyboard/frames.js";
import { togglePlaySelection } from "./video/preview.js";
import { undoStoryboard, redoStoryboard } from "./storyboard/session.js";
import {
  selectAdjacentFrame,
  toggleImportantSelected,
  removeSelectedFrame,
  captureAtPlayhead,
} from "./storyboard/frames.js";

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.closest(".trim-range-thumb")) return true;
  return target.isContentEditable;
}

export function initKeyboard() {
  document.addEventListener("keydown", (event) => {
    if (isEditableTarget(event.target)) {
      const isUndo = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z";
      if (!isUndo) return;
    }

    const mod = event.metaKey || event.ctrlKey;

    if (mod && event.shiftKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (redoStoryboard()) restoreFramesAfterUndo();
      return;
    }

    if (mod && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (undoStoryboard()) restoreFramesAfterUndo();
      return;
    }

    if (isEditableTarget(event.target)) return;

    switch (event.key) {
      case " ":
        event.preventDefault();
        togglePlaySelection();
        break;
      case "ArrowLeft":
        event.preventDefault();
        selectAdjacentFrame(-1);
        break;
      case "ArrowRight":
        event.preventDefault();
        selectAdjacentFrame(1);
        break;
      case "i":
      case "I":
        toggleImportantSelected();
        break;
      case "Delete":
      case "Backspace":
        removeSelectedFrame();
        break;
      case "c":
      case "C":
        captureAtPlayhead();
        break;
      default:
        break;
    }
  });
}

export function syncKeyboardHintVisibility() {
  if (elements.keyboardHint) {
    elements.keyboardHint.hidden = false;
  }
}
