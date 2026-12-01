/* global document, window, fetch, createImageBitmap, URL, Blob, crypto */
import { PDFDocument } from "pdf-lib";
import { CERTIFICATE_FONTS } from "@/features/certificates/fonts";
import { CERTIFICATE_LIMITS as limits } from "@/features/certificates/certificate-limits";
import { acceptsAspect, acceptsImage, checkBounds } from "./bounds.js";
import { contain, fit, openFace, pt, sample, shapeName } from "./probe.js";
import { drawShapedName, finishNameFont } from "./pdf.js";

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

const complexCases = [
  ["great-vibes400", "Nguyễn Thị Ánh"],
  ["great-vibes400", "Sofia Flores-Clifford"],
  ["great-vibes400", "Pen\u0303a"],
  ["lora400", "Nguye\u0302\u0303n"],
  ["playfair-display400", "Sofia Flores-Clifford"],
  ["playfair-display400", "Sofia Soﬁa Ava Vera"],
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
      const font = openFace(bytes);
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
        bytes,
        latinCoverage,
        font,
        embedded: await pdf.embedFont(bytes, { subset: true }),
        codes: new Map(),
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

  const sheet = addSheet(w, h);
  const artwork = document.createElement("img");
  artwork.alt = "";
  artwork.src = URL.createObjectURL(blob);
  await artwork.decode();
  sheet.append(artwork);
  return { page, sheet, pixels, sha256: await sha256(bytes) };
}

function addSheet(w, h) {
  const sheet = document.createElement("section");
  sheet.style.cssText = `width:${w}mm;height:${h}mm`;
  document.querySelector("main").append(sheet);
  return sheet;
}

function placeName(
  page,
  sheet,
  face,
  { name, index, floor, shallow = false, maxWidthMm = 220 },
) {
  const { font, cssName, embedded, assetUrl, sha256, latinCoverage } = face;
  const { left: leftUnits, right: rightUnits } = shapeName(font, name);
  const floorWidth = ((rightUnits - leftUnits) * 12.5) / font.unitsPerEm;
  const minWidth = pt(limits.minAreaWidthMm);
  const areaWidth = floor ? Math.max(minWidth, floorWidth) : pt(maxWidthMm);
  const selectedPt = floor && floorWidth < minWidth ? 12 : 24;
  const areaHeight = pt(shallow ? limits.minAreaHeightMm : 18);
  const layout = fit(font, name, selectedPt, areaWidth, areaHeight);
  const { size, width, occupiedWidth, left, top, bottom } = layout;
  if (size !== (floor ? 12 : 24)) throw new Error(`Unexpected fit: ${cssName}`);
  const align = ["left", "center", "right"][index % 3];
  const areaX = pt(30);
  const areaY = pt(16 + (maxWidthMm === 220 ? 19 : 18) * index);
  const x = areaX + (areaWidth - occupiedWidth) * [0, 0.5, 1][index % 3] - left;
  const baseline = areaY + layout.baseline;

  const area = document.createElement("div");
  area.className = "area";
  area.style.cssText = `left:${areaX}pt;top:${areaY}pt;width:${areaWidth}pt;height:${areaHeight}pt`;
  if (shallow) area.style.outline = "1px solid #c0c0c0";
  const line = document.createElement("span");
  line.className = "line";
  line.style.cssText = `font:${size}pt ${cssName};left:${x - areaX}pt;top:0`;
  const text = document.createTextNode(name);
  const marker = document.createElement("i");
  line.append(text, marker);
  area.append(line);
  sheet.append(area);

  const pointsPerPx = 72 / 96;
  const areaRect = area.getBoundingClientRect();
  const ascent =
    (marker.getBoundingClientRect().top - areaRect.top) * pointsPerPx;
  line.style.top = `${layout.baseline - ascent}pt`;
  const range = document.createRange();
  range.selectNodeContents(text);
  const rect = range.getBoundingClientRect();
  const origin = sheet.getBoundingClientRect();

  const glyphs = drawShapedName(
    page,
    face,
    name,
    layout,
    x,
    page.getHeight() - baseline,
  );
  return {
    name,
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
    occupiedWidth,
    left,
    top,
    bottom,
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
    nominalWidth: embedded.widthOfTextAtSize(layout.display, size),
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
  pdf.registerFontkit({ create: openFace });
  const faces = await loadFaces(pdf);
  const pages = [];
  for (const [index, template] of templates.entries()) {
    const { page, sheet, pixels, sha256 } = await placeTemplate(pdf, template);
    const rows = faces.map((face, i) =>
      placeName(page, sheet, face, {
        name: sample,
        index: i,
        floor: index === 1,
      }),
    );
    const { width, height } = sheet.getBoundingClientRect();
    pages.push({ ...template, pixels, sha256, domPage: [width, height], rows });
  }
  const w = limits.a4ShortSideMm;
  const h = 220;
  const page = pdf.addPage([pt(w), pt(h)]);
  const sheet = addSheet(w, h);
  const complexFaces = complexCases.map(([cssName, name]) => ({
    face: faces.find((face) => face.cssName === cssName),
    name,
  }));
  const rows = [false, true].flatMap((floor, group) =>
    complexFaces.map(({ face, name }, i) =>
      placeName(page, sheet, face, {
        name,
        index: group * complexCases.length + i,
        floor,
        shallow: floor,
        maxWidthMm: 150,
      }),
    ),
  );
  const { width, height } = sheet.getBoundingClientRect();
  pages.push({ w, h, domPage: [width, height], rows });

  const fontSizes = [];
  for (const { face, name } of complexFaces) {
    const layout = fit(face.font, name, 24, pt(150), pt(18));
    const sizes = [];
    for (const subset of [false, true]) {
      const single = await PDFDocument.create();
      single.registerFontkit({ create: openFace });
      const embedded = await single.embedFont(face.bytes, { subset });
      const page = single.addPage([pt(210), pt(100)]);
      if (subset) {
        const font = { embedded, codes: new Map() };
        drawShapedName(page, font, name, layout, pt(30), pt(50));
        await finishNameFont(font);
      } else
        page.drawText(name, { font: embedded, size: 24, x: pt(30), y: pt(50) });
      sizes.push((await single.save()).length);
    }
    fontSizes.push({
      face: face.cssName,
      name,
      full: sizes[0],
      subset: sizes[1],
    });
  }
  await Promise.all(faces.map(finishNameFont));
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
    fontSizes,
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
