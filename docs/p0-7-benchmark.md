# P0-7 Chrome batch benchmark

**Synthetic capacity passed. Use a dedicated Web Worker for Phase 3 PDF preparation and generation.** Both 500-entry worker archives completed and passed independent integrity checks. The worker resolved the main-thread PNG freeze. Packaging cancellation still exceeded the 250 ms cleanup gate in both engines, so the measured spool and cleanup path is a **no-go for production** until that latency is addressed.

## Workload

This spike uses the checked-in 100- and 500-row synthetic CSVs. It explicitly selects the first column, `Full Name`, and keeps all nonempty rows. The empty row still occupies a source row number, so the filename sequence advances from 005 to 007. Duplicate names become `004_Sample_Repeat.pdf` and `005_Sample_Repeat.pdf`. Unicode letters and marks remain in filenames, non-letter/mark/number runs become one underscore, and the filename base is capped at 80 code points. PDF text retains the complete name. The 500-entry archive ends with `501_Sample_Participant_500.pdf`.

| Template                    | Page (mm) | Original pixels at approximately 300 DPI | Original bytes |
| --------------------------- | --------- | ---------------------------------------- | -------------: |
| `template-a4-landscape.png` | 297 × 210 | 3508 × 2480 RGB                          |      4,521,675 |
| `template-a4-portrait.jpg`  | 210 × 297 | 2480 × 3508 RGB                          |      2,378,216 |

The fixed face is Lora Regular (400), SHA-256 `c72a925082ba55885e7b4ead25d34a3c91fa44edda72a16a3a2983fc7fa7cef3`. The box starts at X=10 mm, Y=100 mm from the top left and measures 190 × 18 mm, at 24 pt, centered, color `#b000e0`. The corrected P0-6 fontkit fit and shaped-subset PDF functions are used directly. The long name on row 003 shrinks to 12 pt. The 150 mm pilot box blocked that row at the floor, so the reported runs use the wider box in both orientations. The fixture parser and settings are scratch code. [Fixture manifest](../tests/fixtures/README.md), [P0-6 fidelity](p0-6-fidelity.md)

## Pipeline and measurement

- Both engines consume the same frozen rows, template, face and box. The browser validates the image with one bitmap decode, embeds the original artwork in one seed PDF, then copies that page with its prepared image into each output. The parsed face is reused. A new subset and its logical text mapping are generated for each PDF.
- The async loop yields between PDFs and writes each one to temporary origin-private browser storage (OPFS). ZIP packaging starts after all PDFs finish. It uses `fflate`'s streaming `Zip` and `ZipPassThrough` (ZIP method 0, the stored-entry equivalent of `level: 0`). The loop reads up to 1 MiB at a time, awaits each write, checks the `AbortSignal`, and terminates the stream on error or cancellation. It exposes a download link only after finishing the central directory and closing the writer. The ZIP is file-backed throughout. This avoids holding the whole batch or a second full archive as typed arrays. It requires disk space for staged PDFs and the sealed ZIP, plus the user's eventual download.
- The standalone Chrome runner uses a new headless profile for every case and never attaches to the user's browser. Each run samples the isolated Chrome process group using CDP-reported process IDs and Windows process counters. Private bytes are an estimate of committed process memory. Working-set sums can count shared pages more than once. These are sampled peaks and exclude kernel filesystem cache and ordinary Chrome sessions. The raw data includes elapsed sample times, free physical memory, and available scratch disk.
- During preparation, generation, and packaging the page records animation frame gaps, 16 ms timer gaps, and Long Tasks entries (≥50 ms). A frame gap of at least 100 ms is treated as a visible freeze for this spike. A timer schedules the actual Cancel button handler 10 ms after row 10 in the selected phase. Latency is reported from both the scheduled time and the click handler to confirmed cleanup. Both use the existing 250 ms threshold.
- The runner downloads each completed ZIP as `certificates_2026-12-01.zip` through Chrome. Python then independently checks exact ordered filenames, ZIP store mode and CRC, one page per PDF, its physical size, the full participant name in the shaped span's `ActualText`, and the image in every PDF. PNG verification hashes decoded RGB pixels and JPEG verification hashes the original compressed bytes. Download and verification are outside the batch times. The checked-in evidence contains measurements and integrity results.

## Recorded environment

HP EliteBook x360 1040 G5, Intel Core i7-8550U (8 logical CPUs), 17,015,463,936 bytes of RAM, Windows 11 Pro build 26300. Standalone Google Chrome 158.0.8127.37 ran headless at 1280 × 900 with a fresh profile per case. Runtime dependencies came from `npm ci` under Node 22.18.0 and npm 11.6.0. The independent verifier used Python 3.11.0, Pillow 12.0.0 and PyPDF2 3.0.1.

## Completed archives

These are single trials on this laptop. Ambient host load can change the measured timings. The memory counter is the isolated Chrome process group's sampled private bytes in decimal MB.

