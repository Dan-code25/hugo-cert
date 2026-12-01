/* global document, window, fetch, createImageBitmap, URL, Blob, crypto */
import fontkit from "@pdf-lib/fontkit";
import {
  PDFDocument,
  PDFHexString,
  beginText,
  endText,
  setFillingRgbColor,
  setFontAndSize,
  setTextMatrix,
  showText,
} from "pdf-lib";
import { CERTIFICATE_FONTS } from "@/features/certificates/fonts";
import { CERTIFICATE_LIMITS as limits } from "@/features/certificates/certificate-limits";
import { acceptsAspect, acceptsImage, checkBounds } from "./bounds.js";
import { contain, fit, pt, sample } from "./probe.js";

const latinBlocks = [
  [0x100, 0x17f], // Latin Extended-A
  [0x180, 0x24f], // Latin Extended-B
  [0x1e00, 0x1eff], // Latin Extended Additional
];

const templates = [
  {
    file: "template-a4-landscape.png",
    format: "image/png",
    w: limits.a4LongSideMm,
    h: limits.a4ShortSideMm,
  },
  {
    file: "template-a4-portrait.jpg",
    format: "image/jpeg",
    w: limits.a4ShortSideMm,
    h: limits.a4LongSideMm,
  },
];

async function localBlob(url) {
  const response = await fetch(url);
  if (!response.ok)
    throw new Error(`Could not load ${url}: ${response.status}`);
  return response.blob();
}

