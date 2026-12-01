"""Independent, bounded reads of the downloaded ZIP and each one-page PDF."""

import csv
import hashlib
import io
import json
import re
import sys
import unicodedata
import zipfile
from pathlib import Path

from PIL import Image
from PyPDF2 import PdfReader
from PyPDF2.generic import ContentStream


def filename(row, name):
    base = "".join(c if unicodedata.category(c)[0] in "LMN" else "_" for c in name)
    return f"{row:03d}_{re.sub('_+', '_', base).strip('_')[:80] or 'participant'}.pdf"


def verify(path, template, count, scenario="complete"):
    fixtures = Path(__file__).resolve().parents[2] / "tests/fixtures"
    png = template == "png"
    artwork = fixtures / ("template-a4-landscape.png" if png else "template-a4-portrait.jpg")
    expected_mm = (297, 210) if png else (210, 297)
    with (fixtures / f"participants-{count}.csv").open(encoding="utf-8", newline="") as csv_file:
        reader = csv.reader(csv_file)
        assert next(reader) == ["Full Name", "Reference"]
        rows = [(row, fields[0]) for row, fields in enumerate(reader, 1) if fields]
    if scenario == "fidelity":
        names = ["Sofia Flores-Clifford", "Sofia Soﬁa Ava\u00a0Vera",
                 "Nguye\u0302\u0303n", "Pen\u0303a", "Sofia Flores-Clifford"]
        rows[5:10] = [(row, name) for (row, _), name in zip(rows[5:10], names, strict=True)]
    expected = [filename(row, name) for row, name in rows]
    assert len(rows) == len(set(expected)) == count
    with Image.open(artwork) as image:
        pixel_size = image.size
        # For RGB PNG, compare decoded samples. For JPEG, compare the encoded bytes.
        artwork_sha = hashlib.sha256(image.tobytes() if png else artwork.read_bytes()).hexdigest()

    with zipfile.ZipFile(path) as archive:
        assert archive.namelist() == expected, "Exact ordered filename manifest mismatch"
        for entry, (_, name) in zip(archive.infolist(), rows, strict=True):
            assert entry.compress_type == zipfile.ZIP_STORED
            # read() checks the local filename and CRC against the central directory.
            data = archive.read(entry)
            assert len(data) == entry.file_size == entry.compress_size
            pdf = PdfReader(io.BytesIO(data), strict=True)
            assert len(pdf.pages) == 1
            page = pdf.pages[0]
            assert all(
                abs(float(points) - mm * 72 / 25.4) < 1e-8
                for points, mm in zip((page.mediabox.width, page.mediabox.height), expected_mm)
            )
            content = ContentStream(page.get_contents(), pdf)
            names = [operands[1]["/ActualText"] for operands, op in content.operations if op == b"BDC"]
            assert names == [name], (entry.filename, names)
            fonts = page["/Resources"]["/Font"]
            assert len(fonts) == 1 and "/ToUnicode" in next(iter(fonts.values())).get_object()
            extracted = page.extract_text()
            assert extracted == name, (entry.filename, extracted, name)
            images = list(page["/Resources"]["/XObject"].values())
            assert len(images) == 1
            image = images[0].get_object()
            assert (image["/Width"], image["/Height"]) == pixel_size
            assert hashlib.sha256(image.get_data()).hexdigest() == artwork_sha, entry.filename
    with path.open("rb") as archive_file:
        sha256 = hashlib.file_digest(archive_file, "sha256").hexdigest()
    return {
        "verifiedEntries": count,
        "compressionMethod": 0,
        "crcChecked": count,
        "singlePagesChecked": count,
        "actualTextChecked": count,
        "toUnicodeExtractionChecked": count,
        "artworkChecked": count,
        "artworkSha256": artwork_sha,
        "archiveSha256": sha256,
        "firstSix": expected[:6],
        "last": expected[-1],
    }


if __name__ == "__main__":
    print(json.dumps(verify(Path(sys.argv[1]), sys.argv[2], int(sys.argv[3]), *sys.argv[4:])))
