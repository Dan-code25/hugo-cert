// @vitest-environment node
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { URL } from "node:url";
import { expect, it } from "vitest";
import {
  verifyEdgeCases,
  verifyParticipants,
  verifyTemplate,
} from "./verify-fixtures.mjs";

const readFixture = (name) => readFileSync(new URL(name, import.meta.url));
const landscape = "template-a4-landscape.png";
const portrait = "template-a4-portrait.jpg";
const participants = "participants-100.csv";
const edgeCases = "participants-edge-cases.csv";

it.each([100, 500, 501])("verifies the %i-participant CSV", (count) => {
  verifyParticipants(count, readFixture(`participants-${count}.csv`));
});

it("verifies the BOM and cases in the edge-case CSV", () => {
  verifyEdgeCases(readFixture(edgeCases));
});

it.each([landscape, portrait])("verifies checked-in %s bytes", (name) => {
  verifyTemplate(name, readFixture(name));
});

it("rejects a zeroed PNG payload after its density metadata", () => {
  const bytes = readFixture(landscape);
  bytes.fill(0, 83);
  expect(() => verifyTemplate(landscape, bytes)).toThrow(/SHA-256/u);
});

it("rejects a zeroed JPEG scan with its EOI marker intact", () => {
  const bytes = readFixture(portrait);
  const sos = bytes.indexOf("\xff\xda", 2, "latin1");
  expect(sos).toBeGreaterThan(0);
  bytes.fill(0, sos + 2 + bytes.readUInt16BE(sos + 2), bytes.length - 2);
  expect(() => verifyTemplate(portrait, bytes)).toThrow(/SHA-256/u);
});

it("rejects an invalid UTF-8 byte in a regular CSV row", () => {
  const bytes = readFixture(participants);
  const row = bytes.indexOf("Sample Participant 010");
  expect(row).toBeGreaterThan(0);
  bytes[row] = 0xff;
  expect(() => verifyParticipants(100, bytes)).toThrow(/UTF-8/iu);
});

it.each(["Sample, Participant 010", '"Sample Participant 010'])(
  "rejects the malformed CSV input %s",
  (name) => {
    const bytes = readFixture(participants);
    const csv = bytes.toString("utf8").replace("Sample Participant 010", name);
    expect(() => verifyParticipants(100, Buffer.from(csv))).toThrow(
      /two CSV fields/u,
    );
  },
);

it("rejects the edge-case CSV with its BOM removed", () => {
  expect(() => verifyEdgeCases(readFixture(edgeCases).subarray(3))).toThrow(
    /BOM/u,
  );
});
