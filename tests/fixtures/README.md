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

From the repository root, regenerate the CSVs with Node and the images with Windows PowerShell 5.1 and its built-in .NET/GDI+ encoder. CSVs are written as UTF-8 with CRLF line endings. Image bytes can vary with the operating system's encoder. The checked-in images and the Node verifier can be used on any supported development platform.

```sh
node tests/fixtures/generate-participants.mjs
powershell.exe -NoProfile -ExecutionPolicy Bypass -File tests/fixtures/generate-templates.ps1
node tests/fixtures/verify-fixtures.mjs
```
