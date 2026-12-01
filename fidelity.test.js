// @vitest-environment node
import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib";
import { CERTIFICATE_FONTS } from "@/features/certificates/fonts";
import { drawShapedName, finishNameFont } from "./spikes/p0-6/pdf.js";
import {
  fit,
  missingGlyphs,
  openFace,
  pt,
  sample,
} from "./spikes/p0-6/probe.js";

function fontBytes({ assetUrl }) {
  return readFileSync(
    "public/" + assetUrl.slice(import.meta.env.BASE_URL.length),
  );
}

for (const family of CERTIFICATE_FONTS) {
  for (const face of family.faces) {
    describe(family.label + " " + face.weight, () => {
      const font = openFace(fontBytes(face));
      it("shapes accented and punctuated names without a .notdef glyph", () => {
        for (const name of [
          sample,
          "Año, O'Neil-José, Žofia Őri",
          "Pen\u0303a",
          "Nguyễn Thị Ánh",
        ]) {
          const result = fit(font, name, 24, 500);
          expect(result.size).toBe(24);
          expect(result.run.glyphs.every(({ id }) => id !== 0)).toBe(true);
        }
      });
      it("returns every distinct unsupported scalar before fitting the name", () => {
        expect(fit(font, sample + "😀漢字😀", 24, 1)).toEqual({
          missing: ["😀", "漢", "字"],
        });
      });
      it("reports the known gaps in U+0100–U+017F", () => {
        const block = Array.from({ length: 128 }, (_, i) =>
          String.fromCodePoint(0x100 + i),
        ).join("");
        const gaps = { lora: ["ĸ"], "great-vibes": ["ŉ", "ſ"] };
        expect(missingGlyphs(font, block)).toEqual(gaps[family.id] ?? []);
      });
      it("keeps the complete accented name at the floor or blocks overflow", () => {
        const run = font.layout(sample);
        const width =
          ((Math.max(run.advanceWidth, run.bbox.maxX) -
            Math.min(0, run.bbox.minX)) *
            12) /
          font.unitsPerEm;
        expect(fit(font, sample, 24, width)).toMatchObject({
          size: 12,
          occupiedWidth: width,
        });
        expect(fit(font, sample, 24, width - 0.01)).toEqual({ overflow: true });
      });
    });
  }
}

it("retains a fitting 120 pt selection and rejects a name too wide for 20 mm at 12 pt", () => {
  const face = CERTIFICATE_FONTS[0].faces[0];
  const font = openFace(fontBytes(face));
  expect(fit(font, "Ñ", 120, 200).size).toBe(120);
  expect(fit(font, sample, 120, (20 * 72) / 25.4)).toEqual({ overflow: true });
});

it("keeps Montserrat AVA at 24 pt in a 50 pt box using kerned advances", () => {
  const face = CERTIFICATE_FONTS[0].faces[0];
  const font = openFace(fontBytes(face));
  expect(fit(font, "AVA", 24, 50)).toMatchObject({ size: 24, width: 49.44 });
});

it.each([
  ["great-vibes", "Nguyễn Thị Ánh"],
  ["great-vibes", "Sofia Flores-Clifford"],
  ["great-vibes", "Pen\u0303a"],
  ["lora", "Nguye\u0302\u0303n"],
  ["playfair-display", "Sofia Flores-Clifford"],
  ["playfair-display", "Sofia Soﬁa Ava Vera"],
])(
  "extracts the exact name from the saved %s subset for %s",
  async (id, name) => {
    const bytes = fontBytes(
      CERTIFICATE_FONTS.find((family) => family.id === id).faces[0],
    );
    const font = openFace(bytes);
    const pdf = await PDFDocument.create();
    pdf.registerFontkit({ create: openFace });
    const embedded = await pdf.embedFont(bytes, { subset: true });
    const page = pdf.addPage([500, 200]);
    const layout = fit(font, name, 24, 400, pt(18));
    const nameFont = { embedded, codes: new Map() };
    drawShapedName(page, nameFont, name, layout, 10, 100);
    await finishNameFont(nameFont);
    const saved = await pdf.save();
    const reopened = await PDFDocument.load(saved);
    const leaf = reopened.getPage(0).node;
    const fonts = leaf.Resources().lookup(PDFName.of("Font"), PDFDict);
    const pdfFont = fonts.lookup(fonts.keys()[0], PDFDict);
    const readStream = (stream) =>
      Buffer.from(decodePDFRawStream(stream).decode()).toString("ascii");
    const cmap = readStream(
      pdfFont.lookup(PDFName.of("ToUnicode"), PDFRawStream),
    );
    const mappings = new Map(
      [...cmap.matchAll(/^<([a-f0-9]{4})> <([a-f0-9]+)>$/gim)].map(
        ([, cid, unicode]) => [
          cid.toLowerCase(),
          PDFHexString.of("FEFF" + unicode).decodeText(),
        ],
      ),
    );
    const contents = leaf.Contents();
    const painted = readStream(
      contents instanceof PDFArray
        ? contents.lookup(0, PDFRawStream)
        : contents,
    );
    const decodedName = [...painted.matchAll(/<([a-f0-9]{4})> Tj/gi)]
      .map(([, cid]) => mappings.get(cid.toLowerCase()))
      .join("");
    expect(decodedName).toBe(name);
    expect(saved.byteLength).toBeLessThan(10_000);
  },
);

it("fits real ink inside a 6 mm box and blocks a stacked mark that is too tall at 12 pt", () => {
  const font = openFace(
    fontBytes(
      CERTIFICATE_FONTS.find(({ id }) => id === "great-vibes").faces[0],
    ),
  );
  const height = pt(6);
  const fitName = fit(font, "Nguyễn Thị Ánh", 24, 400, height);
  expect(fitName.size).toBe(13);
  expect(fitName.top).toBeGreaterThanOrEqual(0);
  expect(fitName.bottom).toBeLessThanOrEqual(height);
  expect(
    fit(font, "J\u0301\u0301\u0301\u0301\u0301\u0301", 24, 400, height),
  ).toEqual({ overflow: true });
});

it("counts both negative side bearing and right ink overhang before fitting Great Vibes J", () => {
  const font = openFace(
    fontBytes(
      CERTIFICATE_FONTS.find(({ id }) => id === "great-vibes").faces[0],
    ),
  );
  const available = 16;
  // At 12 pt its advance is 11.664 pt, but the full ink spans 16.044 pt.
  expect(fit(font, "J", 12, available, pt(6))).toEqual({ overflow: true });
  expect(fit(font, "J", 12, 16.05, pt(6))).toMatchObject({
    size: 12,
    left: -0.72,
    occupiedWidth: 16.044,
  });
});
