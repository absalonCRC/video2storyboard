import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { readSettings } from "../analysis/settings.js";
import { formatTime } from "../utils/format.js";
import { loadImage } from "../utils/video.js";
import { dataUrlToBlob, downloadBlob } from "../utils/binary.js";
import { setStatus } from "../ui/progress.js";
import { buildExportSnapshot } from "./package.js";

export async function createStoryboardBlob() {
  const snapshot = buildExportSnapshot();
  if (!snapshot.frames.length) return new Blob();

  const settings = readSettings(elements);
  const canvas = elements.exportCanvas;
  const context = canvas.getContext("2d");
  const columns = Math.min(settings.columns, snapshot.frames.length);
  const gutter = 18;
  const headerHeight = 88;
  const labelHeight = 42;
  const exportWidth = 1920;
  const cellWidth = Math.floor((exportWidth - gutter * (columns + 1)) / columns);
  const frameRatio = state.videoHeight / state.videoWidth || 9 / 16;
  const imageHeight = Math.round(cellWidth * frameRatio);
  const cellHeight = imageHeight + labelHeight;
  const rows = Math.ceil(snapshot.frames.length / columns);

  canvas.width = exportWidth;
  canvas.height = headerHeight + gutter + rows * cellHeight + (rows + 1) * gutter;

  context.fillStyle = "#f6f7f4";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#171a18";
  context.font = "700 34px system-ui, sans-serif";
  context.fillText("video2storyboard", gutter, 44);
  context.font = "500 20px system-ui, sans-serif";
  context.fillStyle = "#636a65";
  context.fillText(
    `${snapshot.frames.length} frames · segment ${snapshot.segment.startLabel} → ${snapshot.segment.endLabel} · video ${formatTime(state.duration)}`,
    gutter,
    74,
  );

  for (let index = 0; index < snapshot.frames.length; index += 1) {
    const frame = snapshot.frames[index];
    const image = await loadImage(frame.src);
    const column = index % columns;
    const row = Math.floor(index / columns);
    const x = gutter + column * (cellWidth + gutter);
    const y = headerHeight + gutter + row * (cellHeight + gutter);

    context.fillStyle = "#ffffff";
    context.fillRect(x, y, cellWidth, cellHeight);
    context.strokeStyle = "#d9ded8";
    context.strokeRect(x, y, cellWidth, cellHeight);
    context.fillStyle = "#111111";
    context.fillRect(x, y, cellWidth, imageHeight);
    context.drawImage(image, x, y, cellWidth, imageHeight);

    context.fillStyle = "#171a18";
    context.font = "700 20px system-ui, sans-serif";
    context.fillText(`#${String(index + 1).padStart(2, "0")} · ${frame.label}`, x + 12, y + imageHeight + 27);
    context.fillStyle = "#636a65";
    context.font = "500 16px system-ui, sans-serif";
    context.fillText(`delta ${frame.change}`, x + cellWidth - 86, y + imageHeight + 27);
  }

  if (canvas.toBlob) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (blob) return blob;
  }

  return dataUrlToBlob(canvas.toDataURL("image/png"));
}

export async function downloadStoryboard() {
  if (!state.frames.length) return;

  try {
    setStatus("Preparing PNG export...");
    const snapshot = buildExportSnapshot();
    const blob = await createStoryboardBlob();
    downloadBlob(blob, `${snapshot.fileBase}-storyboard.png`);
    setStatus("PNG export ready. Check your downloads.");
  } catch (error) {
    console.error(error);
    setStatus("PNG export failed.", true);
  }
}
