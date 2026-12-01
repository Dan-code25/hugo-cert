# P0-6 font and preview-to-PDF fidelity spike

The Chromium DOM and independently rasterized PDF agree on the sampled layout at 24 pt and at the 12 pt shrink floor. All 30 saved text rows extract as the exact source strings in PyPDF2, including ligatures, decomposed accents, and repeated glyphs with distinct Unicode input. Six art-free comparisons reduced single-page PDF size from 102,101–222,200 bytes with full embedding to 5,416–7,957 bytes with positioned subsets, a reduction of 17–41×.

- [Synthetic A4 comparison](../spikes/p0-6/evidence/comparison.jpg), [12 pt A4 detail](../spikes/p0-6/evidence/floor-detail.png), and [ligature and mark detail](../spikes/p0-6/evidence/shaping-detail.png) show the DOM on the left and the PDF raster on the right. The outlined DOM boxes in the last six rows are 6 mm high.
- [Measurements and digests](../spikes/p0-6/evidence/measurements.txt) record the browser versions, fit and geometry checks, size comparisons, and SHA-256 values of the PDF, DOM capture, templates, and nine font assets.

## Font and Unicode results

Montserrat, Open Sans, and Playfair Display map all 128 Latin Extended-A code points at both weights. Lora lacks `ĸ` (U+0138) at both weights, and Great Vibes lacks `ŉ` (U+0149) and `ſ` (U+017F). **On 2026-12-01 the owner approved this exact repertoire exception.** Keep the five current families and their licensed files. When a selected face lacks any code point, block and let the organizer select a face that supports the unchanged name. The coverage checks include `ñ`, `Ñ`, Latin Extended-A/B/Additional, punctuation, and deliberate rejects `😀`, `漢`, and `字`. See the [font asset manifest](../public/fonts/README.md).

The independent review reproduced corrupt extraction with full embedding and raw glyph IDs. For example, Great Vibes `Sofia Flores-Clifford` extracted as `Soﬁa FlԨes-CliԢԨd`. Subsetting with `PDFFont.encodeText()` supplies the right visual subset glyphs, but its default glyph-ID-to-text mapping can collapse different source strings that use the same glyph. Stock `drawText()` also omits the explicit shaped offsets and advances, which differ from nominal widths by as much as 6.48 pt in the A4 sample at 24 pt.

The scratch renderer uses the same loaded TTF bytes in DOM `@font-face` and `embedFont(..., { subset: true })`. A canonically equivalent single-scalar composition is used for visual shaping when the selected face has that glyph. The raw scalars are checked before composition and retained for text encoding. This matches Chromium’s composition of `Pen\u0303a` and `Nguye\u0302\u0303n`, which otherwise differed from raw fontkit advances at 24 pt by 2.445 pt and 0.243 pt, respectively.

Each pair of subset glyph ID and original text receives a distinct PDF CID. The PDF’s `/CIDToGIDMap` points at the encoded subset glyph and `/ToUnicode` points at the original text. The marked span also records the untouched name as UTF-16BE `/ActualText`. The writer uses exported pdf-lib operators, font and context APIs. The fontkit adapter wraps the documented `getGlyph(id, codePoints)` method to preserve each call’s Unicode provenance across a glyph-ID cache hit. The PDF dictionary updates are confined to the final TrueType subset, after the last `encodeText()` call and before saving.

The independent verifier reads the saved PDF’s content, exact text and glyph mappings, then compares the independent raster. Chrome PDF viewer selection returned 28 of 30 rows exactly, including the reported generated ligatures and both decomposed samples. The two extra rows with literal U+FB01 `ﬁ` copy as `fi` in Chrome 158 even though both PDF text mappings store U+FB01 and PyPDF2 extracts it unchanged. The probe covers the sampled Latin left-to-right runs. Fontkit output whose logical glyph order cannot be verified stops the spike with a diagnostic. Broader script and viewer behavior still needs validation before production use.

## Proposed placement

Use the same positioned fontkit run for fitting, DOM placement, and PDF painting. For horizontal fit and alignment, take the union of the advance interval and the actual positioned ink bounds, including left bearings and right overhang. Align that interval inside the user's box and derive the glyph origin from the interval’s left edge. Vertically center the actual ink and derive the baseline from its top extent. This baseline is name-specific. The editable box stays at its supplied position and size. Step down by 1 pt until the occupied width and height fit. If either dimension still overflows at 12 pt, surface the blocker and keep the name and box editable.

The two A4 pages use **AVA Ñandú–Peña, Łukáš O’Neil**, magenta `#b000e0`, 18 mm-high boxes, and left, center, and right alignment. Landscape widths are 220 mm at 24 pt. Portrait widths admit the 12.5 pt ink envelope so the 24 pt selection shrinks to 12 pt. The 210 × 220 mm art-free sheet compares six additional name and face combinations at 24 pt and in 6 mm-high boxes at 12 pt, including 20 × 6 mm minimum boxes. The DOM box, text origin, baseline, and advance agree with the mathematical placement within 0.05 pt at 1×. The saved PDF matrices match within `1e-8 pt`. Each additional row differs by at most 1 px per ink edge at 96 dpi, and one Great Vibes A4 row differs by 3 px at 12 pt. The six shallow rows remain within the rasterized box edges to one pixel. These thresholds apply to the spike comparison.

