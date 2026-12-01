import assert from "node:assert/strict";
import { log } from "node:console";
import { readFileSync } from "node:fs";
import { URL } from "node:url";

const readFixture = (name) => readFileSync(new URL(name, import.meta.url));

for (const count of [100, 500, 501]) {
  const csv = readFixture(`participants-${count}.csv`).toString("utf8");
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

const edgeCases = readFixture("participants-edge-cases.csv");
assert.equal(
  edgeCases.subarray(0, 3).toString("hex"),
  "efbbbf",
  "One UTF-8 BOM",
);
assert.deepEqual(edgeCases.subarray(3).toString("utf8").split("\r\n"), [
  "Full Name,Full Name,Reference",
  ",Alternate Sample,SYN-EDGE-001",
  "Sample 😀,Alternate Sample,SYN-EDGE-002",
  "Sample 漢字,Alternate Sample,SYN-EDGE-003",
  "",
  "Sample Ñandú,Alternate Sample,SYN-EDGE-004",
  "",
]);

const png = readFixture("template-a4-landscape.png");
assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
assert.equal(png.toString("ascii", 12, 16), "IHDR");
assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [3508, 2480]);
assert.ok(
  png.length >= 2_000_000 && png.length <= 5_000_000,
  "Representative PNG size",
);

let pngDensity;
for (let offset = 8; offset < png.length;) {
  const length = png.readUInt32BE(offset);
  if (png.toString("ascii", offset + 4, offset + 8) === "pHYs") {
    pngDensity = [
      png.readUInt32BE(offset + 8),
      png.readUInt32BE(offset + 12),
      png[offset + 16],
    ];
    break;
  }
  offset += length + 12;
}
assert.deepEqual(
  pngDensity,
  [11811, 11811, 1],
  "PNG density is approximately 300 DPI",
);

const jpg = readFixture("template-a4-portrait.jpg");
assert.equal(jpg.readUInt16BE(0), 0xffd8, "JPEG starts with SOI");
assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9, "JPEG ends with EOI");
assert.ok(
  jpg.length >= 2_000_000 && jpg.length <= 5_000_000,
  "Representative JPEG size",
);

let jpgSize;
let jpgDensity;
for (let offset = 2; offset < jpg.length;) {
  const marker = jpg.readUInt16BE(offset);
  if (marker === 0xffda) break;
  if (
    marker === 0xffe0 &&
    jpg.toString("ascii", offset + 4, offset + 9) === "JFIF\0"
  ) {
    jpgDensity = [
      jpg[offset + 11],
      jpg.readUInt16BE(offset + 12),
      jpg.readUInt16BE(offset + 14),
    ];
  }
  if (marker === 0xffc0) {
    jpgSize = [jpg.readUInt16BE(offset + 7), jpg.readUInt16BE(offset + 5)];
  }
  offset += 2 + jpg.readUInt16BE(offset + 2);
}
assert.deepEqual(jpgSize, [2480, 3508], "JPEG records portrait A4 dimensions");
assert.deepEqual(jpgDensity, [1, 300, 300], "JPEG density is 300 DPI");

log(
  "Verified synthetic CSV rows and edge cases, A4 image dimensions, and 300 DPI metadata.",
);
