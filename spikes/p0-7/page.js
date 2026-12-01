/* global document, window, navigator, URL, URLSearchParams, Worker, AbortController, crypto,
          requestAnimationFrame, cancelAnimationFrame, setInterval, clearInterval,
          setTimeout, clearTimeout, PerformanceObserver, performance */
import { fixtureInput, runBatch } from "./batch.js";

const options = new URLSearchParams(window.location.search);
const format = options.get("format") ?? "png";
const count = Number(options.get("count") ?? 100);
const engine = options.get("engine") ?? "main";
const scenario = options.get("scenario") ?? "complete";
const start = document.querySelector("#run");
const cancel = document.querySelector("#cancel");
const edit = document.querySelector("#first-name");
const status = document.querySelector("#status");
const download = document.querySelector("#download");
const release = document.querySelector("#release");
const input = await fixtureInput(format, count, scenario);
edit.value = input.rows[0].name;
edit.disabled = false;
start.disabled = false;
status.textContent = "Ready";

async function inWorker(directory, snapshot, signal, progress) {
  const worker = new Worker(new URL("./worker.js", import.meta.url), {
    type: "module",
  });
  let onAbort;
  try {
    signal.throwIfAborted();
    return await new Promise((resolve, reject) => {
      let preparing = true;
      onAbort = () => {
        if (preparing) {
          worker.terminate();
          reject(signal.reason);
        } else worker.postMessage("cancel");
      };
      signal.addEventListener("abort", onAbort, { once: true });
      worker.onmessage = ({ data }) => {
        if (data.progress) {
          progress(data.progress);
          if (
            data.progress.phase === "generation" &&
            data.progress.count === 0
          ) {
            preparing = false;
            worker.postMessage("generate");
          }
        }
        if (data.result) resolve(data.result);
        if (data.error)
          reject(
            Object.assign(new Error(data.error.message), {
              name: data.error.name,
            }),
          );
      };
      worker.onerror = (event) => reject(new Error(event.message));
      worker.onmessageerror = () =>
        reject(new Error("Worker message could not be decoded"));
      worker.postMessage({ directory, input: snapshot, scenario });
    });
  } finally {
    if (onAbort) signal.removeEventListener("abort", onAbort);
    worker.terminate();
  }
}

function observeUi() {
  const stages = new Map();
  const phaseMarkers = [];
  let phase = "idle";
  const stats = () => {
    if (!stages.has(phase))
      stages.set(phase, {
        frames: 0,
        maxFrameGapMs: 0,
        frameGapsOver100Ms: 0,
        timerTicks: 0,
        maxTimerGapMs: 0,
      });
    return stages.get(phase);
  };
  let lastFrame = performance.now();
  let frame;
  function onFrame(now) {
    const gap = now - lastFrame;
    const current = stats();
    current.frames++;
    current.maxFrameGapMs = Math.max(current.maxFrameGapMs, gap);
    if (gap >= 100) current.frameGapsOver100Ms++;
    lastFrame = now;
    frame = requestAnimationFrame(onFrame);
  }
  frame = requestAnimationFrame(onFrame);
  let lastTick = performance.now();
  const timer = setInterval(() => {
    const now = performance.now();
    const current = stats();
    current.timerTicks++;
    current.maxTimerGapMs = Math.max(current.maxTimerGapMs, now - lastTick);
    lastTick = now;
  }, 16);

  const longTasks = [];
  const observer = new PerformanceObserver((list) =>
    longTasks.push(...list.getEntries()),
  );
  observer.observe({ type: "longtask" });
  return {
    mark(next) {
      if (next === phase) return;
      phase = next;
      phaseMarkers.push({ phase, atMs: performance.now() });
    },
    stop() {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      longTasks.push(...observer.takeRecords());
      observer.disconnect();
      return {
        stages: Object.fromEntries(stages),
        phaseMarkers,
        longTasks: longTasks.map(({ startTime, duration }) => ({
          startTime,
          duration,
        })),
      };
    },
  };
}