| Engine | Fixture | Entries verified | Prepare / PDF / ZIP (s) | Total (s) |     ZIP bytes | Private MB baseline → peak | Max frame gap (ms) |
| ------ | ------- | ---------------: | ----------------------: | --------: | ------------: | -------------------------: | -----------------: |
| Main   | PNG     |              100 |     8.33 / 6.19 / 13.68 |     28.20 |   499,886,086 |                  336 → 465 |            7,795.6 |
| Main   | JPG     |              100 |      0.50 / 3.10 / 5.86 |      9.46 |   238,583,681 |                  335 → 428 |               91.6 |
| Main   | PNG     |              500 |    6.15 / 27.63 / 69.24 |    103.02 | 2,499,434,406 |                  330 → 556 |            4,872.2 |
| Main   | JPG     |              500 |    1.26 / 16.06 / 32.15 |     49.47 | 1,192,922,029 |                  335 → 502 |               75.0 |
| Worker | PNG     |              500 |    6.63 / 29.79 / 67.67 |    104.09 | 2,499,434,327 |                  329 → 644 |                9.2 |
| Worker | JPG     |              500 |    1.62 / 15.50 / 28.43 |     45.55 | 1,192,922,101 |                  332 → 617 |                8.7 |

At 500 PNGs, the spool and ZIP together occupied about 5.00 GB before download. A downloaded copy brought concurrent payload storage to about 7.50 GB until cleanup. The file-backed pipeline kept sampled private memory hundreds of MB below the size of either archive.

The 500-row main PNG run reported a 4,881 ms Long Task in preparation. The 500-row worker PNG run had a 9.2 ms maximum frame gap and zero Long Tasks on the page. Keep the tested worker boundary around the whole batch when prototyping the Phase 3 pipeline. The separately measured main-thread packaging had a maximum 41.7 ms frame gap across completed 500-row cases, so the worker recommendation is driven by PDF preparation and generation responsiveness.

Raw measurements and integrity results are in [main Chrome runs](../spikes/p0-7/evidence/main-chrome.json) and [worker Chrome runs](../spikes/p0-7/evidence/worker-chrome.json).

## Cancel and failure outcomes

The 500-row PNG fixture was used for both cancellation phases. A threshold pass requires both timers to remain within 250 ms and confirmed removal of the scratch directory. Each run preserved the names and settings, re-enabled editing, and offered no download.

| Engine             | Cancel during  | Completed phase entries | Click → ack (ms) | Due → ack (ms) | 250 ms gate |
| ------------------ | -------------- | ----------------------: | ---------------: | -------------: | ----------- |
| Main               | PDF generation |                      11 |            105.5 |          126.9 | Pass        |
| Main               | ZIP packaging  |                      10 |            459.8 |          462.5 | Fail        |
| Worker             | PDF generation |                      11 |             80.1 |           81.0 | Pass        |
| Worker             | ZIP packaging  |                      10 |            493.3 |          494.1 | Fail        |
| Worker (I/O trace) | ZIP packaging  |                      10 |            446.8 |          447.2 | Fail        |

The worker probes injected a PDF failure after 10 certificates, a ZIP failure after 10 entries, and a name with 😀 漢 字. The glyph probe failed during preflight with the source row and missing glyphs before PDF generation. All three preserved editable inputs and removed the scratch directory without offering a ZIP.

The repeat worker trace narrows the packaging failure to cleanup. Scratch directory removal began 3.3 ms after the click event and took 442.3 ms. Confirming absence and acknowledging cancellation took another 1.2 ms. The app had staged 2,499,358,201 PDF bytes and finished 49,987,109 bytes of ZIP entries before cancel. A worker alone leaves this cleanup bottleneck in place. [Storage trace](../spikes/p0-7/evidence/worker-cancel-storage-trace.json)

## Reproduce on Windows

Use Node 22 and the repo's locked packages. The independent verifier uses Python 3.11, Pillow and PyPDF2, as did P0-6. The Chrome profile and downloads use the system temp volume. The runner requires 10 GiB free for this matrix and deletes the fresh profile and download after each run. In one terminal, run:

```powershell
npm ci
npm run dev -- --host 127.0.0.1 --port 4317 --strictPort
```

In another, run the benchmark commands below. Set `$env:P07_CHROME` to the installed Chrome executable if it is outside the default path.

```powershell
node spikes/p0-7/chrome.mjs "$env:TEMP/p07-main.json" main:png:100:complete main:jpg:100:complete main:png:500:complete main:jpg:500:complete main:png:500:cancel-generation main:png:500:cancel-packaging
node spikes/p0-7/chrome.mjs "$env:TEMP/p07-worker.json" worker:jpg:100:glyph worker:jpg:100:pdf-error worker:jpg:100:zip-error worker:png:500:cancel-generation worker:png:500:cancel-packaging worker:png:500:complete worker:jpg:500:complete
$env:P07_TRACE_IO = "1"
node spikes/p0-7/chrome.mjs "$env:TEMP/p07-storage-trace.json" worker:png:500:cancel-packaging
Remove-Item Env:P07_TRACE_IO
```

The runner records timing misses as `cancelWithin250ms: false` and continues collecting evidence. It exits nonzero for unexpected failures such as incomplete downloads, integrity mismatches, missing cleanup, or failure to cancel.

## Limits outside this run

The organizer's real Canva exports are pending external validation. The matrix covers the two synthetic templates on one laptop. The measured cancellation stages are generation and packaging. The worker can receive cancellation during preparation, and the synchronous PNG embedding task must yield before its handler can run. Classic ZIP uses 32-bit archive offsets. The scratch code fails the batch before reaching that limit. High-entropy input within the approved 10 MB / 25 MP limits can exceed it at 500 rows, so Phase 3 must address that boundary before claiming capacity across the full input envelope. A production scratch-storage design still needs startup cleanup after interruption, quota and disk-full handling, and browser/device validation.
