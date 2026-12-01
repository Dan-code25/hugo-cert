"""Compare a 1× browser screenshot with independently rasterized PDF pages."""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from PyPDF2 import PdfReader
from PyPDF2.generic import ContentStream


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def pt(mm):
    return mm * 72 / 25.4


def ink_bounds(image, baseline):
    top = round(baseline) - 40
    stripe = image.crop((0, top, image.width, round(baseline) + 24))
    r, g, b = np.array(stripe).astype(int).transpose(2, 0, 1)
    ys, xs = np.where((r - g > 40) & (b - g > 50) & (b - r > 15))
    return np.array([xs.min(), ys.min() + top, xs.max(), ys.max() + top])


report_path, screenshot, pdf, rasters, out = map(Path, sys.argv[1:])
report = json.loads(report_path.read_text(encoding="utf-8-sig"))
assert report["dpr"] == 1, "Capture the browser at 1× scale"
out.mkdir(exist_ok=True, parents=True)
dom = Image.open(screenshot).convert("RGB")
reader = PdfReader(pdf)
assert len(reader.pages) == len(report["pages"]) == 2
overview = Image.new("RGB", (800, 710), "white")
print("Browser:", report["browser"], report.get("browserVersion"))
print("PDF SHA-256:", sha256(pdf.read_bytes()))
print("DOM screenshot SHA-256:", sha256(screenshot.read_bytes()))
print("Browser bounds:", *report["bounds"], sep="\n  ")

