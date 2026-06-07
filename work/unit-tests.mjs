import { isSafeDataImageUrl, sanitizeFrameSrc } from "../outputs/storyboard-tool/js/utils/frame-src.js";
import { normalizeTrimRange } from "../outputs/storyboard-tool/js/video/trim-range.js";
import { enforceFrameLimit, assertCandidateCount } from "../outputs/storyboard-tool/js/analysis/settings.js";

const checks = [];

function assert(name, condition) {
  checks.push({ name, ok: Boolean(condition) });
}

const validJpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
const xssPayload = 'data:image/jpeg;base64,abc" onerror="alert(1)';

assert("accepts valid data image", isSafeDataImageUrl(validJpeg));
assert("rejects xss payload", !isSafeDataImageUrl(xssPayload));
assert("rejects javascript urls", !isSafeDataImageUrl('javascript:alert(1)'));
assert("sanitize keeps valid src", sanitizeFrameSrc(validJpeg) === validJpeg);
assert("sanitize drops invalid src", sanitizeFrameSrc(xssPayload) === "");

assert(
  "normalize trim start thumb",
  normalizeTrimRange({ start: 2, end: 5, duration: 10, source: "startThumb" }).start === 2,
);
assert(
  "normalize trim end input",
  normalizeTrimRange({ start: 0, end: 9.9, duration: 10, source: "endInput" }).end === 9.9,
);

assert(
  "enforceFrameLimit keeps important frames",
  enforceFrameLimit(
    [
      { time: 0, important: false },
      { time: 1, important: true },
      { time: 2, important: false },
      { time: 3, important: true },
      { time: 4, important: false },
    ],
    3,
  ).filter((frame) => frame.important).length === 1,
);

assert(
  "enforceFrameLimit preserves first and last",
  enforceFrameLimit(
    [
      { time: 0, important: false },
      { time: 1, important: false },
      { time: 2, important: false },
      { time: 3, important: false },
    ],
    2,
  ).length === 2,
);

let threw = false;
try {
  assertCandidateCount(6001);
} catch {
  threw = true;
}
assert("assertCandidateCount throws over budget", threw);

const failed = checks.filter((check) => !check.ok).map((check) => check.name);
if (failed.length) {
  console.error(`FAIL ${failed.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log(`PASS unit (${checks.length} checks)`);
}
