import { state } from "../state.js";
import { elements } from "../dom/elements.js";
import { formatBytes } from "../utils/format.js";
import { downloadBlob, encodeText, dataUrlToBytes } from "../utils/binary.js";
import { createZip } from "../utils/zip.js";
import { createStoryboardBlob } from "./png.js";
import { buildMarkdown, buildManifest } from "./markdown.js";
import { buildHtmlReport } from "./html.js";
import { setStatus } from "../ui/progress.js";
import { syncExportButtons } from "../storyboard/frames.js";
import { buildExportSnapshot } from "./package.js";

export async function downloadZip() {
  if (!state.frames.length) return;
  elements.zipButton.disabled = true;

  try {
    setStatus("Building ZIP export...");
    const snapshot = buildExportSnapshot();
    const storyboardBlob = await createStoryboardBlob();
    if (!storyboardBlob || !storyboardBlob.size) throw new Error("Storyboard image could not be generated.");

    const files = [
      { name: "storyboard.png", bytes: new Uint8Array(await storyboardBlob.arrayBuffer()) },
      { name: "prompt.md", bytes: encodeText(buildMarkdown()) },
      { name: "manifest.json", bytes: encodeText(JSON.stringify(buildManifest(), null, 2)) },
      { name: "report.html", bytes: encodeText(buildHtmlReport(snapshot.frames)) },
    ];

    for (let index = 0; index < snapshot.frames.length; index += 1) {
      const frame = state.frames.find((entry) => entry.id === snapshot.frames[index].id) || state.frames[index];
      files.push({
        name: `frames/${snapshot.frames[index].fileName}`,
        bytes: dataUrlToBytes(frame.src),
      });
    }

    const zipBlob = createZip(files);
    downloadBlob(zipBlob, `${snapshot.fileBase}-storyboard-pack.zip`);
    setStatus(`ZIP export ready (${formatBytes(zipBlob.size)}). Check your downloads.`);
  } catch (error) {
    console.error(error);
    setStatus(error.message || "ZIP export failed.", true);
  } finally {
    syncExportButtons();
  }
}

export { createZip };