summary = []
screenshot_y = 0
for n, (w, h) in enumerate([(297, 210), (210, 297)]):
    page = reader.pages[n]
    run = report["pages"][n]
    fonts = page["/Resources"]["/Font"]
    media_width, media_height = pt(w), pt(h)
    np.testing.assert_allclose(
        [float(page.mediabox.width), float(page.mediabox.height)],
        [media_width, media_height], rtol=0, atol=1e-8,
    )
    css_page = [media_width * 4 / 3, media_height * 4 / 3]
    np.testing.assert_allclose(run["domPage"], css_page, rtol=0, atol=0.02)
    assert len(fonts) == len(run["rows"]) == 9
    assert page.extract_text().splitlines() == [report["sample"]] * 9

    ops = ContentStream(page.get_contents(), reader).operations
    image_refs = [args[0] for args, op in ops if op == b"Do"]
    assert len(image_refs) == 1
    image = page["/Resources"]["/XObject"][image_refs[0]]
    fixture_path = Path("tests/fixtures") / run["file"]
    with Image.open(fixture_path) as fixture:
        iw, ih = fixture.size
        assert (image["/Width"], image["/Height"]) == (iw, ih)
        assert (run["pixels"]["width"], run["pixels"]["height"]) == (iw, ih)
        if fixture.format == "PNG":
            assert image["/ColorSpace"] == "/DeviceRGB"
            assert image["/BitsPerComponent"] == 8
            assert image.get_data() == fixture.convert("RGB").tobytes()
        else:
            assert image["/Filter"] == "/DCTDecode"
            assert image.get_data() == fixture_path.read_bytes()
    assert run["sha256"] == sha256(fixture_path.read_bytes())
    scale = min(media_width / iw, media_height / ih)
    aw, ah = scale * iw, scale * ih
    matrix = np.eye(3)
    for args, op in ops:
        if op == b"cm":
            a, b, c, d, x, y = map(float, args)
            matrix = matrix @ np.array([[a, c, x], [b, d, y], [0, 0, 1]])
    np.testing.assert_allclose(
        matrix, [[aw, 0, (media_width - aw) / 2],
                 [0, ah, (media_height - ah) / 2], [0, 0, 1]],
        rtol=0, atol=1e-8,
    )
    print(f"Page {n + 1}: {w}×{h} mm; {run['file']} {iw}×{ih}, "
          f"{run['pixels']['bytes']} bytes, {run['sha256']}; "
          f"contain {aw:.6f}×{ah:.6f} pt")

    rendered = Image.open(rasters / f"page-{n}.image").convert("RGB")
    css_w, css_h = map(round, css_page)
    assert dom.width >= css_w and dom.height >= screenshot_y + css_h
    assert rendered.size == (css_w, css_h)
    preview = dom.crop((0, screenshot_y, css_w, screenshot_y + css_h))
    screenshot_y += css_h
    if n == 1:
        # Unscaled floor rows, with the same crop in both renderers.
        crop = (100, 60, 425, 710)
        detail = Image.new("RGB", (660, 650), "white")
        detail.paste(preview.crop(crop), (0, 0))
        detail.paste(rendered.crop(crop), (335, 0))
        detail.save(out / "floor-detail.png")
    for k, image in enumerate([preview, rendered]):
        thumb = image.copy()
        thumb.thumbnail((396, 345))
        overview.paste(thumb, (400 * k, n * 355))

    text_ops = [(args, op) for args, op in ops if op in (b"Tf", b"Tm", b"Tj")]
    cursor = 0
    for i, row in enumerate(run["rows"]):
        size = 24 if n == 0 else 12
        box_width = pt(220) if n == 0 else row["width"] * 12.5 / 12
        remainder = box_width - row["width"]
        x = pt(30) + remainder * (i % 3) / 2
        baseline = pt(28 + 19 * i)
        assert row["lines"] == 1 and row["size"] == size
        assert row["selectedPt"] == 24 and remainder > 0
        np.testing.assert_allclose(
            [row["areaWidth"], row["x"], row["baseline"]],
            [box_width, x, baseline], rtol=0, atol=1e-8,
        )
        np.testing.assert_allclose(
            row["domArea"], [pt(30), pt(16 + 19 * i), box_width, pt(18)],
            rtol=0, atol=0.05,
        )
        np.testing.assert_allclose(
            [row["domX"], row["domBaseline"], row["domWidth"]],
            [x, baseline, row["width"]], rtol=0, atol=0.05,
        )
        (font_name, pdf_size), op = text_ops[cursor]
        assert op == b"Tf" and pdf_size == size
        descendant = fonts[font_name]["/DescendantFonts"][0].get_object()
        assert descendant["/CIDToGIDMap"] == "/Identity"
        font_stream = descendant["/FontDescriptor"]["/FontFile2"].get_data()
        asset = Path("public") / row["assetUrl"].lstrip("/")
        assert sha256(font_stream) == row["sha256"] == sha256(asset.read_bytes())
        cursor += 1
        for glyph in row["glyphs"]:
            matrix, matrix_op = text_ops[cursor]
            (encoded,), paint_op = text_ops[cursor + 1]
            assert (matrix_op, paint_op) == (b"Tm", b"Tj")
            np.testing.assert_allclose(
                list(map(float, matrix)), [1, 0, 0, 1, glyph["x"], glyph["y"]],
                rtol=0, atol=1e-8,
            )
            assert encoded.original_bytes.hex() == glyph["cid"] != "0000"
            cursor += 2

        bounds = [ink_bounds(image, baseline * 4 / 3) for image in (preview, rendered)]
        delta = np.max(np.abs(bounds[0] - bounds[1]))
        summary.append([row["cssName"], size, row["align"], round(box_width, 4),
                        round(x, 4), round(baseline, 4), round(row["domWidth"], 4),
                        round(row["width"], 4), round(row["width"] - row["nominalWidth"], 4),
                        delta])
        if n == 0:
            print(f"  {asset.name} SHA-256: {row['sha256']}; "
                  f"Latin A/B/Additional mapped: {row['latinCoverage']}")
    assert cursor == len(text_ops), "Unexpected text operators"

overview.save(out / "comparison.jpg", quality=93)
print("18/18 rows: complete extracted name and exact original face bytes")
print("face,pt,align,boxWidthPt,xPt,baselineFromTopPt,DOMwidthPt,"
      "PDFadvancePt,shapedMinusNominalPt,maxInkEdgeDeltaPx")
for item in summary:
    print(*item, sep=",")
assert all(row[-1] <= 3 for row in summary), "Ink edges differ by more than 3 px"
