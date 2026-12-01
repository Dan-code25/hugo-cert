import { CERTIFICATE_LIMITS as limits } from "@/features/certificates/certificate-limits";

export const sample = "AVA Ñandú–Peña, Łukáš O’Neil";
export const pt = (mm) => (mm * 72) / 25.4;

export function missingGlyphs(font, text) {
  return [
    ...new Set(
      [...text].filter(
        (character) => !font.hasGlyphForCodePoint(character.codePointAt(0)),
      ),
    ),
  ];
}

export function fit(font, name, selectedPt, widthPt) {
  const missing = missingGlyphs(font, name);
  if (missing.length) return { missing };
  const run = font.layout(name);
  if (run.glyphs.some(({ id }) => id === 0))
    throw new Error("Unmapped shaped glyph");
  for (
    let size = selectedPt;
    size >= limits.shrinkFloorPt;
    size -= limits.fontStepPt
  ) {
    const width = (run.advanceWidth * size) / font.unitsPerEm;
    if (width <= widthPt) return { size, width, run };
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
