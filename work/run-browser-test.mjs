import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { resolveChromePath } from "./chrome-path.mjs";

const serverUrl = process.env.TEST_SERVER_URL || "http://127.0.0.1:4174";
const harnessUrl = `${serverUrl}/work/test-harness.html`;
const chromePath = resolveChromePath();
const debugPort = await getFreePort();

await assertServerReachable(serverUrl);

const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-gpu",
  "--disable-extensions",
  "--no-first-run",
  "--no-default-browser-check",
  "--autoplay-policy=no-user-gesture-required",
  `--remote-debugging-port=${debugPort}`,
  "about:blank",
]);

try {
  const tab = await waitForJson(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(harnessUrl)}`);
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await once(ws, "open");

  let id = 0;
  const pending = new Map();

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    }
  });

  function send(method, params = {}) {
    const requestId = ++id;
    ws.send(JSON.stringify({ id: requestId, method, params }));
    return new Promise((resolve, reject) => pending.set(requestId, { resolve, reject }));
  }

  await send("Runtime.enable");
  const evaluation = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `
      new Promise((resolve) => {
        const startedAt = Date.now();
        const timer = setInterval(() => {
          const value = document.querySelector("#result")?.textContent || "";
          if (value.startsWith("PASS") || value.startsWith("FAIL") || Date.now() - startedAt > 60000) {
            clearInterval(timer);
            resolve(value || "FAIL missing result");
          }
        }, 100);
      })
    `,
  });

  const value = evaluation.result.value;
  console.log(value);
  if (!value.startsWith("PASS")) process.exitCode = 1;
  await send("Browser.close").catch(() => {});
  ws.close();
} finally {
  chrome.kill("SIGTERM");
  setTimeout(() => process.exit(process.exitCode || 0), 250);
}

async function assertServerReachable(baseUrl) {
  try {
    const response = await fetch(baseUrl, { method: "HEAD" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  } catch {
    throw new Error(
      `Static server not reachable at ${baseUrl}. Start it first: python3 -m http.server 4174`,
    );
  }
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, () => {
      resolve(server.address().port);
      server.close();
    });
    server.on("error", reject);
  });
}

async function waitForJson(target) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < 5000) {
    try {
      const response = await fetch(target, { method: "PUT" });
      if (response.ok) return response.json();
    } catch {
      await delay(100);
    }
  }
  throw new Error(`Timed out waiting for ${target}`);
}

function once(target, eventName) {
  return new Promise((resolve, reject) => {
    target.addEventListener(eventName, resolve, { once: true });
    target.addEventListener("error", reject, { once: true });
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
