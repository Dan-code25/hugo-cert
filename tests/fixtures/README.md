# Synthetic certificate fixtures

Every name, identifier, and image in this directory was generated for this project. The artwork uses programmatically drawn borders and ornaments over seeded paper grain, with an open center for the participant name. It contains no external artwork or participant information.

| Template                    | Pixels (width × height) | Resolution metadata             | Color | Bytes     |
| --------------------------- | ----------------------- | ------------------------------- | ----- | --------- |
| `template-a4-landscape.png` | 3508 × 2480             | 11,811 pixels/m (299.9994 DPI)  | RGB   | 4,521,675 |
| `template-a4-portrait.jpg`  | 2480 × 3508             | JFIF 300 × 300 DPI (quality 97) | RGB   | 2,378,216 |

The dimensions approximate A4 (297 × 210 mm or 210 × 297 mm) at 300 DPI. These images provide benchmark inputs in the 2–5 MB range. Canva export fidelity and browser performance are validated separately.

- `participants-100.csv` and `participants-500.csv` contain exactly 100 and 500 nonempty data rows, respectively. Both include `ñ` and `Ñ`, a quoted comma, a long name, repeated names with distinct references, and a fully empty row.
- `participants-501.csv` adds a 501st nonempty row to exercise the over-limit case.
- `participants-edge-cases.csv` starts with a UTF-8 BOM and includes two identical name headers, a nonempty row with a blank first-column name, a fully empty row, and emoji and CJK samples for glyph-coverage checks.

The fixture checks run with `npm run test`. They validate UTF-8 and the expected fixture rows, then compare each image's SHA-256 digest against the checked-in reference in `verify-fixtures.mjs`. The digest covers the entire encoded file, including compressed pixels. Both reference images were fully decoded to RGB pixels and checked for dimensions and DPI with Pillow, then embedded with `pdf-lib` and round-tripped through an `fflate` ZIP.

From the repository root, regenerate the CSVs with Node and the images with Windows PowerShell 5.1 and its built-in .NET/GDI+ encoder. CSVs are written as UTF-8 with CRLF line endings. Image bytes can vary with the operating system's encoder. For an intentional image replacement, fully decode it, verify the characteristics in the table, and update its reference digest.

```sh
node tests/fixtures/generate-participants.mjs
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests/fixtures/generate-templates.ps1
npm run test -- tests/fixtures/verify-fixtures.test.js
```
