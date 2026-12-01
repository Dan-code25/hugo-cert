# Phase 0 integration review

Phase 0 implementation is reviewed and integrated on `Dan-code25/phase-0`, including the approved supplied-Canva validation addendum. All four technical exit criteria pass within the recorded scope, including hosted CI. Broader external validation is explicitly limited below. Phase 1 requires explicit owner approval. No main merge is authorized.

## Exit criteria

| Roadmap exit criterion                                                    | Local evidence                                                                                                            | Remaining gate                                                                                                         |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Formatting, lint, build/type checking and tests pass locally and in CI    | Combined branch checks recorded below; GitHub Actions fast gate configured                                                | Hosted CI must pass on the exact PR head                                                                               |
| Five licensed certificate fonts embed and pass glyph/missing-glyph checks | Nine static faces, OFL provenance, glyph audits and shaped-subset regression tests                                        | Owner-approved exception: Lora lacks U+0138; Great Vibes lacks U+0149/U+017F; every missing character remains blocking |
| Preview and PDF align and shrink without wrapping/truncation              | Independent DOM/PDF raster checks, exact Unicode mapping, 12 pt floor, shallow 6 mm areas, and supplied Canva JPEG checks | Broader browser/print/export validation remains; production baseline convention must be confirmed before Phase 2       |
| 500-certificate spike succeeds and records concurrency decision           | PNG and JPG 500-entry archives independently verified; dedicated worker selected                                          | Synthetic benchmark does not establish a production storage design or full input-envelope capacity                     |

## Verification evidence

The P0-6 and P0-7 workers and Gemini reviewers ran formatting, lint, type checking/builds and the 100-test combined suite. The coordinator's final integrated run passed `format:check`, `lint`, `build` (including type checking), and all 100 tests. Independent Gemini integration review of `origin/main..a755b0b` approved the actual combined diff with no blocking or major findings and independently passed formatting, lint, type checking, root/nested builds, and all 100 tests. Two stale documentation references were corrected afterward. Test totals are evidence, not coverage targets. Full standalone Chrome benchmarks are not repeated absent a source change affecting their results.

See [fidelity evidence](p0-6-fidelity.md) and [raw benchmark evidence](p0-7-benchmark.md) for reproducible commands, asset hashes, browser/hardware versions and per-case results. The measured device is an HP EliteBook x360 1040 G5, i7-8550U, 16 GiB RAM, Windows 11 Pro; benchmarks used standalone Chrome 158.0.8127.37.

| Worker benchmark                               |       PNG 500 |       JPG 500 |
| ---------------------------------------------- | ------------: | ------------: |
| Verified PDFs                                  |           500 |           500 |
| Total seconds                                  |        104.09 |         45.55 |
| ZIP bytes                                      | 2,499,434,327 | 1,192,922,101 |
| Sampled Chrome private-memory peak, decimal MB |           644 |           617 |
| Maximum page frame gap, ms                     |           9.2 |           8.7 |

Corrected cancellation acknowledgment was 1.1 ms in preparation, 44.4 ms in generation and 10.1 ms in packaging. Packaging scratch cleanup took another 533.9 ms and was separately awaited and verified; editing/start guards prevent races during cleanup. No partial or late ZIP was exposed. Gemini independently repeated preparation cancellation and verified exact extraction for a focused 100-entry archive.

## Architecture and approved decisions

- Browser-only processing, auth-only Supabase, feature boundaries and session-only production work remain unchanged. No Phase 1 implementation or Supabase configuration is included.
- Self-host Inter Variable for UI and the five static certificate families with OFL notices. The owner approved explicit missing-glyph blocking for the audited rare-character gaps; names are never substituted or truncated.
- The scratch renderer uses shared fontkit shaping, subset fonts and exact logical PDF text mapping. Exact pins and CMap tests guard its exported-library coupling. It is validation code, not a finished production engine.
- A dedicated browser worker is required for Phase 3 preparation/generation: the main-thread PNG preparation froze the page for roughly 4.9 seconds in the 500-entry baseline.
- OPFS in the spike stores synthetic data in a fresh disposable Chrome profile. Persistent production OPFS has not been approved. No templates or participant contents are sent to a backend.

## Remaining risks and decisions

1. The owner authorized publication of the dedicated branch and draft [PR #1](https://github.com/Dan-code25/hugo-cert/pull/1). [Hosted CI run 46652186843](https://github.com/Dan-code25/hugo-cert/actions/runs/46652186843) passed installation, formatting, lint, build/type checking and tests on `19e8d800e668196125e195ca7d6bd6879213b547`. This documentation update must also pass hosted CI on its exact PR head; check the PR status before merging. Do not bypass protections or merge without explicit approval.
2. The [supplied Canva JPEG](p0-6-canva-validation.md) passed the recorded local Chrome decode, artwork-preservation, text mapping, and normal/floor visual checks. Gemini independently approved the addendum, sample metadata, and paper-size math without findings. Other exports, standalone Edge/Firefox, physical printing, and broader device/input-envelope checks remain external validation; neither the synthetic benchmark nor this single JPEG replaces them.
3. Before Phase 2, confirm per-name ink centering versus a consistent font-metric baseline and convert unsupported GSUB cases into structured validation blockers. Current scratch code fails closed.
4. Before Phase 3, validate tab-scoped ephemeral storage at the measured multi-gigabyte output size. OPFS production adoption would change the session-only boundary and needs owner agreement.
5. Classic ZIP's 4,294,967,295-byte limit cannot cover every allowed 10 MB template at 500 entries. The measured legal JPEG envelope projects above 5.00 GB before headers. Plan and approve a ZIP64 writer spike before Phase 3; no dependency was added and no product limit was reduced. The benchmark fails closed at the classic limit.
6. Chrome expands a literal U+FB01 ligature during selection in two extra cases even though the saved PDF preserves exact Unicode. Record this viewer behavior; do not silently normalize the source name.

Worker → Reviewer → Fix → Re-review was completed for P0-2 through P0-7. P0-1 was previously reviewed and merged into the dedicated branch. Independent review approved the integrated diff and real-Canva evidence addendum with no outstanding blocking or major findings. Publication was subsequently authorized; this checklist does not grant permission to merge or start Phase 1.
