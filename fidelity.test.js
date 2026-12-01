// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import fontkit from "@pdf-lib/fontkit";
import { CERTIFICATE_FONTS } from "@/features/certificates/fonts";
import { fit, missingGlyphs, sample } from "./spikes/p0-6/probe.js";

for (const family of CERTIFICATE_FONTS) {
  for (const face of family.faces) {
    describe(family.label + " " + face.weight, () => {
      const font = fontkit.create(readFileSync("public" + face.assetUrl));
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
        const width = (font.layout(sample).advanceWidth * 12) / font.unitsPerEm;
        expect(fit(font, sample, 24, width)).toMatchObject({ size: 12, width });
        expect(fit(font, sample, 24, width - 0.01)).toEqual({ overflow: true });
      });
    });
  }
}

it("retains a fitting 120 pt selection and rejects a name too wide for 20 mm at 12 pt", () => {
  const face = CERTIFICATE_FONTS[0].faces[0];
  const font = fontkit.create(readFileSync("public" + face.assetUrl));
  expect(fit(font, "Ñ", 120, 200).size).toBe(120);
  expect(fit(font, sample, 120, (20 * 72) / 25.4)).toEqual({ overflow: true });
});

it("keeps Montserrat AVA at 24 pt in a 50 pt box using kerned advances", () => {
  const face = CERTIFICATE_FONTS[0].faces[0];
  const font = fontkit.create(readFileSync("public" + face.assetUrl));
  expect(fit(font, "AVA", 24, 50)).toMatchObject({ size: 24, width: 49.44 });
});
