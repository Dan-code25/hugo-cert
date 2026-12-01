import { writeFileSync } from "node:fs";
import { URL } from "node:url";

function writeCsv(name, lines, bom = "") {
  writeFileSync(
    new URL(name, import.meta.url),
    `${bom}${lines.join("\r\n")}\r\n`,
  );
}

const sampleNames = [
  "Sample Piña Ñandú José",
  '"Sample, Accented Name"',
  "Sample Alexandria Valentina Esperanza Marisol Paloma Rosalinda Catalina Isadora Esmeralda",
  "Sample Repeat",
  "Sample Repeat",
];

for (const count of [100, 500, 501]) {
  const rows = Array.from({ length: count }, (_, index) => {
    const id = String(index + 1).padStart(3, "0");
    return `${sampleNames[index] ?? `Sample Participant ${id}`},SYN-${id}`;
  });
  rows.splice(sampleNames.length, 0, "");
  writeCsv(`participants-${count}.csv`, ["Full Name,Reference", ...rows]);
}

writeCsv(
  "participants-edge-cases.csv",
  [
    "Full Name,Full Name,Reference",
    ",Alternate Sample,SYN-EDGE-001",
    "Sample 😀,Alternate Sample,SYN-EDGE-002",
    "Sample 漢字,Alternate Sample,SYN-EDGE-003",
    "",
    "Sample Ñandú,Alternate Sample,SYN-EDGE-004",
  ],
  "\uFEFF",
);
