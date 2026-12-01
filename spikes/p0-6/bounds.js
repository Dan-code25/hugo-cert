/* global OffscreenCanvas, createImageBitmap, Blob */
import { PDFDocument } from "pdf-lib";
import { CERTIFICATE_LIMITS as limits } from "@/features/certificates/certificate-limits";
import { contain, pt } from "./probe.js";

export function acceptsImage(width, height, bytes) {
  return (
    bytes <= limits.templateBytes &&
    Math.min(width, height) >= limits.minImageSidePx &&
    Math.max(width, height) <= limits.maxImageSidePx &&
    width * height <= limits.maxImagePixels
  );
}

export function acceptsAspect(width, height, pageWidth, pageHeight) {
  // Cross-products keep integer endpoint fixtures at exactly ±2%.
  const target = height * pageWidth;
  return (
    Math.abs(width * pageHeight - target) <=
    limits.aspectRatioTolerance * target
  );
}

export async function checkBounds() {
  const checks = [];
  function check(label, pass) {
    if (!pass) throw new Error("Failed boundary: " + label);
    checks.push(label);
  }

  for (const [w, h, allowed] of [
    [300, 300, true],
    [6000, 300, true],
    [5000, 5000, true],
    [299, 300, false],
    [6001, 300, false],
    [5001, 5000, false],
  ]) {
    const canvas = new OffscreenCanvas(w, h);
    canvas.getContext("2d").fillRect(0, 0, w, h);
    const blob = await canvas.convertToBlob();
    const decoded = await createImageBitmap(blob);
    check(
      `${w}×${h} generated PNG decodes and is ${allowed ? "inside" : "outside"} pixel limits`,
      decoded.width === w &&
        decoded.height === h &&
        acceptsImage(decoded.width, decoded.height, blob.size) === allowed,
    );
    decoded.close();
    canvas.width = 1;
    canvas.height = 1;
  }

  for (const [type, header] of [
    ["image/png", [137, 80, 78, 71, 13, 10, 26, 10]],
    ["image/jpeg", [255, 216, 255, 217]],
  ]) {
    const invalid = new Blob([Uint8Array.from(header)], { type });
    const bitmap = await createImageBitmap(invalid).catch(() => null);
    bitmap?.close();
    check(`${type} signature without image data fails decode`, bitmap === null);
  }
  check(
    "10,000,000-byte arithmetic endpoint",
    acceptsImage(300, 300, 10_000_000),
  );
  check("10,000,001 bytes rejected", !acceptsImage(300, 300, 10_000_001));

  for (const [w, allowed] of [
    [979, false],
    [980, true],
    [1020, true],
    [1021, false],
  ]) {
    check(
      `${w}×1000 versus square passes aspect check: ${allowed}`,
      acceptsAspect(w, 1000, 50, 50) === allowed,
    );
    if (allowed) {
      const image = contain(50, 50, w, 1000);
      check(
        `Contain preserves ${w}×1000 proportions at the tolerance endpoint`,
        image.x >= 0 &&
          image.y >= 0 &&
          image.height <= 50 &&
          image.width <= 50 &&
          Math.abs(image.width / image.height - w / 1000) < 1e-12,
      );
    }
  }

  const pdf = await PDFDocument.create();
  const sizes = [
    [limits.minPageSideMm, limits.minPageSideMm],
    [50 + limits.pagePrecisionMm, 50 + limits.pageStepMm],
    [limits.maxPageSideMm, limits.maxPageSideMm],
  ];
  for (const [w, h] of sizes) {
    const page = pdf.addPage([pt(w), pt(h)]);
    const width = pt(limits.minAreaWidthMm);
    const height = pt(limits.minAreaHeightMm);
    page.drawRectangle({ x: page.getWidth() - width, y: 0, width, height });
    check(
      `20×6 mm area touches bottom-right edges inside ${w}×${h} mm page`,
      width <= page.getWidth() && height <= page.getHeight(),
    );
  }
  const saved = await PDFDocument.load(await pdf.save());
  for (const [i, page] of saved.getPages().entries()) {
    const [w, h] = sizes[i];
    check(
      `${w}×${h} mm PDF media box round-trips`,
      Math.abs(page.getWidth() - pt(w)) < 1e-8 &&
        Math.abs(page.getHeight() - pt(h)) < 1e-8,
    );
  }
  return checks;
}
