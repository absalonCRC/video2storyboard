import { state } from "../state.js";
import { downloadBlob } from "../utils/binary.js";
import { setStatus } from "../ui/progress.js";
import { buildExportSnapshot } from "./package.js";
import { normalizeTags } from "../storyboard/tags.js";

export function buildManifest() {
  const snapshot = buildExportSnapshot();
  return {
    tool: "video2storyboard",
    createdAt: new Date().toISOString(),
    source: snapshot.source,
    segment: snapshot.segment,
    exportSelectedOnly: state.exportSelectedOnly,
    frames: snapshot.frames.map(({ index, indexLabel, fileName, time, label, change, important, note, tags }) => ({
      index,
      indexLabel,
      fileName,
      time,
      timeLabel: label,
      change,
      important,
      note,
      tags: normalizeTags(tags),
    })),
  };
}

export function buildMarkdown() {
  const manifest = buildManifest();
  const lines = [
    "# video2storyboard implementation brief",
    "",
    "Use this storyboard to reproduce the animation as closely as possible.",
    "",
    "## Source",
    "",
    `- File: ${manifest.source.fileName}`,
    `- Video duration: ${manifest.source.durationLabel}`,
    `- Analyzed segment: ${manifest.segment.startLabel} -> ${manifest.segment.endLabel} (${manifest.segment.durationLabel})`,
    `- Resolution: ${manifest.source.width}x${manifest.source.height}`,
    `- Frames: ${manifest.frames.length}`,
    manifest.exportSelectedOnly ? "- Export scope: selected frames only" : "",
    "",
    "## Reproduction guidance",
    "",
    "- Treat frame timestamps as absolute positions in the source video.",
    "- Rebuild each visible UI state first, then interpolate motion between adjacent frames.",
    "- Preserve ordering, spacing, opacity, scale, easing, and scroll position changes visible between frames.",
    "- Frames marked important should be treated as required keyframes.",
    "",
    "## Frames",
    "",
  ].filter(Boolean);

  manifest.frames.forEach((frame) => {
    lines.push(`### ${frame.indexLabel} - ${frame.timeLabel}`);
    lines.push("");
    lines.push(`- Image: \`frames/${frame.fileName}\``);
    lines.push(`- Visual delta: ${frame.change}`);
    lines.push(`- Important: ${frame.important ? "yes" : "no"}`);
    if (frame.tags?.length) lines.push(`- Tags: ${frame.tags.join(", ")}`);
    lines.push(`- Note: ${frame.note || "(none)"}`);
    lines.push("");
  });

  return `${lines.join("\n")}\n`;
}

export function downloadMarkdown() {
  if (!state.frames.length) return;
  try {
    const markdown = buildMarkdown();
    const snapshot = buildExportSnapshot();
    downloadBlob(new Blob([markdown], { type: "text/markdown;charset=utf-8" }), `${snapshot.fileBase}-storyboard.md`);
    setStatus("Markdown export ready. Check your downloads.");
  } catch (error) {
    console.error(error);
    setStatus("Markdown export failed.", true);
  }
}

export function downloadJson() {
  if (!state.frames.length) return;
  try {
    const snapshot = buildExportSnapshot();
    const manifest = buildManifest();
    downloadBlob(
      new Blob([JSON.stringify(manifest, null, 2)], { type: "application/json;charset=utf-8" }),
      `${snapshot.fileBase}-storyboard.json`,
    );
    setStatus("JSON export ready. Check your downloads.");
  } catch (error) {
    console.error(error);
    setStatus("JSON export failed.", true);
  }
}
