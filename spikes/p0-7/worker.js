/* global self, AbortController */
import { runBatch } from "./batch.js";

const controller = new AbortController();
let startGeneration;
self.onmessage = async ({ data }) => {
  if (data === "cancel") {
    controller.abort();
    return;
  }
  if (data === "generate") {
    startGeneration();
    return;
  }
  try {
    const result = await runBatch(
      data.directory,
      data.input,
      controller.signal,
      data.scenario,
      (progress) => {
        self.postMessage({ progress });
        // Wait until the page leaves the phase where it can hard-stop the worker.
        if (progress.phase === "generation" && progress.count === 0) {
          return new Promise((resolve) => {
            startGeneration = resolve;
          });
        }
      },
    );
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: { name: error.name, message: error.message } });
  }
};
