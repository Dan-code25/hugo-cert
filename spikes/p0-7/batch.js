/* global fetch, createImageBitmap, setTimeout, crypto, performance */
import { PDFDocument } from "pdf-lib";
import { Zip, ZipPassThrough } from "fflate";
import { CERTIFICATE_FONTS } from "@/features/certificates/fonts";
import { CERTIFICATE_LIMITS as limits } from "@/features/certificates/certificate-limits";
import { acceptsAspect, acceptsImage } from "../p0-6/bounds.js";
import { contain, fit, openFace, pt } from "../p0-6/probe.js";
import { drawShapedName, finishNameFont } from "../p0-6/pdf.js";

const fixtures = "/tests/fixtures/";
const chunkBytes = 1024 * 1024;
const archiveName = "certificates_2026-12-01.zip";
const yieldTask = () => new Promise((resolve) => setTimeout(resolve, 0));

const templates = {
  png: ["template-a4-landscape.png", "image/png", 297, 210],
  jpg: ["template-a4-portrait.jpg", "image/jpeg", 210, 297],
};

async function localFile(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url}: ${response.status}`);
  return response.blob();
}

export async function fixtureInput(format, count, scenario) {
  const [file, mime, width, height] = templates[format];
  const csv = await (
    await localFile(fixtures + `participants-${count}.csv`)
  ).text();
  const [header, ...records] = csv.trimEnd().split("\r\n");
  if (header !== "Full Name,Reference")
    throw new Error("Unexpected fixture header");
  // These fixtures use single-line names and a fixed synthetic reference field.
  const rows = records.flatMap((record, index) => {
    if (!record) return [];
    const match = /^(?:"([^"]+)"|([^",]+)),(SYN-\d{3})$/u.exec(record);
    if (!match) throw new Error(`Unexpected record on CSV line ${index + 2}`);
    const [, quoted, plain, reference] = match;
    return [{ row: index + 1, reference, name: quoted ?? plain }];
  });
  if (rows.length !== count || count > limits.maxParticipants)
    throw new Error("Unexpected participant count");
  if (scenario === "glyph") rows[9].name = "Sample 😀 漢字";
  if (scenario === "fidelity") {
    [
      "Sofia Flores-Clifford",
      "Sofia Soﬁa Ava\u00a0Vera",
      "Nguye\u0302\u0303n",
      "Pen\u0303a",
      "Sofia Flores-Clifford",
    ].forEach((name, index) => {
      rows[index + 5].name = name;
    });
  }
  return {
    template: { url: fixtures + file, mime, width, height },
    fontUrl: CERTIFICATE_FONTS.find(({ id }) => id === "lora").faces[0]
      .assetUrl,
    area: { x: 10, y: 100, width: 190, height: 18, size: 24 },
    rows,
  };
}

function filename({ row, name }) {
  const base = name.replace(/[^\p{L}\p{M}\p{N}]+/gu, "_").replace(/^_|_$/g, "");
  const capped = [...base].slice(0, limits.maxFilenameBaseChars).join("");
  return `${String(row).padStart(limits.minFilenameRowDigits, "0")}_${capped || "participant"}.pdf`;
}

async function digest(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function prepare({ template, fontUrl, area, rows }, signal, progress) {
  const [art, fontBlob] = await Promise.all([
    localFile(template.url),
    localFile(fontUrl),
  ]);
  const bitmap = await createImageBitmap(art);
  const { width, height } = bitmap;
  bitmap.close();
  signal.throwIfAborted();
  if (
    art.type !== template.mime ||
    !acceptsImage(width, height, art.size) ||
    !acceptsAspect(width, height, template.width, template.height)
  ) {
    throw new Error("Template fails image bounds");
  }
  const seed = await PDFDocument.create();
  const page = seed.addPage([pt(template.width), pt(template.height)]);
  const artwork = await art.arrayBuffer();
  signal.throwIfAborted();
  progress({ phase: "preparing", count: 0, bytes: 0, milestone: "embed" });
  const image =
    template.mime === "image/png"
      ? await seed.embedPng(artwork)
      : await seed.embedJpg(artwork);
  page.drawImage(
    image,
    contain(page.getWidth(), page.getHeight(), width, height),
  );
  await seed.flush();

  const fontBytes = new Uint8Array(await fontBlob.arrayBuffer());
  const font = openFace(fontBytes);
  const layouts = [];
  for (const { row, name } of rows) {
    const layout = fit(font, name, area.size, pt(area.width), pt(area.height));
    if (layout.missing)
      throw new Error(
        `Row ${row} is missing glyphs: ${layout.missing.join(" ")}`,
      );
    if (layout.overflow) throw new Error(`Row ${row} overflows at 12 pt`);
    layouts.push(layout);
    if (layouts.length % 10 === 0) {
      await yieldTask();
      signal.throwIfAborted();
    }
  }
  const fontSha256 = await digest(fontBytes);
  return {
    seed,
    layouts,
    fontBytes,
    font,
    art: { width, height, bytes: art.size },
    fontSha256,
  };
}

async function renderPdf({ seed, font, fontBytes }, { name }, layout, area) {
  const pdf = await PDFDocument.create();
  const [page] = await pdf.copyPages(seed, [0]);
  pdf.addPage(page);
  pdf.registerFontkit({ create: () => font });
  const embedded = await pdf.embedFont(fontBytes, { subset: true });
  const face = { embedded, codes: new Map() };
  const x =
    pt(area.x) + (pt(area.width) - layout.occupiedWidth) / 2 - layout.left;
  const baseline = pt(area.y) + layout.baseline;
  drawShapedName(page, face, name, layout, x, page.getHeight() - baseline);
  await finishNameFont(face);
  return pdf.save();
}

async function stagePdfs(
  directory,
  prepared,
  snapshot,
  signal,
  scenario,
  progress,
) {
  const handle = await directory.getFileHandle("pdfs.tmp", { create: true });
  const writer = await handle.createWritable();
  const entries = [];
  let pdfBytes = 0;
  let minPdfBytes = Infinity;
  let maxPdfBytes = 0;
  let maxPdfMs = 0;
  try {
    for (const [index, row] of snapshot.rows.entries()) {
      signal.throwIfAborted();
      if (scenario === "pdf-error" && index === 10)
        throw new Error("Injected PDF failure");
      const start = performance.now();
      const bytes = await renderPdf(
        prepared,
        row,
        prepared.layouts[index],
        snapshot.area,
      );
      maxPdfMs = Math.max(maxPdfMs, performance.now() - start);
      signal.throwIfAborted();
      await writer.write(bytes);
      entries.push({
        name: filename(row),
        offset: pdfBytes,
        size: bytes.length,
      });
      pdfBytes += bytes.length;
      minPdfBytes = Math.min(minPdfBytes, bytes.length);
      maxPdfBytes = Math.max(maxPdfBytes, bytes.length);
      progress({ phase: "generation", count: entries.length, bytes: pdfBytes });
      await yieldTask();
    }
    signal.throwIfAborted();
    await writer.close();
    return { handle, entries, pdfBytes, minPdfBytes, maxPdfBytes, maxPdfMs };
  } catch (error) {
    await writer.abort();
    throw error;
  }
}

async function packageZip(directory, staged, signal, scenario, progress) {
  const input = await staged.handle.getFile();
  const handle = await directory.getFileHandle(archiveName, { create: true });
  const writer = await handle.createWritable();
  const chunks = [];
  let sealed = false;
  let bytesWritten = 0;
  const zip = new Zip((error, bytes, final) => {
    if (error) throw error;
    chunks.push(bytes);
    sealed = final;
  });
  async function drain() {
    for (const bytes of chunks) {
      signal.throwIfAborted();
      // fflate's streaming writer uses classic ZIP's 32-bit offsets.
      if (bytesWritten + bytes.length >= 0xffffffff)
        throw new Error("Output exceeds the classic ZIP size limit");
      await writer.write(bytes);
      bytesWritten += bytes.length;
    }
    chunks.length = 0;
  }
  try {
    for (const [index, { name, offset, size }] of staged.entries.entries()) {
      signal.throwIfAborted();
      if (scenario === "zip-error" && index === 10)
        throw new Error("Injected ZIP failure");
      const entry = new ZipPassThrough(name);
      entry.mtime = new Date(2026, 11, 1);
      zip.add(entry);
      for (let start = 0; start < size; start += chunkBytes) {
        const end = Math.min(start + chunkBytes, size);
        const bytes = await input
          .slice(offset + start, offset + end)
          .arrayBuffer();
        signal.throwIfAborted();
        entry.push(new Uint8Array(bytes), end === size);
        await drain();
      }
      progress({ phase: "packaging", count: index + 1, bytes: bytesWritten });
      await yieldTask();
    }
    signal.throwIfAborted();
    zip.end();
    if (!sealed) throw new Error("Incomplete ZIP");
    await drain();
    await writer.close();
    signal.throwIfAborted();
    return handle.getFile();
  } catch (error) {
    zip.terminate();
    await writer.abort();
    throw error;
  }
}

export async function runBatch(directory, input, signal, scenario, progress) {
  const snapshot = Object.freeze({
    template: Object.freeze({ ...input.template }),
    area: Object.freeze({ ...input.area }),
    fontUrl: input.fontUrl,
    rows: Object.freeze(input.rows.map((row) => Object.freeze({ ...row }))),
  });
  signal.throwIfAborted();
  const started = performance.now();
  progress({ phase: "preparing", count: 0, bytes: 0 });
  const prepared = await prepare(snapshot, signal, progress);
  const generatedAt = performance.now();
  await progress({ phase: "generation", count: 0, bytes: 0 });
  signal.throwIfAborted();
  const staged = await stagePdfs(
    directory,
    prepared,
    snapshot,
    signal,
    scenario,
    progress,
  );
  const packagedAt = performance.now();
  progress({ phase: "packaging", count: 0, bytes: 0 });
  const file = await packageZip(directory, staged, signal, scenario, progress);
  const finishedAt = performance.now();
  const { pdfBytes, minPdfBytes, maxPdfBytes, maxPdfMs } = staged;
  return {
    file,
    measures: {
      preparingMs: generatedAt - started,
      generationMs: packagedAt - generatedAt,
      packagingMs: finishedAt - packagedAt,
      totalMs: finishedAt - started,
      pdfBytes,
      minPdfBytes,
      maxPdfBytes,
      maxPdfMs,
      zipBytes: file.size,
      artwork: prepared.art,
      fontSha256: prepared.fontSha256,
      shrunk: prepared.layouts.flatMap(({ size }, index) =>
        size === snapshot.area.size
          ? []
          : [{ row: snapshot.rows[index].row, size }],
      ),
    },
  };
}
