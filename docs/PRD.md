# Product Requirements Document

## AWS Student Builder Groups–Hugo Certificate Generator

| Document field                  | Value                                                                                        |
| ------------------------------- | -------------------------------------------------------------------------------------------- |
| Status                          | Approved MVP requirements                                                                    |
| Version                         | 1.0                                                                                          |
| Approval and documentation date | November 30, 2026                                                                            |
| Organization                    | AWS Student Builder Groups–Hugo                                                              |
| Primary users                   | Approved organization organizers                                                             |
| Product type                    | Internal web application                                                                     |
| Planned stack                   | React.js, TypeScript, Tailwind CSS, Supabase Authentication                                  |
| Supported primary workflow      | Desktop browser                                                                              |
| Implementation status           | MVP requirements approved; baseline application setup initialized; product features deferred |

> **MVP outcome:** An approved organizer turns a finished certificate background and a reviewed participant list into individual PDF certificates, without manually retyping every name into Canva.

## Contents

1. [Problem and goals](#1-problem-and-goals)
2. [Users and responsibilities](#2-users-and-responsibilities)
3. [MVP scope](#3-mvp-scope)
4. [User flow](#4-user-flow)
5. [Functional requirements](#5-functional-requirements)
6. [Validation and edge cases](#6-validation-and-edge-cases)
7. [Processing, privacy, and session behavior](#7-processing-privacy-and-session-behavior)
8. [Approaches and selected direction](#8-approaches-and-selected-direction)
9. [Launch acceptance criteria](#9-launch-acceptance-criteria)
10. [MVP boundaries and future candidates](#10-mvp-boundaries-and-future-candidates)
11. [Technical validation and builder decisions](#11-technical-validation-and-builder-decisions)
12. [Risks and dependencies](#12-risks-and-dependencies)

---

## 1. Problem and goals

### 1.1 Current process

Organizers collect event responses through Google Forms and view the resulting Google Sheet. They manually type each participant's name onto a certificate in Canva. For an event of approximately 100 participants, this repetitive work consumes time and introduces typographical errors.

### 1.2 Desired outcome

Organizers export their participant sheet as CSV, upload a finished certificate background, review the imported names, configure name placement once, and generate certificates for the entire included list. They can also generate one certificate using manual name entry.

### 1.3 Goals

- Eliminate repeated manual transcription of names from a sheet into a design tool.
- Make participant selection, spelling review, and layout issues visible before generation.
- Produce one accurate, single-page PDF per included participant.
- Support the normal 100-participant event and validate capacity for up to 500 participants per batch.
- Keep participant lists, templates, and certificate processing in the organizer's browser.

### 1.4 Non-goals and failure conditions

The MVP does not determine attendance or certificate eligibility, correct source names automatically, distribute certificates, or maintain issuance records.

The product fails its purpose if it silently selects the wrong name column, omits participants, replaces characters, truncates names, distorts artwork, or presents an incomplete batch as successful.

## 2. Users and responsibilities

| Actor       | Responsibilities                                                                                             | Access model                                                      |
| ----------- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------- |
| Organizer   | Prepare the eligible list, review names, configure the certificate, generate files, and distribute downloads | Individual approved account; same permissions as other organizers |
| Maintainer  | Provision organizer accounts, revoke access, and maintain the application                                    | Access managed outside the application's MVP interface            |
| Participant | Receives a certificate through the organizer's existing distribution process                                 | No application account or participant-facing workflow             |

Multiple organizer accounts are required. Shared credentials, public signup, administrator screens, role hierarchies, and approval workflows are outside the MVP.

## 3. MVP scope

| Capability                   | MVP requirement                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| Authentication               | Email/password sign-in and password recovery through Supabase; approved accounts only       |
| Certificate template         | One finished PNG/JPG background without the participant's name                              |
| Template upload limit        | Up to 10 MB; separate image-dimension limits require validation                             |
| Output page setup            | A4 portrait, A4 landscape, or custom physical dimensions                                    |
| Variable certificate content | One participant-name field                                                                  |
| Single mode                  | Manual name entry; one PDF download                                                         |
| Bulk mode                    | CSV upload; one ZIP containing individual PDFs                                              |
| Batch limit                  | Up to 500 nonempty participant rows per import and 500 included participants per generation |
| CSV name mapping             | Suggest a likely column where recognizable; organizer explicitly confirms                   |
| Review tools                 | Edit names, add participants, exclude rows, inspect duplicate warnings                      |
| Styling                      | Curated fonts, size, color, horizontal text alignment, and name-area positioning/resizing   |
| Positioning aids             | Center name area horizontally on the page; undo recent layout/style changes                 |
| Overflow handling            | Shrink long names to a defined minimum; block unresolved overflow                           |
| Preview                      | Browse all certificates and inspect warnings/errors before generation                       |
| Processing                   | Browser-based generation with progress and cancellation                                     |
| Persistence                  | Current open tab only; no saved projects or certificate history                             |

> The template already contains the event title, dates, signatures, logos, and other fixed artwork. Organizers prepare those elements in their existing design tool.

## 4. User flow

### 4.1 Main workflow

```mermaid
flowchart TD
    A[Sign in with approved account] --> B{Generation mode}
    B -->|Single| C[Upload template and set page size]
    B -->|Bulk| D[Upload template and set page size]
    C --> E[Enter one name]
    D --> F[Upload CSV]
    F --> G[Inspect headers and sample values]
    G --> H[Select or confirm name column]
    H --> I[Review, edit, add, or exclude participants]
    E --> J[Position and style name area]
    I --> J
    J --> K[Preview certificates and validate]
    K --> L{Blocking issues?}
    L -->|Yes| M[Correct data, font, page setup, or layout]
    M --> K
    L -->|No| N[Explicitly generate N certificates]
    N --> O{Generation outcome}
    O -->|Complete| P{Mode}
    P -->|Single| Q[Download one PDF]
    P -->|Bulk| R[Download complete ZIP]
    O -->|Failed or canceled| S[Preserve work and return to editing or retry]
    S --> K
```

If Mermaid rendering is unavailable, the sequence is: **Sign in → choose mode → upload template and set page size → enter/import names → review names → configure layout → preview and validate → generate → download.**

### 4.2 Organizer actions by stage

| Stage              | Organizer sees and does                                                             | Requirement to continue                                          |
| ------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Sign-in            | Email/password form and password recovery                                           | Valid approved account                                           |
| Mode and template  | Single/bulk selection, template upload, page dimensions                             | Valid image and compatible page proportions                      |
| Name input         | Manual field, or CSV headers and sample values                                      | Nonblank manual name, or explicitly confirmed name column        |
| Participant review | Editable names, inclusion controls, duplicate warnings, blank-name errors           | At least one included participant; blocking name errors resolved |
| Layout             | Certificate preview, name area, typography, positioning controls                    | Valid page and name-area configuration                           |
| Batch preview      | Participant count, browsable certificates, shrinking indicators, font/layout errors | All blocking validation errors resolved                          |
| Generation         | Explicit count, progress, cancel action                                             | Every included certificate generates successfully                |
| Download           | Single PDF or complete batch ZIP                                                    | Successful output preparation                                    |

### 4.3 Preview and generation readiness

- Preview is required before generation; opening every participant preview individually is optional.
- Changes to names, inclusion, fonts, layout, template, or page setup must be reflected in preview and validation before generation.
- The generation action identifies the current included count, such as **Generate 100 certificates**.
- Duplicate-name and automatic-shrinking indicators are warnings. Missing names, unresolved overflow, and unsupported font characters are blocking errors.

## 5. Functional requirements

### 5.1 Authentication and access

| ID      | Requirement                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| AUTH-01 | Support email/password sign-in for multiple individual approved organizer accounts.                                                 |
| AUTH-02 | Provide password recovery through Supabase Authentication.                                                                          |
| AUTH-03 | Disable public registration; maintainers provision and revoke accounts outside the application.                                     |
| AUTH-04 | Give all organizers the same application permissions.                                                                               |
| AUTH-05 | Require renewed sign-in before generation when authentication expires; retain work in the current open tab during reauthentication. |
| AUTH-06 | Clear the working session on explicit sign-out.                                                                                     |

### 5.2 Template and page setup

| ID     | Requirement                                                                                                |
| ------ | ---------------------------------------------------------------------------------------------------------- |
| TPL-01 | Accept a finished PNG/JPG image without the participant's name.                                            |
| TPL-02 | Reject unsupported, unreadable, oversized, or otherwise invalid template files with an explanation.        |
| TPL-03 | Accept uploads up to 10 MB subject to separately validated image-dimension limits.                         |
| TPL-04 | Support A4 portrait, A4 landscape, and custom physical page dimensions.                                    |
| TPL-05 | Require template and page proportions to match within a defined tolerance. Do not stretch or crop artwork. |
| TPL-06 | Apply one template and page size across the entire batch.                                                  |

### 5.3 Name entry and CSV import

| ID      | Requirement                                                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DATA-01 | Support a manually entered name for single-certificate generation.                                                                                      |
| DATA-02 | Accept CSV with a header row and one participant per data row.                                                                                          |
| DATA-03 | Display column headers and sample values before name-column confirmation.                                                                               |
| DATA-04 | Suggest a likely name column when its header is recognizable; leave the selection empty when ambiguous. Require explicit confirmation in either case.   |
| DATA-05 | Never silently use the first column or infer the selection only from values that resemble names.                                                        |
| DATA-06 | Import names from one selected column. Combining separate first-name and last-name columns is excluded.                                                 |
| DATA-07 | Support valid quoted CSV values, including names containing commas, and Unicode text. Treat imported values as text.                                    |
| DATA-08 | Ignore completely empty rows. Flag nonempty rows whose selected name is blank for correction or exclusion.                                              |
| DATA-09 | Block imports above 500 nonempty participant rows and explain that the file must be split. Do not silently import only the first 500.                   |
| DATA-10 | Allow editing imported names, adding missing participants, and excluding entries. Enforce the 500-included-participant limit after edits and additions. |
| DATA-11 | Trim leading/trailing whitespace while preserving capitalization, accents, punctuation, and internal spacing.                                           |
| DATA-12 | Warn about matching names without automatically removing them. The organizer decides which entries remain included.                                     |
| DATA-13 | Apply corrections only to the current batch; do not update the source CSV or Google Sheet.                                                              |

### 5.4 Name layout and typography

| ID     | Requirement                                                                                                                           |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| LAY-01 | Provide one single-line name area, with shared layout and style across the batch.                                                     |
| LAY-02 | Allow dragging/resizing the name area and centering it horizontally on the page.                                                      |
| LAY-03 | Offer a curated font list, font size, text color, and left/center/right text alignment. Text alignment operates inside the name area. |
| LAY-04 | Use fonts licensed for application use and inclusion in generated PDFs.                                                               |
| LAY-05 | Support undo for recent layout/style changes; exact history depth is a builder decision.                                              |
| LAY-06 | Automatically shrink long names from the selected size to a defined minimum to fit the area. Never silently truncate or wrap.         |
| LAY-07 | Block generation when an included name still overflows or cannot render with the selected font.                                       |
| LAY-08 | Keep preview and generated PDF layout consistent, including font rendering and automatic shrinking.                                   |

### 5.5 Preview, generation, and downloads

| ID     | Requirement                                                                                                                     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------- |
| GEN-01 | Provide a required preview stage with the included count and a way to browse every included certificate.                        |
| GEN-02 | Highlight names that shrink and identify blocking import, font, and layout issues.                                              |
| GEN-03 | Require an explicit generation action after current validation passes. Do not require opening every preview individually.       |
| GEN-04 | Produce exactly one single-page PDF for each included participant, using the configured physical page size.                     |
| GEN-05 | Download one PDF in single mode and one ZIP of individual PDFs in bulk mode.                                                    |
| GEN-06 | Use safe filenames with row numbers so identical names remain separate files. The exact filename pattern is a builder decision. |
| GEN-07 | Show generation progress, prevent duplicate generation actions, and allow cancellation.                                         |
| GEN-08 | Deliver the batch ZIP only after every included certificate succeeds. Never present a partial batch as complete.                |
| GEN-09 | On generation or packaging failure, explain the issue and preserve names and layout for retry.                                  |
| GEN-10 | On cancellation, stop generation and preserve current work for editing.                                                         |

## 6. Validation and edge cases

| Situation                                                     | Required handling                                                                    | Severity                            |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- |
| CSV has several plausible name columns                        | Require organizer selection and confirmation using visible headers and sample values | Blocks import confirmation          |
| CSV has no confidently identifiable name column               | Leave selection empty; allow manual selection                                        | Blocks import confirmation          |
| Separate first/last-name columns                              | Ask organizer to prepare one full-name column in the source sheet                    | Outside MVP transformation support  |
| Malformed or unreadable CSV                                   | Explain the failure; preserve existing valid work                                    | Blocks replacement/import           |
| Empty CSV, headers only, or all rows excluded                 | Explain that at least one included participant is required                           | Blocks generation                   |
| Completely empty CSV row                                      | Ignore it                                                                            | Informational                       |
| Nonempty row with blank selected name                         | Require correction or exclusion                                                      | Blocks generation                   |
| Matching names                                                | Warn and keep both unless organizer excludes one                                     | Warning                             |
| Name includes commas, accents, punctuation, or Unicode        | Parse valid CSV and preserve the text; validate chosen font coverage                 | Blocks only if invalid/unrenderable |
| Leading/trailing whitespace                                   | Trim it without changing internal spacing or spelling                                | Automatic normalization             |
| Name does not fit at selected size                            | Shrink within the permitted range and flag it in preview                             | Warning if it fits                  |
| Name still overflows at minimum size                          | Require layout adjustment or resolution of the entry                                 | Blocks generation                   |
| Unsupported characters in chosen font                         | Explain the affected entry; require a compatible font or corrected entry             | Blocks generation                   |
| More than 500 nonempty CSV rows                               | Reject the import and ask organizer to split the file                                | Blocks import                       |
| Manual additions exceed 500 included participants             | Require reducing the included list before generation                                 | Blocks generation                   |
| Unsupported, corrupt, oversized, or excessive-dimension image | Explain the problem; preserve the existing valid template                            | Blocks template acceptance          |
| Image/page proportions mismatch                               | Require compatible page setup or a different template; do not stretch/crop           | Blocks generation                   |
| Duplicate names or unsafe filename characters                 | Produce distinct, safe filenames using row numbers                                   | Automatic output handling           |
| Individual generation or ZIP packaging fails                  | Show failure; provide no partial successful batch; preserve work                     | Recoverable failure                 |
| Organizer cancels                                             | Stop generation; return to editing with work retained                                | Recoverable interruption            |
| Replacement would discard valid work                          | Ask for confirmation before replacing the template or participant list               | Confirmation required               |
| Authentication expires                                        | Retain open-tab work; require sign-in before generation                              | Blocks generation pending sign-in   |
| Explicit sign-out                                             | Clear working state                                                                  | Session ends                        |
| Refresh, navigation, tab closure, or crash                    | Warn before leaving where supported; no post-refresh/closure/crash recovery          | Known MVP limitation                |

Warnings do not authorize automatic changes to participant eligibility or removal of entries. The organizer remains responsible for the included list.

## 7. Processing, privacy, and session behavior

### 7.1 Data boundary

```mermaid
flowchart LR
    A[Approved organizer] --> B[Browser application]
    B <-->|Authentication only| C[Supabase Authentication]
    D[Local template and CSV] --> B
    B --> E[Local review, preview, and generation]
    E --> F[PDF or ZIP download]
```

- Application code must not upload templates, participant names, or generated certificate contents to the application backend.
- Supabase is used for authentication; it is not used to store participant records, templates, projects, or certificate outputs in the MVP.
- Participant names and certificate contents must not appear in application logs or analytics.
- The selected processing approach is not a background server job: generation depends on the open browser tab and the organizer's device.

### 7.2 Session lifecycle

| Event                                           | Working-state behavior                                            |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| Normal editing                                  | Retain names, template, layout, and page setup in the current tab |
| Import validation failure                       | Keep existing valid work                                          |
| Generation failure or cancellation              | Keep work available for correction or retry                       |
| Intentional replacement                         | Confirm before discarding work                                    |
| Authentication expiry                           | Keep work while reauthentication occurs in the open tab           |
| Explicit sign-out                               | Clear working state                                               |
| Refresh, tab closure, crash, or browser restart | No recovery guarantee; organizer restarts from source files       |

No saved projects, automatic recovery across reloads, shared workspaces, or cross-device continuation are included.

## 8. Approaches and selected direction

| Approach considered                        | Benefits                                                                             | Tradeoffs                                                    | Decision     |
| ------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | ------------ |
| Browser processing                         | Fits the no-history requirement and keeps certificate data on the organizer's device | Depends on device resources and keeping the tab open         | **Selected** |
| Server processing                          | Could support background jobs and more consistent processing resources               | Requires uploads, job infrastructure, and data cleanup rules | Deferred     |
| Hybrid: browser preview, server generation | Allows local interaction with server generation                                      | Adds both browser and server responsibilities                | Deferred     |

### Supporting product decisions

| Decision                                      | Selected direction               | Reason                                                                       |
| --------------------------------------------- | -------------------------------- | ---------------------------------------------------------------------------- |
| CSV versus direct Google Sheets import        | CSV for MVP                      | Preserves the existing Sheets source while keeping integration scope limited |
| Name-column automation                        | Suggest, then explicitly confirm | Reduces effort without silently choosing the wrong participant field         |
| Background images versus certificate designer | Finished PNG/JPG background      | Keeps the tool focused on name placement and bulk generation                 |
| Downloads versus issuing platform             | Download-only PDFs/ZIP           | Organizers retain their existing distribution process                        |
| Session-only versus saved projects            | Current open tab only            | Avoids adding project storage and history to the first release               |

The planned stack is React.js, TypeScript, Tailwind CSS, and Supabase Authentication. CSV parsing, PDF generation, ZIP packaging, and font-handling libraries remain implementation choices subject to the requirements above.

## 9. Launch acceptance criteria

These are release gates. Capacity and correctness must be demonstrated rather than assumed.

| ID    | Acceptance scenario            | Passing result                                                                                                                                                                          |
| ----- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-01 | Approved and unapproved access | Approved individual accounts can sign in; no public signup path exists; expired authentication requires renewed sign-in before generation.                                              |
| AC-02 | Single certificate             | Organizer enters one name, configures a valid template/layout, previews it, and downloads one correct single-page PDF.                                                                  |
| AC-03 | Normal 100-participant event   | Organizer completes the full CSV-to-ZIP workflow, including column confirmation, review, layout, preview, generation, and download.                                                     |
| AC-04 | Batch completeness             | PDF count equals the included participant count, with one distinct file per included entry and none for excluded entries.                                                               |
| AC-05 | Text and layout fidelity       | Reviewed names, supported accents/Unicode, font style, color, placement, and permitted shrinking match preview. Artwork remains undistorted and page dimensions are correct.            |
| AC-06 | Data and layout validation     | Blank names, unresolved overflow, unsupported font characters, invalid inputs, and incompatible page proportions prevent the relevant action with clear explanations.                   |
| AC-07 | Duplicate handling             | Duplicate names remain unless excluded and produce separate files with safe, distinct filenames.                                                                                        |
| AC-08 | Capacity target                | A batch of 500 included participants generates and packages successfully without crashing on a recorded reference laptop/browser. A larger import is blocked without silent truncation. |
| AC-09 | Progress and cancellation      | Generation displays progress, prevents duplicate starts, and allows cancellation with names/layout retained.                                                                            |
| AC-10 | Failure handling               | A failed certificate or ZIP packaging operation produces no partial successful batch download and preserves work for retry.                                                             |
| AC-11 | Session behavior               | Destructive replacement requires confirmation; expiry preserves open-tab work; explicit sign-out clears it; no recovery after refresh/closure is promised.                              |
| AC-12 | Data boundary                  | Verification confirms that templates, participant names, and certificate contents are absent from backend uploads, application logs, and analytics.                                     |
| AC-13 | Authentication lifecycle       | Password recovery works; a maintainer can provision and revoke individual organizer access using the documented external process.                                                       |

### Performance and supported environment

- Desktop is the supported editing workflow for the MVP.
- Record the reference device, operating system, browser/version, template characteristics, and generation duration for the 100- and 500-participant scenarios.
- No fixed generation-time guarantee has been approved. Measure performance before making speed claims.
- If the 500-participant target cannot be demonstrated, address the limitation or explicitly revisit the requirement before launch; do not silently reduce capacity.

## 10. MVP boundaries and future candidates

The following are possible future features, not commitments or hidden MVP requirements.

| Area                  | Included in MVP                                           | Deferred                                                                     |
| --------------------- | --------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Data input            | CSV export/upload and manual single-name entry            | Google Sheets links, synchronization, other source integrations              |
| Name mapping          | One confirmed name column                                 | Combining first/last-name columns and more complex transformations           |
| Output                | One PDF or ZIP of individual PDFs                         | Email delivery, participant retrieval pages, combined multi-certificate PDFs |
| Issuance              | Organizer decides eligibility                             | Attendance checks, completion validation, approval workflows                 |
| Verification          | Downloaded certificate files                              | Public verification, QR codes, certificate IDs, issuance records             |
| Storage               | Open-tab working state                                    | Saved templates, projects, history, cross-device recovery                    |
| Processing            | Browser-based generation, up to 500 included participants | Background server jobs and larger batches                                    |
| Access administration | Maintainer-managed accounts outside app                   | In-app invitations, account administration, roles                            |
| Design                | Finished image plus one styled name area                  | Full designer, extra elements, rotation, multiple variable fields            |
| Template formats      | PNG/JPG                                                   | PDF templates and editable Canva imports                                     |
| Fonts                 | Curated licensed list                                     | Custom font uploads                                                          |
| Devices               | Desktop editing                                           | Mobile-optimized editor                                                      |

## 11. Technical validation and builder decisions

The product scope is approved. The following details are deliberately assigned to implementation and validation; their exact values are not yet approved product facts.

| Item                      | Builder responsibility                                                                    | Constraint                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Font selection            | Choose a useful curated set, check licenses, validate PDF inclusion and glyph coverage    | No custom uploads; unsupported characters must be surfaced before generation          |
| Image dimensions          | Set safe pixel/dimension bounds and user-facing errors                                    | 10 MB upload limit alone does not establish safe memory use                           |
| Aspect-ratio tolerance    | Define and test the permitted template/page difference                                    | Preserve proportions without visible stretching or cropping                           |
| Minimum font size         | Choose and validate a readable shrink floor                                               | Block remaining overflow; do not truncate or wrap names                               |
| Custom page sizes         | Define units, permitted dimensions, and validation                                        | Output must use explicit physical dimensions consistently across the batch            |
| Name-area constraints     | Choose sensible bounds and control precision                                              | Name must fit the configured area and remain inside the output page                   |
| Undo                      | Define history depth and interactions                                                     | Undo applies to recent layout/style changes; full document history is not required    |
| Duplicate comparison      | Define and communicate matching rules                                                     | Warn only; do not automatically remove entries or rewrite names                       |
| CSV details               | Define supported encoding behavior and handling of ambiguous headers                      | Support Unicode and valid quoted values; make the confirmed source column unambiguous |
| Filename pattern          | Choose row numbering and safe normalization rules                                         | One distinct file per included entry, including duplicate names                       |
| Reference environment     | Record representative desktop hardware and supported browser/version matrix               | Demonstrate 100- and 500-participant scenarios                                        |
| Rendering and memory      | Validate preview/PDF consistency, batching, packaging, and cancellation                   | Browser processing; complete-batch delivery; no partial success                       |
| Authentication operations | Document external provisioning/revocation and validate password recovery/reauthentication | No public registration or in-app administration                                       |

If validation requires changing an approved requirement, return the proposed scope change for agreement instead of silently changing product behavior.

## 12. Risks and dependencies

| Risk or dependency                                                | Product response                                                                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Source sheet contains misspelled names or ineligible participants | Organizer review and eligibility responsibility remain explicit                                         |
| Automatic mapping suggests the wrong field                        | Require visible sample values and explicit column confirmation                                          |
| Device resources cannot handle a large batch or template          | Validate image bounds and capacity; show progress/errors; preserve work on recoverable failure          |
| Long names or missing font glyphs produce incorrect certificates  | Preview all entries, shrink within bounds, and block unresolved rendering issues                        |
| Organizer closes or refreshes the tab                             | Warn where supported; clearly communicate the session-only limitation                                   |
| Canva image export has insufficient visual quality                | Include representative real certificate artwork in output-quality validation                            |
| Required font is outside the curated set                          | Use an available compatible font or consider a later curated-font update after license/rendering checks |
| Authentication or password-recovery configuration is incomplete   | Validate access provisioning, recovery, expiry, and revocation before launch                            |

### Approval record

The product owner approved the consolidated MVP, workflow, edge-case behavior, launch criteria, and future-scope boundaries on November 30, 2026, and authorized documenting them in `docs/PRD.md`.

The original PRD approval authorized requirements documentation only. The product owner subsequently authorized the React/TypeScript/Tailwind baseline setup, folder skeleton, and Lucide icons. See [project-structure.md](project-structure.md) for that setup decision record. Authentication configuration and certificate-feature implementation remain deferred.
