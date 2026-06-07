import { buildExportSnapshot } from "./package.js";
import { downloadBlob } from "../utils/binary.js";
import { setStatus } from "../ui/progress.js";
import { normalizeTags } from "../storyboard/tags.js";
import { sanitizeFrameSrc } from "../utils/frame-src.js";

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildHtmlReport(framesOverride = null) {
  const snapshot = buildExportSnapshot();
  const frames = framesOverride || snapshot.frames;

  const frameCards = frames
    .map((frame) => {
      const safeSrc = sanitizeFrameSrc(frame.src);
      if (!safeSrc) return "";

      return `
      <article class="frame">
        <img src="${safeSrc}" alt="${escapeHtml(frame.indexLabel)}" />
        <div class="meta">
          <h3>${escapeHtml(frame.indexLabel)} · ${escapeHtml(frame.label)}</h3>
          <p class="stats">Time ${escapeHtml(frame.label)} · delta ${frame.change}${frame.important ? " · important" : ""}</p>
          ${frame.tags?.length ? `<p class="tags">${frame.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</p>` : ""}
          ${frame.note ? `<p class="note">${escapeHtml(frame.note)}</p>` : `<p class="note muted">No notes</p>`}
        </div>
      </article>`;
    })
    .filter(Boolean)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(snapshot.fileBase)} storyboard report</title>
  <style>
    :root { --ink:#161a18; --muted:#5f6762; --line:#d5dbd4; --accent:#0f766e; --paper:#f6f7f4; }
    body { margin:0; font-family: system-ui, sans-serif; background: var(--paper); color: var(--ink); line-height:1.5; }
    main { max-width: 1200px; margin: 0 auto; padding: 32px 20px 64px; }
    header { margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid var(--line); }
    h1 { margin: 0 0 8px; font-size: 1.75rem; }
    .summary { color: var(--muted); margin: 0; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
    .frame { background: #fff; border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
    .frame img { display: block; width: 100%; aspect-ratio: 16/9; object-fit: cover; background: #111; }
    .meta { padding: 14px; }
    .meta h3 { margin: 0 0 6px; font-size: 1rem; }
    .stats { margin: 0 0 8px; color: var(--muted); font-size: 0.9rem; }
    .tags span { display: inline-block; margin: 0 6px 6px 0; padding: 2px 8px; border-radius: 999px; background: #dff1ec; color: var(--accent); font-size: 0.78rem; }
    .note { margin: 0; white-space: pre-wrap; }
    .note.muted { color: var(--muted); }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>video2storyboard report</h1>
      <p class="summary">
        Source: ${escapeHtml(snapshot.source.fileName)} ·
        Segment: ${escapeHtml(snapshot.segment.startLabel)} → ${escapeHtml(snapshot.segment.endLabel)} ·
        ${frames.length} frame${frames.length === 1 ? "" : "s"}
      </p>
    </header>
    <section class="grid">${frameCards}</section>
  </main>
</body>
</html>`;
}

export function downloadHtmlReport(framesOverride = null) {
  const snapshot = buildExportSnapshot();
  const frames = (framesOverride || snapshot.frames).map((frame) => ({
    ...frame,
    tags: normalizeTags(frame.tags),
  }));

  if (!frames.length) return;

  try {
    const html = buildHtmlReport(frames);
    downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), `${snapshot.fileBase}-storyboard-report.html`);
    setStatus("HTML report ready. Check your downloads.");
  } catch (error) {
    console.error(error);
    setStatus("HTML export failed.", true);
  }
}
