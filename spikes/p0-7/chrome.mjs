/* global fetch, WebSocket */
import assert from "node:assert/strict";
import console from "node:console";
import { execFile, spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, statfs, writeFile } from "node:fs/promises";
import { freemem, tmpdir, totalmem, cpus, release, version } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath, URL, URLSearchParams } from "node:url";
import { promisify } from "node:util";
import process from "node:process";

const command = promisify(execFile);
const chrome =
  process.env.P07_CHROME ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
const origin = process.env.P07_ORIGIN ?? "http://127.0.0.1:4317";
const [output, ...cases] = process.argv.slice(2);
assert(
  output && cases.length,
  "Usage: node spikes/p0-7/chrome.mjs <output.json> <main:png:100:complete> [...]",
);
assert(new URL(origin).hostname === "127.0.0.1", "Use a loopback Vite server");
assert((await fetch(origin + "/spikes/p0-7/")).ok, "Start Vite first");

function connect(url) {
  const ws = new WebSocket(url);
  const handlers = new Map();
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(JSON.stringify(message.error)));
      else resolve(message.result);
    } else handlers.get(message.method)?.(message.params);
  });
  ws.addEventListener("close", () => {
    for (const { reject } of pending.values())
      reject(new Error("Chrome CDP socket closed"));
    pending.clear();
  });
  return once(ws, "open").then(() => ({
    send(method, params = {}) {
      return new Promise((resolve, reject) => {
        if (ws.readyState !== WebSocket.OPEN)
          return reject(new Error("Chrome CDP socket closed"));
        const id = ++nextId;
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    on(method, handler) {
      handlers.set(method, handler);
    },
    close() {
      ws.close();
    },
  }));
}

async function until(read, ms, label) {
  const end = Date.now() + ms;
  do {
    const found = await read();
    if (found) return found;
    await delay(200);
  } while (Date.now() < end);
  throw new Error("Timed out: " + label);
}

async function memorySample(browser) {
  const { processInfo } = await browser.send("SystemInfo.getProcessInfo");
  const ids = processInfo
    .map(({ id }) => Number(id))
    .filter(Number.isSafeInteger);
  const { stdout } = await command(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `$p = Get-Process -Id ${ids.join(",")} -ErrorAction SilentlyContinue; [pscustomobject]@{ workingSet = ($p | Measure-Object WorkingSet64 -Sum).Sum; privateBytes = ($p | Measure-Object PrivateMemorySize64 -Sum).Sum; processCount = @($p).Count } | ConvertTo-Json -Compress`,
    ],
    { windowsHide: true, timeout: 5000 },
  );
  return { ...JSON.parse(stdout), freePhysicalBytes: freemem() };
}

const notes = {
  startedUtc: new Date().toISOString(),
  chrome,
  node: process.version,
  host: {
    os: version(),
    release: release(),
    cpu: cpus()[0].model,
    logicalCpus: cpus().length,
    ramBytes: totalmem(),
  },
  runs: [],
};
const save = () => writeFile(output, JSON.stringify(notes, null, 2) + "\n");
const verify = fileURLToPath(new URL("./verify.py", import.meta.url));

async function run(spec, artifact) {
  const [engine, format, count, scenario] = spec.split(":");
  assert(
    ["main", "worker"].includes(engine) && ["png", "jpg"].includes(format),
  );
  assert(["100", "500"].includes(count));
  const scratch = await mkdtemp(join(tmpdir(), "hugo-p07-"));
  const disk = await statfs(scratch);
  artifact.freeDiskBytes = disk.bavail * disk.bsize;
  let child, exit, browser, page, sampler;
  try {
    assert(
      artifact.freeDiskBytes > 10 * 1024 ** 3,
      "Need 10 GiB scratch disk for staged, sealed and downloaded output",
    );
    child = spawn(
      chrome,
      [
        "--headless",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-networking",
        "--remote-debugging-port=0",
        "--window-size=1280,900",
        `--user-data-dir=${join(scratch, "profile")}`,
        "about:blank",
      ],
      { windowsHide: true },
    );
    exit = once(child, "exit");
    const log = [];
    child.stderr.on("data", (data) => log.push(String(data)));
    const port = await until(
      () =>
        readFile(join(scratch, "profile", "DevToolsActivePort"), "utf8").catch(
          () => null,
        ),
      15000,
      "Chrome debugging endpoint",
    );
    const [number, browserPath] = port.split(/\r?\n/);
    browser = await connect(`ws://127.0.0.1:${number}${browserPath}`);
    artifact.browser = await browser.send("Browser.getVersion");
    await browser.send("Browser.setDownloadBehavior", {
      behavior: "allowAndName",
      downloadPath: scratch,
      eventsEnabled: true,
    });
    let download;
    let downloadStarted = 0;
    browser.on("Browser.downloadProgress", (event) => {
      download = event;
    });
    browser.on("Browser.downloadWillBegin", (event) => {
      downloadStarted++;
      artifact.suggestedFilename = event.suggestedFilename;
    });
    const targets = await (
      await fetch(`http://127.0.0.1:${number}/json/list`)
    ).json();
    page = await connect(
      targets.find(({ type }) => type === "page").webSocketDebuggerUrl,
    );
    const errors = [];
    page.on("Runtime.exceptionThrown", ({ exceptionDetails }) => {
      errors.push(
        exceptionDetails.exception?.description ?? exceptionDetails.text,
      );
    });
    page.on("Inspector.targetCrashed", () =>
      errors.push("Chrome target crashed"),
    );
    await page.send("Runtime.enable");
    await page.send("Inspector.enable");
    const evaluate = async (expression) => {
      const result = await page.send("Runtime.evaluate", {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails)
        throw new Error(
          result.exceptionDetails.exception?.description ??
            result.exceptionDetails.text,
        );
      return result.result.value;
    };
    await page.send("Page.navigate", {
      url:
        origin +
        "/spikes/p0-7/?" +
        new URLSearchParams({ engine, format, count, scenario }),
    });
    await until(
      async () => {
        if (errors.length) throw new Error(errors.join("\n"));
        return evaluate("document.querySelector('#run')?.disabled === false");
      },
      30000,
      "fixture preparation",
    );
    artifact.storage = await evaluate("navigator.storage.estimate()");
    if (process.env.P07_TRACE_IO === "1") {
      await evaluate(`(() => {
        const trace = window.abortTrace = {};
        document.querySelector("#cancel").addEventListener("click", () => {
          trace.clickedAtMs = performance.now();
        }, { capture: true, once: true });
        const prototype = FileSystemDirectoryHandle.prototype;
        const removeEntry = prototype.removeEntry;
        prototype.removeEntry = async function (...args) {
          trace.removeStartedAtMs = performance.now();
          try {
            return await removeEntry.apply(this, args);
          } finally {
            trace.removeFinishedAtMs = performance.now();
          }
        };
      })()`);
    }
    const samples = [];
    const started = Date.now();
    const sample = async () =>
      samples.push({
        atMs: Date.now() - started,
        ...(await memorySample(browser)),
      });
    await sample();
    await evaluate("document.querySelector('#run').click()");
    sampler = { stop: false };
    sampler.done = (async () => {
      while (!sampler.stop) {
        try {
          await sample();
        } catch (error) {
          artifact.samplingError = error.message;
        }
        await delay(500);
      }
    })();
    try {
      artifact.page = await until(
        async () => {
          if (errors.length) throw new Error(errors.join("\n"));
          return evaluate("window.benchmarkReport");
        },
        180000,
        spec,
      );
    } catch (error) {
      artifact.chromeStderr = log.join("").slice(-6000);
      throw error;
    } finally {
      sampler.stop = true;
      await sampler.done;
      artifact.memorySamples = samples;
    }
    const report = artifact.page;
    if (process.env.P07_TRACE_IO === "1") {
      artifact.abortTrace = await evaluate("window.abortTrace");
    }
    assert.equal(report.visibility, "visible");
    assert(report.inputPreserved);
    if (scenario === "complete") {
      assert(
        report.downloadOffered && report.outcome === "complete",
        JSON.stringify(report.error),
      );
      assert.equal(report.phases.generation.count, Number(count));
      assert.equal(report.phases.packaging.count, Number(count));
      await evaluate("document.querySelector('#download').click()");
      const completed = await until(
        () => download?.state === "completed" && download,
        180000,
        "ZIP download",
      );
      assert.equal(downloadStarted, 1);
      assert.equal(artifact.suggestedFilename, "certificates_2026-12-01.zip");
      assert.equal(completed.receivedBytes, report.measures.zipBytes);
      artifact.downloadedBytes = completed.receivedBytes;
      artifact.cleaned = await evaluate("window.releaseBenchmark()");
      assert(artifact.cleaned);
      const { stdout } = await command(
        "python",
        [verify, join(scratch, completed.guid), format, count],
        { timeout: 180000, windowsHide: true },
      );
      artifact.integrity = JSON.parse(stdout);
    } else {
      assert(
        report.cleaned &&
          report.inputEditable &&
          !report.downloadOffered &&
          downloadStarted === 0,
      );
      if (scenario.startsWith("cancel-")) {
        assert.equal(report.outcome, "canceled");
        assert(
          report.phases[scenario.slice(7)].count >= 10 &&
            report.phases[scenario.slice(7)].count < Number(count),
        );
        assert(report.cancellation?.clickToAckMs >= 0);
        artifact.cancelWithin250ms =
          report.cancellation.clickToAckMs <= 250 &&
          report.cancellation.dueToAckMs <= 250;
      } else {
        assert.equal(report.outcome, "failed");
        if (scenario === "glyph") {
          assert.match(report.error.message, /missing glyphs: 😀 漢 字/u);
          assert(!report.phases.generation);
        } else {
          assert.match(
            report.error.message,
            scenario === "pdf-error"
              ? /Injected PDF failure/
              : /Injected ZIP failure/,
          );
          assert.equal(
            report.phases[scenario === "pdf-error" ? "generation" : "packaging"]
              .count,
            10,
          );
        }
      }
    }
  } finally {
    if (browser) {
      await browser.send("Browser.close").catch(() => {});
      page?.close();
      browser.close();
    } else child?.kill();
    if (exit) await exit;
    // Only remove the fresh, known temporary directory owned by this run.
    assert.equal(scratch, join(tmpdir(), scratch.split(/[\\/]/u).at(-1)));
    assert.match(scratch.split(/[\\/]/u).at(-1), /^hugo-p07-[\w-]+$/u);
    await rm(scratch, {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 200,
    });
  }
}

for (const spec of cases) {
  const artifact = { spec };
  notes.runs.push(artifact);
  await save();
  try {
    await run(spec, artifact);
    console.log(
      spec,
      artifact.page.outcome,
      artifact.page.measures?.totalMs ??
        artifact.page.cancellation?.dueToAckMs ??
        artifact.page.error.message,
    );
  } catch (error) {
    artifact.failure = error.stack;
    console.error(spec, error);
    process.exitCode = 1;
    break;
  } finally {
    await save();
  }
}
