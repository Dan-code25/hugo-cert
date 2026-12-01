# P0-6 validation with the supplied Canva JPEG

On 2026-12-01, the supplied `Canva_sample.jpg` passed the image limits and preview-to-PDF fidelity checks below. This run used the [reviewed P0-6 renderer](p0-6-fidelity.md) with a local file input and synthetic Filipino-style names.

## Artwork and page setup

- Progressive 8-bit RGB JPEG, 2000 × 1414 px, 2.828 MP, 436,214 bytes. SHA-256 `96255d919155a11617667897e10406306f01f64d51ca36193ef54e06497c0b22`.
- Pillow reported JFIF 1.01 with unitless 1:1 density, no EXIF orientation or physical resolution, and no embedded ICC profile. The intended paper size was unspecified.
- Headless Chrome 158.0.8127.37 on Windows decoded the local file with `createImageBitmap` and `HTMLImageElement.decode()`. The JPEG signature and browser MIME type matched. The file passed the [configured limits](../src/features/certificates/certificate-limits.ts) of 10,000,000 bytes, 300–6000 px per side, and 25,000,000 pixels.

| Test page                  | Relative aspect difference | Result                                                                     |
| -------------------------- | -------------------------- | -------------------------------------------------------------------------- |
| A4 landscape, 297 × 210 mm | 0.010001%                  | Passes ±2%. Proportional contain leaves 0.0105 mm at the top and bottom.   |
| Custom, 200 × 141.4 mm     | 0%                         | Passes the 50–1000 mm limits and 0.1 mm precision. Artwork fills the page. |
| A4 portrait, 210 × 297 mm  | 100.040412%                | Fails ±2%. This page was excluded from generation.                         |

The custom dimensions were a test choice that preserves the exact 1000:707 image ratio. At A4 landscape the artwork is about 171 pixels per inch. Print quality at 300 DPI remains unverified.

## PDF and preview checks

- PyPDF2 3.0.1 read MediaBoxes of 841.889764 × 595.275591 pt and 566.929134 × 400.818898 pt against the expected dimensions within `1e-8 pt`. Each page drew the original JPEG byte-for-byte as one `/DCTDecode` image. The draw matrices verified undistorted, centered placement with no clipping, and Chromium used `object-fit: contain`.
- Open Sans Bold and Great Vibes used the same local TTF bytes for DOM and PDF. Each page exercised both faces at 24 pt and both shrinking from 24 to 12 pt in 6 mm-high boxes. All eight rows stayed on one line. DOM box, origin, baseline, and advance differed from shared layout by at most 0.014 pt, and saved PDF glyph matrices matched within `1e-8 pt`.
- Windows.Data.Pdf 10.0.26100.1 independently rasterized both pages at 96 DPI. Comparing the result with DPR 1 Chrome captures against artwork-only baselines put every measured text edge within 1 px. The artwork rasters differed by at most 1.35 levels per channel on average.
- All eight PDF `/ActualText` spans and decoded `/ToUnicode` glyph mappings matched the input exactly, including a decomposed tilde. PyPDF2 plain-text extraction matched four rows and inserted a space after the initial capital in the four Great Vibes rows. Visual fidelity and exact stored text passed for these samples. Plain-text extraction remained reader-dependent.
- The Chrome page made only loopback GETs for the harness and fonts. The JPEG entered through the browser's local file input. A separately verified one-page sample and its raster preview were kept outside the repository at the user's request.

This run covers one supplied JPEG in Chrome and the two tested page setups. Other Canva exports, physical print output, cross-browser fidelity, and 500-participant performance are outside this run's scope.
