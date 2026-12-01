/* global self, AbortController */
import { runBatch } from "./batch.js";

const controller = new AbortController();
self.onmessage = async ({ data }) => {
  if (data === "cancel") {
    controller.abort();
    return;
  }
  try {
    const result = await runBatch(
      data.directory,
      data.input,
      controller.signal,
      data.scenario,
      (progress) => self.postMessage({ progress }),
    );
    self.postMessage({ result });
  } catch (error) {
    self.postMessage({ error: { name: error.name, message: error.message } });
  }
};