async function sha256(bytes) {
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function loadFaces(pdf) {
  const faces = [];
  const css = document.createElement("style");
  document.head.append(css);
  for (const family of CERTIFICATE_FONTS) {
    for (const { assetUrl, weight } of family.faces) {
      const blob = await localBlob(assetUrl);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      const cssName = family.id + weight;
      css.sheet.insertRule(
        `@font-face { font-family: ${cssName}; src: url(${URL.createObjectURL(blob)}) format("truetype"); }`,
      );
      const [loaded] = await document.fonts.load(`24pt ${cssName}`, sample);
      if (loaded?.status !== "loaded")
        throw new Error(`Font failed to load: ${cssName}`);
      const font = fontkit.create(bytes);
      const latinCoverage = latinBlocks.map(
        ([first, last]) =>
          Array.from({ length: last - first + 1 }, (_, i) => first + i).filter(
            (codePoint) => font.hasGlyphForCodePoint(codePoint),
          ).length,
      );
      faces.push({
        cssName,
        assetUrl,
        sha256: await sha256(bytes),
        latinCoverage,
        font,
        embedded: await pdf.embedFont(bytes, { subset: false }),
      });
    }
  }
  return faces;
}

async function placeTemplate(pdf, { file, format, w, h }) {
  const blob = await localBlob("/tests/fixtures/" + file);
  if (blob.type !== format || blob.size > limits.templateBytes)
    throw new Error(`Invalid template: ${file}`);
  const bitmap = await createImageBitmap(blob);
  const pixels = {
    width: bitmap.width,
    height: bitmap.height,
    bytes: blob.size,
  };
  bitmap.close();
  if (
    !acceptsImage(pixels.width, pixels.height, pixels.bytes) ||
    !acceptsAspect(pixels.width, pixels.height, w, h)
  ) {
    throw new Error(`Template exceeds bounds: ${file}`);
  }

  const page = pdf.addPage([pt(w), pt(h)]);
  const bytes = await blob.arrayBuffer();
  const image =
    format === "image/jpeg"
      ? await pdf.embedJpg(bytes)
      : await pdf.embedPng(bytes);
  const placement = contain(pt(w), pt(h), pixels.width, pixels.height);
  page.drawImage(image, placement);

  const sheet = document.createElement("section");
  sheet.style.cssText = `width:${w}mm;height:${h}mm`;
  const artwork = document.createElement("img");
  artwork.alt = "";
  artwork.src = URL.createObjectURL(blob);
  await artwork.decode();
  sheet.append(artwork);
  document.querySelector("main").append(sheet);
  return { page, sheet, pixels, sha256: await sha256(bytes) };
}

function placeName(
  page,
  sheet,
  { font, cssName, embedded, assetUrl, sha256, latinCoverage },
  index,
  floor,
) {
  const selectedPt = 24;
  const areaWidth = floor
    ? (font.layout(sample).advanceWidth * 12.5) / font.unitsPerEm
    : pt(220);
  const { run, size, width } = fit(font, sample, selectedPt, areaWidth);
  if (size !== (floor ? 12 : 24)) throw new Error(`Unexpected fit: ${cssName}`);
  const align = ["left", "center", "right"][index % 3];
  const areaX = pt(30);
  const areaY = pt(16 + 19 * index);
  const areaHeight = pt(18);
  const x = areaX + (areaWidth - width) * [0, 0.5, 1][index % 3];
  const baseline = areaY + pt(12);

  const area = document.createElement("div");
  area.className = "area";
  area.style.cssText = `left:${areaX}pt;top:${areaY}pt;width:${areaWidth}pt;height:${areaHeight}pt`;
  const line = document.createElement("span");
  line.className = "line";
  line.style.cssText = `font:${size}pt ${cssName};text-align:${align};top:0`;
  const text = document.createTextNode(sample);
  const marker = document.createElement("i");
  line.append(text, marker);
  area.append(line);
  sheet.append(area);

  const pointsPerPx = 72 / 96;
  const areaRect = area.getBoundingClientRect();
  const ascent =
    (marker.getBoundingClientRect().top - areaRect.top) * pointsPerPx;
  line.style.top = `calc(12mm - ${ascent}pt)`;
  const range = document.createRange();
  range.selectNodeContents(text);
  const rect = range.getBoundingClientRect();
  const origin = sheet.getBoundingClientRect();

  const key = page.node.newFontDictionary(embedded.name, embedded.ref);
  page.pushOperators(
    beginText(),
    setFontAndSize(key, size),
    setFillingRgbColor(176 / 255, 0, 224 / 255),
  );
  // Store the shaped offsets and advances explicitly. drawText uses nominal glyph advances.
  let pen = x;
  const unit = size / font.unitsPerEm;
  const glyphs = run.glyphs.map((glyph, index) => {
    const position = run.positions[index];
    const glyphX = pen + position.xOffset * unit;
    const glyphY = page.getHeight() - baseline + position.yOffset * unit;
    const cid = glyph.id.toString(16).padStart(4, "0");
    page.pushOperators(
      setTextMatrix(1, 0, 0, 1, glyphX, glyphY),
      showText(PDFHexString.of(cid)),
    );
    pen += position.xAdvance * unit;
    return { cid, x: glyphX, y: glyphY };
  });
  page.pushOperators(endText());
  return {
    cssName,
    assetUrl,
    sha256,
    latinCoverage,
    align,
    selectedPt,
    size,
    areaX,
    areaY,
    areaWidth,
    areaHeight,
    x,
    baseline,
    width,
    glyphs,
    lines: range.getClientRects().length,
    domArea: [
      areaRect.left - origin.left,
      areaRect.top - origin.top,
      areaRect.width,
      areaRect.height,
    ].map((px) => px * pointsPerPx),
    domBaseline:
      (marker.getBoundingClientRect().top - origin.top) * pointsPerPx,
    domX: (rect.left - origin.left) * pointsPerPx,
    domWidth: rect.width * pointsPerPx,
    nominalWidth: embedded.widthOfTextAtSize(sample, size),
  };
}

function download(label, filename, blob) {
  const link = document.createElement("a");
  link.textContent = label;
  link.download = filename;
  link.href = URL.createObjectURL(blob);
  return link;
}

async function run() {
  const bounds = await checkBounds();
  const pdf = await PDFDocument.create();
  pdf.setCreationDate(new Date(0));
  pdf.setModificationDate(new Date(0));
  pdf.registerFontkit(fontkit);
  const faces = await loadFaces(pdf);
  const pages = [];
  for (const [index, template] of templates.entries()) {
    const { page, sheet, pixels, sha256 } = await placeTemplate(pdf, template);
    const rows = faces.map((face, i) =>
      placeName(page, sheet, face, i, index === 1),
    );
    const { width, height } = sheet.getBoundingClientRect();
    pages.push({ ...template, pixels, sha256, domPage: [width, height], rows });
  }
  const browserVersion =
    await window.navigator.userAgentData?.getHighEntropyValues([
      "fullVersionList",
    ]);
  const report = {
    sample,
    browser: window.navigator.userAgent,
    browserVersion: browserVersion?.fullVersionList,
    dpr: window.devicePixelRatio,
    bounds,
    pages,
  };
  document.querySelector("output").replaceChildren(
    download(
      "Download comparison PDF",
      "p0-6.pdf",
      new Blob([await pdf.save()], { type: "application/pdf" }),
    ),
    " · ",
    download(
      "Download measurements JSON",
      "p0-6.json",
      new Blob([JSON.stringify(report, null, 2)], {
        type: "application/json",
      }),
    ),
  );
}

run().catch((error) => {
  document.querySelector("output").textContent = error.stack;
});
