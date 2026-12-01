import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { TextDecoder } from "node:util";

const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

export function verifyParticipants(count, bytes) {
  const csv = utf8.decode(bytes);
  const rows = csv.split("\r\n");
  assert.equal(rows.shift(), "Full Name,Reference");
  assert.equal(rows.pop(), "", "CSV ends in CRLF");
  assert.ok(rows.includes(""), "Completely empty physical row is present");
  const participants = rows.filter(Boolean);
  assert.equal(
    participants.length,
    count,
    "Blank rows do not inflate the fixture count",
  );
  for (const [index, row] of participants.entries()) {
    // The generated fixtures use single-line names and a plain reference field.
    assert.match(
      row,
      /^(?:[^",\r\n]+|"[^"\r\n]+"),SYN-\d{3}$/u,
      `Participant ${index + 1} must have two CSV fields with balanced quotes`,
    );
    assert.ok(row.endsWith(`,SYN-${String(index + 1).padStart(3, "0")}`));
  }
  assert.match(csv, /ñ.*Ñ.*é/u, "Accents survive UTF-8 encoding");
  assert.match(
    csv,
    /\r\n"Sample, Accented Name",SYN-/u,
    "Comma remains quoted",
  );
  assert.match(
    csv,
    /\r\nSample (?:\p{L}+ ){8,}\p{L}+,SYN-/u,
    "Long name remains present",
  );
  assert.equal(
    participants.filter((row) => row.startsWith("Sample Repeat,")).length,
    2,
  );
}

export function verifyEdgeCases(bytes) {
  const csv = utf8.decode(bytes);
  assert.ok(csv.startsWith("\uFEFF"), "Expected a UTF-8 BOM");
  assert.deepEqual(csv.slice(1).split("\r\n"), [
    "Full Name,Full Name,Reference",
    ",Alternate Sample,SYN-EDGE-001",
    "Sample 😀,Alternate Sample,SYN-EDGE-002",
    "Sample 漢字,Alternate Sample,SYN-EDGE-003",
    "",
    "Sample Ñandú,Alternate Sample,SYN-EDGE-004",
    "",
  ]);
}

const templateHashes = new Map([
  [
    "template-a4-landscape.png",
    "b4ebc7c9447a73eebfb73f30af6e41a538432ff40a545599755e0ab961aa4ebd",
  ],
  [
    "template-a4-portrait.jpg",
    "661393775717f828f2df3a40e129902c3ded4a58649b121207585d5acace72d5",
  ],
]);

export function verifyTemplate(name, bytes) {
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    templateHashes.get(name),
    `${name} must match the SHA-256 of the verified template`,
  );
}