The focused checks also show Great Vibes `Nguyễn Thị Ánh` shrinking from 24 pt to 13 pt in a sufficiently wide 6 mm box. A synthetic stack of acute marks over `J` is too tall even at 12 pt and blocks. Plain `J` has an 11.664 pt advance at 12 pt, but its ink extends across 16.044 pt, so fitting it by advance alone would miss overflow.

## Numeric limits and artwork

[Certificate limits](../src/features/certificates/certificate-limits.ts) records the approved certificate-domain limits from [roadmap §4](development-plan.md#4-technical-defaults-and-designmd-section-12-reconciliation). The spike uses decimal MB and megapixels.

| Limit                                                                         | Boundary exercised                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10 MB, 300–6000 px per side, 25 MP                                            | The size predicate accepts 10,000,000 bytes and rejects 10,000,001. The browser decodes PNGs at 300 × 300, 6000 × 300, and 5000 × 5000 px inside the limits, plus 299 × 300, 6001 × 300, and 5001 × 5000 px outside them. PNG and JPEG signature-only inputs fail to decode. Size arithmetic and decode limits were exercised separately. |
| A4 and 50–1000 mm custom pages, 0.1 mm precision, 1 mm step                   | Both A4 orientations are rendered. The 50 × 50, 50.1 × 51, and 1000 × 1000 mm custom media boxes round-trip.                                                                                                                                                                                                                              |
| 20 × 6 mm minimum area                                                        | A rectangle of this size fits at the bottom-right edge of each tested page size. The shallow text samples test the real fit in both renderers.                                                                                                                                                                                            |
| ±2% relative aspect difference                                                | Against a 50 × 50 mm page, 980 × 1000 and 1020 × 1000 are accepted and contained proportionally. 979 × 1000 and 1021 × 1000 are rejected.                                                                                                                                                                                                 |
| 12–120 pt, 1 pt step, 12 pt floor                                             | The focused checks exercise 120 pt, exact fit at 12 pt, and overflow just beyond it.                                                                                                                                                                                                                                                      |
| 25 undo steps, 500 participants, 80-char filename base, at least 3 row digits | Existing verification covers the 100/500/501 fixture counts. Undo, enforced import capacity, filename output, and the batch benchmark belong to subsequent work.                                                                                                                                                                          |

The P0-5 landscape and portrait fixtures are 3508 × 2480 RGB PNG (11,811 px/m, 4,521,675 bytes) and 2480 × 3508 RGB JPEG (300 dpi, quality 97, 2,378,216 bytes). Both decode in Chromium. The PDF retains all PNG RGB pixels and the original encoded JPEG. Its drawing matrices center and fit the images proportionally, matching the DOM’s `object-fit: contain`. [Fixture manifest](../tests/fixtures/README.md)

## Reproduce locally

The recorded machine was an HP EliteBook x360 1040 G5 with an i7-8550U, 16 GiB RAM, Windows 11 Pro build 26300, Node 22.18.0 and npm 11.6.0. DOM capture used Orca Chromium 156.0.8078.100 / Electron 45.4.1 at DPR 1. PDF rasterization used Windows.Data.Pdf DLL 10.0.26100.1 at 96 dpi. The verifier used existing Python 3.11.0, Pillow 12.0.0, numpy 1.26.4, and PyPDF2 3.0.1.

1. Run `npm run test -- fidelity.test.js` and start `npm run dev -- --host 127.0.0.1 --port 4316 --strictPort`.
2. Open `http://127.0.0.1:4316/spikes/p0-6/` with `orca tab create --url <url> --json`. Use the returned page ID in `orca viewport --page <id> --width 1200 --height 900 --scale 1`. Wait for **Download measurements JSON**. Download both files from the same run to a scratch directory as `p0-6.json` and `p0-6.pdf`. Save the PNG path from `orca full-screenshot --page <id> --format png --json` there as `dom.png`.
3. Assign `$run` to the scratch directory and run these commands from the repository root.

   ```powershell
   powershell.exe -NoProfile -ExecutionPolicy Bypass -File spikes/p0-6/render-pdf.ps1 "$run/p0-6.pdf" "$run/rasters"
   $env:PYTHONIOENCODING = 'utf-8'
   python spikes/p0-6/compare.py "$run/p0-6.json" "$run/dom.png" "$run/p0-6.pdf" "$run/rasters" "$run/verified"
   ```

4. Open the resulting PDF in Chrome, select all PDF text, and compare it to `pages[].rows[].name` in the JSON in document order. The recorded run retrieved Chrome PDF viewer selection via its DevTools debugging session without reading or writing the system clipboard.

Independent Gemini re-review approved the corrected spike, and P0-7 throughput and cancellation were subsequently validated on synthetic inputs; see [the benchmark report](p0-7-benchmark.md). The device and synthetic templates establish feasibility for these inputs. Organizer Canva validation is being recorded separately; designated reference hardware, Edge/Firefox and broader zoom fidelity remain external validation work.