start.onclick = async () => {
  delete window.benchmarkReport;
  delete window.cancelAcknowledged;
  input.rows[0].name = edit.value;
  const before = JSON.stringify(input);
  const controller = new AbortController();
  const ui = observeUi();
  const phases = {};
  let cancellation;
  let timer;
  let clickAt;
  let dueAt;
  let phaseAtClick;
  let currentPhase;
  let cleaned = false;
  let report;
  start.disabled = edit.disabled = true;
  const root = await navigator.storage.getDirectory();
  const key = `p0-7-${crypto.randomUUID()}`;
  async function clearFiles() {
    await root.removeEntry(key, { recursive: true });
    try {
      await root.getDirectoryHandle(key);
    } catch (error) {
      if (error.name !== "NotFoundError") throw error;
      cleaned = true;
      return;
    }
    throw new Error("Output directory survived cleanup");
  }
  cancel.disabled = false;
  cancel.onclick = () => {
    clickAt = performance.now();
    phaseAtClick = currentPhase;
    cancel.disabled = true;
    status.textContent = "Canceling";
    controller.abort();
  };
  function progress(event) {
    const { phase, count, bytes, milestone } = event;
    if (!download.hidden) throw new Error("Output exposed before seal");
    phases[phase] = { count, bytes, milestone };
    if (controller.signal.aborted) return;
    currentPhase = phase;
    ui.mark(phase);
    status.textContent = `${phase} ${count}`;
    if (
      (count === 10 || milestone === "embed") &&
      scenario === `cancel-${phase}`
    ) {
      dueAt = performance.now() + 10;
      timer = setTimeout(() => cancel.click(), 10);
    }
  }

  try {
    const directory = await root.getDirectoryHandle(key, { create: true });
    const execute =
      engine === "worker"
        ? inWorker(directory, input, controller.signal, progress)
        : runBatch(directory, input, controller.signal, scenario, progress);
    const { file, measures } = await execute;
    controller.signal.throwIfAborted();
    download.download = file.name;
    download.href = URL.createObjectURL(file);
    download.hidden = false;
    release.hidden = false;
    window.releaseBenchmark = async () => {
      URL.revokeObjectURL(download.href);
      download.removeAttribute("href");
      download.hidden = release.hidden = true;
      await clearFiles();
      start.disabled = edit.disabled = false;
      return cleaned;
    };
    release.onclick = window.releaseBenchmark;
    report = { outcome: "complete", measures };
  } catch (error) {
    const outcome = error.name === "AbortError" ? "canceled" : "failed";
    if (clickAt !== undefined && outcome === "canceled") {
      edit.disabled = false;
      status.textContent = outcome;
      const now = performance.now();
      cancellation = {
        phaseAtClick,
        clickToAckMs: now - clickAt,
        dueToAckMs: dueAt === undefined ? undefined : now - dueAt,
        timerDelayMs: dueAt === undefined ? undefined : clickAt - dueAt,
      };
      window.cancelAcknowledged = cancellation;
    }
    ui.mark("cleanup");
    const cleanupStarted = performance.now();
    await clearFiles();
    const cleanupMs = performance.now() - cleanupStarted;
    start.disabled = edit.disabled = false;
    report = {
      outcome,
      error: { name: error.name, message: error.message },
      cancellation,
      cleanupMs,
    };
  } finally {
    clearTimeout(timer);
    cancel.disabled = true;
    status.textContent = report?.outcome ?? "Cleanup failed";
    window.benchmarkReport = {
      format,
      count,
      engine,
      scenario,
      ...report,
      phases,
      ui: ui.stop(),
      userAgent: navigator.userAgent,
      visibility: document.visibilityState,
      inputPreserved:
        JSON.stringify(input) === before && edit.value === input.rows[0].name,
      inputEditable: !edit.disabled,
      downloadOffered: !download.hidden,
      cleaned,
    };
  }
};
