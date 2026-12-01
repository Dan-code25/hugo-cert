# P0-7 Chrome batch benchmark

**Synthetic capacity passed. Use a dedicated Web Worker for Phase 3 PDF preparation and generation.** Both 500-entry worker archives completed and passed independent integrity checks. The worker resolved the main-thread PNG freeze. The canceled runs below measure the stop and return to editing separately from scratch-file cleanup. Phase 3 storage and ZIP64 remain open owner decisions.

## Workload

This spike uses the checked-in 100- and 500-row synthetic CSVs. It explicitly selects the first column, `Full Name`, and keeps all nonempty rows. The empty row still occupies a source row number, so the filename sequence advances from 005 to 007. Duplicate names become `004_Sample_Repeat.pdf` and `005_Sample_Repeat.pdf`. Unicode letters and marks remain in filenames, non-letter/mark/number runs become one underscore, and the filename base is capped at 80 code points. PDF text retains the complete name. The 500-entry archive ends with `501_Sample_Participant_500.pdf`.

| Template                    | Page (mm) | Original pixels at approximately 300 DPI | Original bytes |
| --------------------------- | --------- | ---------------------------------------- | -------------: |
| `template-a4-landscape.png` | 297 × 210 | 3508 × 2480 RGB                          |      4,521,675 |
| `template-a4-portrait.jpg`  | 210 × 297 | 2480 × 3508 RGB                          |      2,378,216 |

The fixed face is Lora Regular (400), SHA-256 `c72a925082ba55885e7b4ead25d34a3c91fa44edda72a16a3a2983fc7fa7cef3`. The box starts at X=10 mm, Y=100 mm from the top left and measures 190 × 18 mm, at 24 pt, centered, color `#b000e0`. The corrected P0-6 fontkit fit and shaped-subset PDF functions are used directly. The long name on row 003 shrinks to 12 pt. The 150 mm pilot box blocked that row at the floor, so the reported runs use the wider box in both orientations. The fixture parser and settings are scratch code. [Fixture manifest](../tests/fixtures/README.md), [P0-6 fidelity](p0-6-fidelity.md)

## Pipeline and measurement

- Both engines consume the same frozen rows, template, face and box. The browser validates the image with one bitmap decode, embeds the original artwork in one seed PDF, then copies that page with its prepared image into each output. The parsed face is reused. A new subset and its logical text mapping are generated for each PDF.
- **Synthetic scratch only.** The loop yields between PDFs and spools synthetic certificates to origin-private browser storage (OPFS) in an isolated Chrome profile. It then streams the PDFs in 1 MiB chunks through `fflate`'s `Zip` and `ZipPassThrough` (ZIP method 0, the stored-entry equivalent of `level: 0`). Each write is awaited and the stream stops on error or cancellation. The link appears only after the central directory and writer finish. The runner removes the scratch directory and its isolated profile. OPFS remains unapproved for production because its files can survive closing or refreshing a normal tab.
- The standalone Chrome runner uses a new headless profile for every case and never attaches to the user's browser. Each run samples the isolated Chrome process group using CDP-reported process IDs and Windows process counters. Private bytes are an estimate of committed process memory. Working-set sums can count shared pages more than once. These are sampled peaks and exclude kernel filesystem cache and ordinary Chrome sessions. The raw data includes elapsed sample times, free physical memory, and available scratch disk.
- The page records animation frame gaps, 16 ms timer gaps, and Long Tasks entries (≥50 ms). A frame gap of at least 100 ms indicates a visible freeze in this spike. The real Cancel button handler is scheduled 10 ms after worker PNG embedding begins or 10 ms after row 10 of the selected generation or packaging phase. The 250 ms target covers both scheduled-to-ack and click-to-ack, where acknowledgement means the batch stops, late success is suppressed, and editing resumes. Cleanup has its own timer. The runner still waits for confirmed removal, and a new run stays disabled during cleanup.
- The runner downloads each complete ZIP as `certificates_2026-12-01.zip`. Python independently checks exact ordered filenames, store mode and CRC, single pages, physical size, complete names, and artwork. The revised verifier checks both `ActualText` and exact `extract_text()` with `ToUnicode` on every PDF. PNG verification hashes decoded RGB pixels. JPEG verification hashes the original compressed bytes. The batch timings exclude download and verification.

## Recorded environment

HP EliteBook x360 1040 G5, Intel Core i7-8550U (8 logical CPUs), 17,015,463,936 bytes of RAM, Windows 11 Pro build 26300. Standalone Google Chrome 158.0.8127.37 ran headless at 1280 × 900 with a fresh profile per case. Runtime dependencies came from `npm ci` under Node 22.18.0 and npm 11.6.0. The independent verifier used Python 3.11.0, Pillow 12.0.0 and PyPDF2 3.0.1.

