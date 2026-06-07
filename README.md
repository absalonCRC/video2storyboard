# video2storyboard

Turn a screen recording into an editable storyboard — in the browser, with no backend.

Load a video, trim the segment to analyze, detect key visual changes, annotate frames, then export a PNG grid, Markdown brief, or ZIP pack for handoff to design or engineering tools.

## Features

- **Segment trim** — single timeline with start/end handles
- **Automatic frame extraction** — change detection (RGB, luminance, structural sampling) via Web Worker
- **Manual capture** — grab a frame at the playhead (`C` or button)
- **Timeline markers** — click extracted frames on the trim track
- **Presets** — UI demo, motion, long video
- **Live estimate** — approximate frame count before full analysis
- **Undo / redo** — including notes (debounced)
- **Keyboard shortcuts** — play, navigate, mark important, capture, undo
- **Exports** — PNG storyboard, Markdown implementation brief, standalone HTML report, session JSON, ZIP (images + manifest + report)
- **Session import/export** — resume notes, labels, tags, order, segment, and analysis settings
- **Frame editing** — reorder, multi-select bulk actions, transition tags, before/after comparison slider
- **Adaptive sampling** — denser extraction near large visual changes
- **Cancel analysis** — stop long-running extraction jobs

## Quick start

Requires Python 3 (or any static file server) and a modern browser.

```bash
git clone https://github.com/absalonCRC/video2storyboard.git
cd video2storyboard
python3 -m http.server 4174
```

Open: **http://127.0.0.1:4174/outputs/storyboard-tool/**

Or with npm:

```bash
npm start
```

## Usage

1. Drop or choose a video file (MP4, MOV, WebM, etc.).
2. Adjust the **Timeline** segment if needed.
3. Pick an analysis **preset** or tune sensitivity / sample rate.
4. Click **Analyze**.
5. Review frames, add notes, mark important keyframes, capture extras manually.
6. Export PNG, Markdown, HTML, session JSON, or ZIP.

## Browser compatibility

Tested primarily in Chromium. Safari and Firefox generally work, with a few caveats:

| Capability | Chrome | Firefox | Safari |
|------------|--------|---------|--------|
| Local video load | Yes | Yes | Yes |
| Canvas frame capture | Yes | Yes | Yes |
| Web Worker analysis | Yes | Yes | Yes |
| Blob downloads | Yes | Yes | Yes |
| Clipboard image copy | Yes | Often | Limited |
| MediaRecorder (tests) | Yes | Yes | Partial |

The app detects unsupported clipboard/worker features at startup and shows a short English message when an action cannot run.

Manual checklist for Safari/Firefox:

1. Load a short MP4 or WebM and run **Analyze**.
2. Edit notes, labels, and transition tags; verify undo/redo.
3. Export PNG, JSON, HTML, and ZIP.
4. Import a previously exported session JSON.
5. Try copying a frame image to the clipboard.

### Keyboard shortcuts

| Key | Action |
|-----|--------|
| `Space` | Play / pause segment |
| `←` `→` | Previous / next frame |
| `C` | Capture at playhead |
| `I` | Toggle important |
| `Delete` | Remove selected frame |
| `⌘/Ctrl+Z` | Undo |
| `⌘/Ctrl+Shift+Z` | Redo |

## Project layout

```
outputs/storyboard-tool/   # Static app (HTML, CSS, ES modules)
  index.html
  js/
    main.js                # Entry point + test API on window
    analysis/              # Detection, worker, presets, estimate
    storyboard/            # Frames, markers, undo
    video/                 # Source, trim, preview
    export/                # PNG, Markdown, ZIP
work/
  test-harness.html        # Browser integration test page
  run-browser-test.mjs     # Headless Chrome test runner
```

## Tests

```bash
# Terminal 1
python3 -m http.server 4174

# Terminal 2
npm test
```

Set `CHROME_PATH` if Chrome/Chromium is not detected automatically:

```bash
CHROME_PATH=/usr/bin/chromium npm test
```

## Privacy

All processing runs **locally in your browser**. Videos are not uploaded to any server.

## License

[MIT](LICENSE) — see [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.
