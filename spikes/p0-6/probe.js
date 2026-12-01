import fontkit from "@pdf-lib/fontkit";
import { CERTIFICATE_LIMITS as limits } from "@/features/certificates/certificate-limits";

export const sample = "AVA Ñandú–Peña, Łukáš O’Neil";
export const pt = (mm) => (mm * 72) / 25.4;
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function openFace(bytes) {
  const font = fontkit.create(bytes);
  const getGlyph = font.getGlyph.bind(font);
  // fontkit caches by glyph ID. Keep each call's scalars on its own glyph view.
  font.getGlyph = (id, scalars) => {
    const glyph = getGlyph(id, scalars);
    return scalars && glyph.codePoints !== scalars
      ? Object.create(glyph, { codePoints: { value: scalars } })
      : glyph;
  };
  return font;
}

export function missingGlyphs(font, text) {
  return [
    ...new Set(
      [...text].filter(
        (character) => !font.hasGlyphForCodePoint(character.codePointAt(0)),
      ),
    ),
  ];
}

export function shapeName(font, name) {
  const missing = missingGlyphs(font, name);
  if (missing.length) return { missing };
  const sourceScalars = [];
  const displayScalars = [];
  for (const { segment } of graphemes.segment(name)) {
    const composed = segment.normalize("NFC");
    if (
      [...composed].length === 1 &&
      font.hasGlyphForCodePoint(composed.codePointAt(0))
    ) {
      displayScalars.push(composed);
      sourceScalars.push(segment);
    } else {
      displayScalars.push(...segment);
      sourceScalars.push(...segment);
    }
  }
  const display = displayScalars.join("");
  const run = font.layout(display);
  let cursor = 0;
  const glyphText = run.glyphs.map(({ id, codePoints }) => {
    const end = cursor + codePoints.length;
    if (
      id === 0 ||
      !codePoints.length ||
      String.fromCodePoint(...codePoints) !==
        displayScalars.slice(cursor, end).join("")
    ) {
      throw new Error("Unmapped or reordered shaped glyph");
    }
    const text = sourceScalars.slice(cursor, end).join("");
    cursor = end;
    return text;
  });
  if (cursor !== sourceScalars.length)
    throw new Error("Incomplete shaped name");
  const { minX, maxX, minY, maxY } = run.bbox;
  const left = Math.min(0, minX);
  const right = Math.max(run.advanceWidth, maxX);
  return { display, run, glyphText, left, right, minY, maxY };
}

export function fit(font, name, selectedPt, widthPt, heightPt = Infinity) {
  const shape = shapeName(font, name);
  if (shape.missing) return shape;
  const { run, left, right, minY, maxY } = shape;
  for (
    let size = selectedPt;
    size >= limits.shrinkFloorPt;
    size -= limits.fontStepPt
  ) {
    const unit = size / font.unitsPerEm;
    const occupiedWidth = ((right - left) * size) / font.unitsPerEm;
    const height = (maxY - minY) * unit;
    if (occupiedWidth > widthPt || height > heightPt) continue;
    const top = (heightPt - height) / 2;
    return {
      ...shape,
      size,
      unit,
      run,
      width: run.advanceWidth * unit,
      occupiedWidth,
      left: left * unit,
      top,
      bottom: top + height,
      baseline: top + maxY * unit,
    };
  }
  return { overflow: true };
}

export function contain(pageWidth, pageHeight, imageWidth, imageHeight) {
  const scale = Math.min(pageWidth / imageWidth, pageHeight / imageHeight);
  const width = imageWidth * scale;
  const height = imageHeight * scale;
  return {
    x: (pageWidth - width) / 2,
    y: (pageHeight - height) / 2,
    width,
    height,
  };
}