## Completed archives

The six original successful archives are capacity baselines integrated in `918571f`, with one trial per configuration on this laptop. Ambient host load can change the measured timings. The memory counter is the isolated Chrome process group's sampled private bytes in decimal MB.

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

The focused 100-row worker JPG rerun used five additional names in rows 007–011. They cover ligatures, a nonbreaking space, decomposed combining marks, and repeated shapes across subsets created from the same parsed face. It passed exact text extraction, filename, page, CRC, and artwork checks for all 100 entries. [Main Chrome baseline](../spikes/p0-7/evidence/main-chrome.json), [Worker Chrome baseline](../spikes/p0-7/evidence/worker-chrome.json), [Focused recheck](../spikes/p0-7/evidence/worker-review-recheck.json)

## Cancel and failure outcomes

The worker stopped immediately on Cancel during synchronous PNG preparation. The worker waits for the page's go-ahead before it can open any writer. Once generation starts, it honors the abort signal and closes or aborts its writer before the page restores editing. Acknowledgment measures the app's stop and excludes browser memory reclamation. All probes confirmed scratch removal, preserved editable input, and offered no download.

| Cancel during   | Completed entries in phase | Click to ack (ms) | Due to ack (ms) | Cleanup (ms) | 250 ms ack |
| --------------- | -------------------------: | ----------------: | --------------: | -----------: | ---------- |
| PNG preparation |                          0 |               0.5 |             1.1 |          4.5 | Pass       |
| PDF generation  |                         11 |              42.5 |            44.4 |         54.3 | Pass       |
| ZIP packaging   |                         10 |               7.8 |            10.1 |        533.9 | Pass       |

The historical worker packaging trace recorded 446.8 ms from click through cleanup, of which 442.3 ms was directory removal. The worker reached directory removal in 3.3 ms. The original baselines couple those intervals. The focused rerun measures and reports each interval independently. [Historical storage trace](../spikes/p0-7/evidence/worker-cancel-storage-trace.json)

The worker baselines also covered an injected PDF failure, a ZIP failure and a missing-glyph block. The focused rerun repeated the ZIP failure after ten entries. These cases preserved editable inputs and removed the scratch directory without exposing an archive.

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
node spikes/p0-7/chrome.mjs "$env:TEMP/p07-review-recheck.json" worker:jpg:100:fidelity worker:png:500:cancel-preparing worker:png:500:cancel-generation worker:png:500:cancel-packaging worker:jpg:100:zip-error
```

The runner records timing misses as `cancelWithin250ms: false` and continues collecting evidence. It exits nonzero for unexpected failures such as incomplete downloads, integrity mismatches, missing cleanup, or failure to cancel.

## Open owner decisions before Phase 3

- **Storage.** Evaluate single-pass, tab-scoped Blob streaming with the worker. Confirm capacity, browser-managed backing and cleanup at the actual target size. Persistent OPFS would require a separate owner decision on the session-only privacy boundary and a design for interrupted sessions, sign-out, quota and disk failures. The synthetic OPFS capacity result does not establish ephemeral production capacity.
- **Archive format.** A local boundary probe added 7,621,784 bytes of legal APP15 segments after the JPG fixture's JFIF segment. Pillow confirmed identical 2480 × 3508 decoded pixels. The installed `pdf-lib` preserved all 10,000,000 encoded JPEG bytes in one 10,000,957-byte art-only PDF. At 500 stored entries that projects to 5,000,478,500 bytes before names and ZIP headers, above the classic ZIP position ceiling of 4,294,967,295 bytes. The scratch writer fails closed before that boundary. The approved template and participant limits still apply. A smaller bulk cap would require a product change.
- **ZIP64 dependency.** Before Phase 3 packaging, seek approval to spike one replacement writer. `client-zip` provides a small store-only stream with ZIP64 and async entry input. `@zip.js/zip.js` provides ZIP64, store mode and an entry `AbortSignal`. Select one after checking dependency/license impact, atomic delivery, cancellation, 500-entry archives above 4 GiB, and extraction with supported browsers and Windows tools. Install the approved pinned dependency during Phase 3. [client-zip API](https://github.com/Touffy/client-zip/blob/master/README.md), [zip.js writer options](https://gildas-lormeau.github.io/zip.js/api/interfaces/ZipWriterAddDataOptions.html)

This report supplies the benchmark evidence for P0-7 review. Overall Phase 0 sign-off is separate. Hosted CI, real organizer Canva exports, and the release browser/device matrix require their own verification.
