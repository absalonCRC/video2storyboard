# Contributing

Thanks for your interest in **video2storyboard**.

## Development setup

1. Clone the repository.
2. From the project root, start a static server:

   ```bash
   npm start
   # or: python3 -m http.server 4174
   ```

3. Open http://127.0.0.1:4174/outputs/storyboard-tool/

No build step is required. The app uses native ES modules.

## Running tests

Integration tests use headless Chrome via the DevTools protocol.

```bash
npm test
```

Requirements:

- Node.js 18+
- Google Chrome or Chromium installed
- Optional: set `CHROME_PATH` if Chrome is not in a default location

The test runner expects the static server on port **4174**.

## Code guidelines

- Keep changes focused and minimal.
- Match existing module layout under `outputs/storyboard-tool/js/`.
- Preserve the single-track timeline trim UI (one range, two thumbs).
- Expose functions used by `work/test-harness.html` on `window` from `js/main.js`.
- Run `npm test` before opening a pull request.

## Pull requests

1. Describe the problem and solution briefly.
2. Note any manual testing you performed.
3. Avoid unrelated refactors in the same PR.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
