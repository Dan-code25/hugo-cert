# UI/UX Design Plan

## AWS Student Builder Groups–Hugo Certificate Generator

| Document field    | Value                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Status            | Product-owner-approved design plan; technical validation and development-plan reconciliation pending        |
| Version           | 1.0                                                                                                         |
| Approved          | December 1, 2026                                                                                            |
| Audience          | Product owner, designers, development planner, implementers, and reviewers                                  |
| Primary workflow  | Desktop browser; one organizer working in one open tab                                                      |
| Deliverable scope | Design documentation only; no feature implementation or dependency installation authorized by this document |

## 1. Authority and scope

Read this document alongside the [approved PRD](PRD.md), [Supabase Authentication and Database Plan, including the ERD](supabase-auth.md), and [project architecture](project-structure.md). The [README](../README.md) describes the actual implementation status and installed dependencies.

The PRD governs product scope and acceptance criteria. The auth plan governs the authentication-only backend boundary. This document records the approved interaction and visual decisions within those boundaries. If implementation reveals a conflict, reconcile it explicitly rather than silently changing requirements. Section 12 identifies unresolved technical values and coordination responsibilities.

The MVP helps approved organizers turn finished certificate artwork and reviewed names into accurate individual PDFs. The main case is a CSV batch of about 100 participants, with a 500-participant launch target that must be demonstrated. Single mode supports one manually entered name.

All organizers have the same permissions. The managed-auth ERD does not imply project, participant, or issuance-record screens. There is no public signup, admin area, role selector, saved-project dashboard, history, participant portal, distribution workflow, or full certificate designer. Mobile-optimized certificate editing, custom font uploads, and persistent recovery remain deferred.

Templates, participant contents, layouts, and generated files stay in the browser. Supabase handles organizer authentication only. Never place participant names or certificate contents in application logs, analytics, URLs, or support diagnostics.

## 2. Experience principles and chosen approach

- Guide occasional organizers through a clear sequence while preserving their work when they go back.
- Make inclusion, counts, spelling, and layout issues visible before generation.
- Require explicit decisions at risky boundaries: name-column confirmation, destructive replacement, and generation.
- Preserve names exactly except for approved outer-whitespace trimming. Never silently omit entries, deduplicate, substitute glyphs, truncate names, or distort artwork.
- Explain failures where they can be corrected, and retain editable work after recoverable interruptions.
- Keep the interface restrained so the certificate artwork remains dominant.

### Approaches considered

| Approach                                | Benefit                                                              | Tradeoff                                                      | Decision       |
| --------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------- | -------------- |
| Guided workspace with revisitable steps | Clear sequence, contextual validation, manageable participant review | Requires explicit step/readiness state                        | Selected in Q1 |
| Freeform editor                         | Fast movement between tasks                                          | Easier to miss mapping and validation prerequisites           | Not selected   |
| Long single-page form                   | Everything is reachable on one page                                  | Cumbersome with hundreds of participants and editing controls | Not selected   |

The selected sequence is **Setup → Names → Layout → Preview & Download**. Generation, cancellation, failure, and output-ready presentations belong to the last step, rather than separate product areas.

## 3. Information architecture and navigation

### 3.1 Page and view inventory

| Page/view                     | Purpose                                                                  | Main action                                                             |
| ----------------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| Sign in                       | Approved organizer email/password authentication                         | Sign in                                                                 |
| Forgot password               | Request a recovery email                                                 | Send recovery email                                                     |
| Password setup                | Shared invitation and recovery capability, with context-specific heading | Set password / Reset password                                           |
| Link problem                  | Invalid, expired, or unusable invitation/recovery link                   | Request recovery or obtain a replacement invitation from the maintainer |
| Workspace: Setup              | Select mode, accept artwork, set physical page                           | Continue to names                                                       |
| Workspace: Names              | Manual entry or CSV mapping and participant review                       | Continue to layout                                                      |
| Workspace: Layout             | Position and style the shared single-line name area                      | Preview certificates                                                    |
| Workspace: Preview & Download | Validate, browse, generate, and download                                 | Generate N certificates / Generate certificate                          |
| Reauthentication              | Restore access without clearing working state                            | Sign in again                                                           |
| Identity mismatch             | Prevent another organizer from accessing retained work                   | Return to original account / Clear work and start new session           |
| Narrow-viewport advisory      | Recommend desktop space while keeping reflow-capable editing available   | Continue with stacked controls or widen the viewport                    |

These are experience responsibilities, not a prescribed route implementation. The development planner selects routes and callback handling while preserving these behaviors.

### 3.2 Workspace shell

Use a compact header containing the Hugo Certificate Generator identity and an organizer account control with Sign out. Do not invent an official logo; use a text identity until a suitable approved asset is available. Below it, show the four-step indicator, current step heading and instructions, main content, and Back/Continue actions. Prefer one clear primary action per view.

Keep a quiet workspace reminder visible: **“Work stays in this tab. Download before closing; refreshing clears your work.”** Upload help separately explains that template and participant contents stay in the browser. Authentication still needs network access; do not describe the whole app as offline.

Completed steps remain revisitable. Forward navigation requires the current step's blockers to be resolved. Changes make affected later readiness stale; they do not destroy editable data. Normal Back/Next navigation needs no discard confirmation. Browser Back follows workspace navigation, preserves work, and does not perform layout Undo. Entry to a later step without prerequisites redirects within the workspace to the first unmet prerequisite with an explanation.

Move focus to the new step heading after intentional navigation. Issue links instead focus the affected field or row. A disabled Continue/Generate action has a nearby persistent reason; a tooltip alone is insufficient.

## 4. User flows

```mermaid
flowchart TD
    A[Approved organizer signs in] --> B[Setup: mode, artwork, page]
    B --> C{Mode}
    C -->|Single| D[Enter one name]
    C -->|Bulk| E[Upload CSV and inspect headers/samples]
    E --> F[Explicitly confirm name column]
    F --> G[Review, edit, add, include/exclude]
    D --> H[Configure name layout and style]
    G --> H
    H --> I[Open required preview and validate included list]
    I --> J{Current blockers?}
    J -->|Yes| K[Follow issue to corrective control]
    K --> I
    J -->|No| L[Explicit Generate action with included count]
    L --> M[Live authentication verification]
    M -->|Network/service failure| N[Retry verification; preserve work]
    N --> M
    M -->|Expired/invalid access| O[Reauthenticate; preserve and hide work]
    O --> I
    M -->|Valid access| P[Prepare and generate; editing locked]
    P --> Q{Outcome}
    Q -->|Canceled/failed| R[Retain work; return to editing or retry]
    R --> I
    Q -->|All outputs and packaging succeed| S[Output ready]
    S --> T[Explicit PDF or ZIP download]
```

Authentication success never starts generation automatically. Single mode downloads one PDF; bulk mode downloads one complete ZIP containing one single-page PDF per included participant. Opening every individual preview is optional, but validation must cover every included entry.

## 5. Page specifications

### 5.1 Authentication

Use a shared split-screen card at 1024px and above for sign-in, recovery, password setup, and link states. The navy showcase pairs the organization identity with an illustrative certificate and the MVP's browser-only processing, 500-PDF batch target, and Canva artwork fidelity. The auth card has a 16px outer radius and the inner certificate showcase card has a 12px radius. On narrower screens, show the white form panel on its own with product identity, a direct heading, concise instructions, visible field labels, and an approved organizer access footer.

Use decorative leading icons for email and password, keep password visibility inside the field, and place the right-aligned Forgot password? action before the full-width coral Sign in button. Authentication supports email and password access for approved organizers only.

Email/password sign-in supports password managers, paste, appropriate autocomplete, and a labeled password-visibility control. Preserve the entered email on recoverable failure. Distinguish field errors from submission/service errors without exposing unnecessary account information.

Recovery requests use neutral copy such as **“If an approved account exists for this email, recovery instructions will be sent.”** Provide submitting, request-complete, and request-failed states. Do not invent a resend countdown; reflect actual provider limits if applicable.

Invitation and recovery share password setup, with a heading that explains the context. Display the actual configured password requirements before submission. Link validation/loading, invalid/expired link, submission, success, and failure are explicit states. A recovery-link problem offers another recovery request; an invitation problem directs the organizer to obtain another invitation from the maintainer. Do not invent a maintainer contact address.

Successful password setup returns to Sign in. Transitions within the running application preserve an existing workspace in that tab. Opening an email callback through full navigation/reload has the same loss risk as refresh; do not promise in-memory preservation across it. Where reauthentication needs email recovery, explain that the organizer should open the recovery link in another tab and return to sign in in the original working tab. The callback tab neither receives nor recovers certificate work. The development planner must validate the supported recovery and callback sequence without adding persistent certificate storage.

On authentication expiry, hide the editable workspace while keeping its state mounted. Show **“Sign in again to continue. Your work is retained in this tab.”** Successful same-account reauthentication returns to the preserved workspace and requires a fresh explicit generation action. A network/service verification failure instead offers Retry and does not claim the credentials expired. Revoked or otherwise denied access must not expose the workspace.

Retained work resumes only for the original organizer identity. If another organizer authenticates, keep the old work hidden; offer return to the original account or confirmed local clearing to start a new session. Never display old participant details to the new identity.

Explicit Sign out confirms loss when work exists and clears local certificate state even if the remote sign-out request fails. Report **“Local work cleared. Remote sign-out could not be confirmed.”** when appropriate, and provide an actionable remote-sign-out retry without restoring cleared work.

### 5.2 Setup

Bulk mode is initially selected. Present Single/Bulk as a labeled exclusive choice. Mode selection is not a new project or persisted preference.

Provide a file picker and optional drop zone for one finished PNG/JPG background without a participant name. State the 10 MB limit, supported formats, and browser-only handling before upload. File selection must work without dragging. While inspecting/decoding, show progress feedback and prevent conflicting replacements.

After acceptance, show the artwork thumbnail, filename, and useful image dimensions alongside page settings. A4 portrait and landscape require an explicit choice; custom width and height use millimeters. Explain proportion incompatibility next to the artwork/page settings. Do not automatically crop, stretch, change page selection, or claim safe pixel bounds before validation establishes them.

Invalid, unsupported, unreadable, oversized, or excessive-dimension replacements retain the previous valid template. A new template is accepted only after its file checks pass and the organizer confirms replacement when work would be discarded. An accepted image with incompatible page proportions remains visibly blocked until the organizer resolves page setup or artwork.

Continue requires valid artwork and compatible, valid page dimensions. The page and template apply to the whole batch.

### 5.3 Names: single mode

Show one labeled name field. Trim outer whitespace only; preserve capitalization, accents, punctuation, and internal spacing. A blank name blocks continuation. Corrections affect this tab only. Font support and fitting are checked with the actual configured certificate font/layout before generation.

### 5.4 Names: bulk mapping

Accept CSV with a header row. Before importing into the working participant list, show column headers and sample values. Suggest a recognizable name column, but leave selection empty when ambiguous. Never silently select the first column or infer only from name-like values.

Provide a separate **Confirm name column** action for both suggested and manually selected columns. Explain that one column is supported; combining first/last-name columns is outside the MVP. Duplicate or empty headers must remain distinguishable by column position where necessary. Exact parsing/encoding support and ambiguity rules require technical agreement.

Reject imports above 500 nonempty data rows with instructions to split the source file; never import just the first 500. Completely empty rows are ignored. A nonempty row with a blank mapped name stays visible as a blocking issue requiring correction or exclusion. Treat all imported values as text.

Validate candidate CSVs before destructive replacement. Mapping confirmation and replacement commit must not destroy the previous valid list if parsing or confirmation fails. Corrections do not modify the CSV or Google Sheet.

### 5.5 Names: participant review

Show total, included, excluded, and issue counts above an editable semantic table. Clearly distinguish participants affected from issue occurrences if presenting both. Columns are source row, name, inclusion checkbox, and issue status. Include Search, All / Issues / Excluded filters, Add participant, and pagination at 50 rows per page.

- Enter or leaving a name field commits an edit; Escape restores the value at the start of that edit. Ensure action handling commits pending edits before navigation/validation.
- Add participant creates a blank included row and focuses its name. Mark it as manually added with a stable distinguishable identity; never invent a CSV source row.
- Exclusion keeps the row, name, corrections, and source identity available for reinclusion. Duplicate warnings do not change inclusion.
- Search/filter/page changes affect the view only. Counts and generation scope describe the entire working list and included list, not the current page.
- Issue links reveal and focus the affected row across filtering and pagination. Keep row identity stable as names are edited.
- Make exact duplicate-comparison behavior discoverable once validated. Do not imply that case, accent, or spacing changes have already been approved for comparison or normalization.
- Keep additions and corrections available if included count exceeds 500, but block forward readiness until the organizer reduces it. Never silently exclude an entry to fit the limit.
- Continue requires at least one included participant, no blank included names, and no included-count violation. Excluded entries do not block generation for name/font/overflow issues.

### 5.6 Layout

At wide desktop sizes, use this composition:

```text
Header / account control
Setup  →  Names  →  [Layout]  →  Preview & Download
Layout heading and shared-batch explanation
+--------------------------------+---------------------------+
| Certificate canvas             | Typography                |
| Artwork + selected name area   | Font / size / color       |
|                                | Text alignment            |
|                                | Position / width / height |
|                                | Center area / Undo        |
+--------------------------------+---------------------------+
Previous / selected participant / Next     Zoom controls
Current participant fit status
Back                                      Preview certificates
Session-only reminder
```

The canvas displays one selected participant on the artwork with a selectable single-line name-area outline and drag/resize handles. Artwork is always shown proportionally. Provide fit-to-view and percentage zoom controls; zoom changes viewing scale only, never physical output or font size.

The settings panel groups curated certificate font, selected font size in points, palette and exact hex color, left/center/right text alignment, and numeric X/Y/width/height in millimeters. X/Y measure the name area's upper-left corner from the page's upper-left corner. Font-size and area limits come from technical validation.

**Center area on page** changes horizontal area position. **Center text** changes text alignment inside that area. Labels and help must make the distinction clear. The name area must remain within the output page; invalid numeric drafts receive actionable errors rather than silent clamping or movement.

Provide numeric controls and keyboard operation as alternatives to dragging/resizing. Previous/Next controls and a participant selector allow browsing included entries; identify the selected participant and position in the included list. Single mode omits unnecessary participant navigation.

Show selected font size and actual fitted size when automatic shrinking occurs, for example **“Reduced from [selected] pt to [fitted] pt to fit.”** Shrink only to the validated floor; never wrap or truncate. Unsupported glyphs and unresolved overflow are blockers. Do not suggest altering the participant's actual name as the default fix for a font limitation.

Undo applies to recent layout/style changes only, including centering and typography. One drag/resize gesture is one undo action; ordinary text editing retains native text undo. Capacity and input grouping need technical definition. Do not add redo or full participant-history features by implication.

Preview and PDF output must consume the same calculated layout/font metrics. Do not use an independently approximated preview. Font loading and calculation states remain visible; failed font loading blocks readiness rather than silently substituting a certificate font.

### 5.7 Preview & Download: review

Show included count, browsable certificate preview, selected participant's fit status, and a batch-wide validation summary. Provide Previous/Next and direct participant selection so every included certificate can be inspected without requiring each to be opened.

Group blockers separately from warnings, using text and icons as well as color. Each issue states the problem, affected input/participant, and corrective action. Links return to the relevant step/control. Duplicate and shrinking warnings do not require separate acknowledgment. Blank included names, unsupported characters, overflow, invalid page/layout, and other validation failures block generation.

Present stale/checking/ready states explicitly. Validate all included participants and await current preview results after relevant edits. Opening Preview is required; opening every participant is optional. The bulk primary action reads **Generate N certificates**, using the actual included count. Single mode reads **Generate certificate**. Explain authentication verification and browser processing without promising a duration.

### 5.8 Generation, cancellation, and failure

Generation replaces the editing area with a dedicated progress view. Lock editing and duplicate generation actions against a stable snapshot. Show real phases: Preparing, Generating X of N, and Packaging ZIP in bulk mode. Do not fabricate percentages or a time estimate. A packaging phase may be indeterminate when no reliable numeric measure exists.

Keep Cancel available through processing, including packaging, until completion is committed. Show Canceling until the active operation acknowledges stopping; prevent conflicting actions. Keep progress and Cancel accessible if the viewport narrows. Before starting over, leaving through app controls, or signing out during processing, stop the operation safely. Browser close/reload may terminate abruptly; recovery is not promised.

On cancellation, preserve inputs/layout and explain that no completed batch was delivered. On individual generation or packaging failure, provide no partial successful ZIP; explain the failure and offer Back to editing or Retry. Retry passes through current validation, explicit generation, and live authentication verification. Errors must not leak participant contents into diagnostics.

### 5.9 Output ready

Only show completion after every included PDF and required packaging step succeeds. Use **“N certificates ready”** or **“Certificate ready”**, output filename, and explicit Download ZIP/PDF. File naming must remain safe and distinct for duplicate names and use row numbering as required by the PRD; exact patterns remain a builder decision.

After handing the file to the browser, say **“Download started”**, not that it was saved successfully. Allow repeat downloads while the current prepared output remains available in the tab. Offer Back to editing and Start new batch. Any relevant edit invalidates the former output as a download for the current batch; release obsolete output resources safely. Never imply the tab is a durable download history.

## 6. Validation and UI state contract

| State or trigger                                                 | Required presentation                                                | Allowed next action                                          |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ |
| Initial/empty input                                              | Specific instructions and accepted formats/limits                    | Enter data or choose file                                    |
| Image decode / CSV parse / font load                             | Named loading state; preserve accepted work                          | Wait; recover from failure                                   |
| No confirmed CSV column                                          | Headers, samples, suggestion if unambiguous                          | Explicitly confirm selection                                 |
| Invalid replacement                                              | Inline reason; previous valid work retained                          | Choose corrected file                                        |
| Too many CSV rows                                                | Explain 500-nonempty-row import limit; no partial import             | Split source file                                            |
| Missing included name / zero included / included count above 500 | Summary and precise field/list error                                 | Edit, exclude/reinclude, or reduce count                     |
| Duplicate included names                                         | Nonblocking warning; comparison rule help                            | Review and retain/exclude intentionally                      |
| Name shrunk within floor                                         | Nonblocking warning with selected/actual size                        | Inspect or adjust layout                                     |
| Unsupported glyph / overflow / invalid page or area              | Blocking issue with affected participant/settings                    | Correct font/layout/page or resolve inclusion                |
| Preview stale / checking                                         | Explain pending validation; Generate unavailable                     | Wait or correct inputs                                       |
| Validation current, no blockers                                  | Count and generation action                                          | Explicit Generate                                            |
| Auth checking                                                    | Verification feedback; no duplicate starts                           | Wait                                                         |
| Auth network/service failure                                     | Verification unavailable; no generation                              | Retry                                                        |
| Auth expired/denied                                              | Hide work, retain it locally, explain access issue                   | Same-account reauthentication where permitted                |
| Different organizer signs in                                     | Keep prior work hidden                                               | Original account or confirmed clearing                       |
| Generating / packaging                                           | Phase, real progress where measurable, locked editing                | Cancel                                                       |
| Canceling                                                        | Acknowledgment pending; no success/download claim                    | Wait for safe stop                                           |
| Generation failed / canceled                                     | Explanation, preserved editable session, no partial ZIP              | Edit or retry                                                |
| Output ready                                                     | Count, filename, explicit download                                   | Download, edit, or start new                                 |
| Browser download requested                                       | “Download started”; output still available in tab                    | Repeat download if needed                                    |
| Search/filter has no matches                                     | Explain that only the view is empty                                  | Clear search/filter; inclusion unchanged                     |
| Narrow viewport                                                  | Advisory desktop notice; preserved work and stacked editing controls | Continue editing with numeric alternatives or widen viewport |

## 7. Destructive actions and session lifecycle

| Action                         | Retained                                       | Cleared/invalidated                                                     | Confirmation                                                                       |
| ------------------------------ | ---------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Back/Next or revisiting a step | All editable work                              | Readiness only where inputs changed                                     | No                                                                                 |
| Replace CSV                    | Template, page setup, numeric layout/style     | Old participants, edits/inclusion, mapping, validation, prepared output | When discarding existing work; parse candidate before commit and reconfirm mapping |
| Replace template               | Names, page setup, numeric layout/style        | Old artwork, relevant validation and output                             | When discarding existing work; validate candidate before commit                    |
| Switch Single/Bulk             | Template, page setup, layout/style             | Mode-specific names and dependent validation/output                     | When discarding names/work; do not silently carry a selected name across modes     |
| Start new batch                | Organizer authentication only                  | Entire certificate session and output                                   | When work exists                                                                   |
| Authentication expiry          | Entire local working session, hidden           | Generation access/readiness until verified                              | No destructive action                                                              |
| Same-user reauthentication     | Entire local session                           | Refresh affected validation/auth readiness                              | No automatic generation                                                            |
| Different-user clear/start     | New organizer authentication                   | Prior certificate work and outputs                                      | Explicit confirmed clearing                                                        |
| Generation failure/cancel      | Template, names, inclusion, page, layout/style | Incomplete outputs                                                      | Cancel itself is a direct action; do not imply completion                          |
| Explicit sign-out              | No certificate-session contents                | All local working state/output, including on remote request failure     | When work exists; stop active processing first                                     |
| Refresh/close/crash            | No recovery promise                            | In-memory session may be lost                                           | Browser leave warning where supported; cannot guarantee a prompt                   |

Never automatically reposition or resize the retained name area after template/page changes. Surface incompatibilities for correction. Undo history must not replay operations against incompatible replaced inputs; exact history-reset boundaries belong in the development plan and must not undermine retained numeric settings.

## 8. Visual design system

### 8.1 Direction and typography

Use a restrained light interface: white panels, pale neutral workspace, navy text, coral primary actions, subtle borders, minimal shadow, and modest rounding. No dark-mode switch in the MVP. Use supplied approved organization assets when available. The three organization brand colors are listed below.

Interface family:

```css
font-family:
  "Inter Variable",
  system-ui,
  -apple-system,
  "Segoe UI",
  Roboto,
  sans-serif;
```

Self-host Inter Variable with the appropriate license. Font asset selection/loading is a handoff requirement, not authorization to install packages. Certificate fonts are a separate curated licensed set validated for embedding, glyph coverage, and preview/export fidelity. Interface fallback fonts must never silently become certificate output fonts.

### 8.2 Approved foundations and implementation defaults

The owner approved brand anchors, font family, 16px body text, 14px labels/table text, 4px spacing scale, 8px panel corners, and 44px standard control height. The additional neutral/status values, heading scale, and motion values below are designer-selected implementation defaults within that direction. They remain subject to rendered contrast and usability checks rather than being technical-validation findings.

| Token role                             | Value                                         | Usage                                                      |
| -------------------------------------- | --------------------------------------------- | ---------------------------------------------------------- |
| Brand coral / action background        | `#f26c4f`                                     | Primary actions and restrained brand accents               |
| Soft coral / brand tint                | `#ffede9`                                     | Identity badges and certificate preview accents            |
| Brand navy / main text / links / focus | `#0f1f37`                                     | Headings, primary labels, links, focus outline             |
| On action                              | `#0f1f37`                                     | Navy labels/icons on coral                                 |
| Surface                                | `#ffffff`                                     | Forms, panels, table                                       |
| Workspace background                   | `#f8fafc`                                     | Neutral application surface                                |
| Secondary surface                      | `#f1f5f9`                                     | Quiet grouped controls and selected-row support            |
| Muted text                             | `#475569`                                     | Instructions and metadata                                  |
| Decorative border                      | `#cbd5e1`                                     | Panel/table separators; not the sole control boundary      |
| Control border                         | `#64748b`                                     | Identifiable input/control boundaries on light surfaces    |
| Success text/icon / surface            | `#166534` / `#f0fdf4`                         | Ready/success with explicit label                          |
| Warning text/icon / surface            | `#92400e` / `#fffbeb`                         | Duplicates and shrinking                                   |
| Error text/icon / surface              | `#b91c1c` / `#fef2f2`                         | Blocking errors and destructive confirmation emphasis      |
| Inverse text                           | `#ffffff`                                     | Navy or suitable dark semantic backgrounds                 |
| Body                                   | `1rem` (16px), line-height 1.5                | Normal instructions and forms                              |
| Small text                             | `0.875rem` (14px), line-height 1.5            | Labels, table, metadata; not arbitrary tiny help           |
| Step heading                           | `1.5rem` (24px), line-height 1.25, weight 600 | Current workspace stage                                    |
| Page heading                           | `2rem` (32px), line-height 1.25, weight 600   | Primary page title where appropriate                       |
| Spacing                                | 4, 8, 12, 16, 24, 32, 48px                    | Consistent gaps and padding, expressed in rem              |
| Panel radius                           | 8px                                           | Panels/dialogs and related controls                        |
| Auth card radii                        | 16px outer / 12px inner                       | Auth container and certificate showcase card               |
| Standard control height                | Minimum 44px                                  | Buttons, inputs, selects; allow growth for wrapped content |
| Focus                                  | 2px navy outline with 2px light offset        | Visible above all interaction states                       |
| Motion                                 | 150–200ms color/border feedback               | No decorative entrance choreography; honor reduced motion  |

Calculated contrast: white/coral **2.99:1**, navy/coral **5.53:1**, white/navy **16.52:1**, navy/soft coral **14.58:1**, and muted text/soft coral **6.69:1**. Do not use white normal-size labels on coral or coral as normal text on white. Coral alone is also insufficient as a required boundary against white; use a navy boundary where needed for primary controls. Never use coral alone to communicate errors.

Use a small primitive → semantic → component token structure, for example brand coral → action background → primary-button background. Reference semantic tokens in components. Implement within the existing styling architecture; no new token package or duplicate brand document is required.

Primary buttons retain navy text and an identifiable boundary; hover/pressed states may use a subtle navy overlay while preserving contrast. Secondary buttons use navy text and border on a light surface. Destructive actions use explicit verb labels and semantic error emphasis rather than recoloring every negative action. Disabled controls use muted treatment with a persistent reason; loading controls retain an action-specific label and prevent duplicate submission. Focus stays visible during hover, pressed, invalid, and busy states.

### 8.3 Reusable component responsibilities

Names below describe component responsibilities, not mandatory filenames or one-file-per-row architecture.

| Reusable UI                  | Required variants/states and behavior                                                                      |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Button / icon button         | Primary, secondary, destructive; default, hover, pressed, focus, disabled, busy; accessible name for icons |
| Labeled field                | Label, unit/help, error association; empty, draft, valid, invalid, read-only/disabled                      |
| Select / exclusive choice    | Clear current selection, keyboard access, visible label; no accidental mapping confirmation                |
| Checkbox                     | Included/excluded with row-specific accessible label; not color-only                                       |
| Status badge                 | Neutral, checking, ready, warning, blocked, excluded; text plus optional icon                              |
| Inline alert / error summary | Severity, explanation, correction/retry action; persistent for actionable issues                           |
| Confirmation dialog          | Named loss and retained data, explicit action and Cancel; safe initial focus and focus return              |
| File input/drop zone         | Idle, drag-over, inspecting, accepted, rejected/replacing; keyboard-accessible picker                      |
| Pagination                   | Page/count context, Previous/Next availability; search/filter changes stay coherent                        |
| Progress display             | Named phase, measurable count or indeterminate state, Cancel/Canceling; accessible announcements           |

Certificate-owned compositions include the stepper/workspace, template/page setup, CSV mapper, participant table, name-area editor, typography/position controls, browsable preview, batch validation summary, and output-ready view. Auth owns its forms and callback presentations. Truly domain-independent controls may be shared under the existing architecture. Presentation components display supplied state; hooks/state/processing own orchestration as specified in the architecture guide.

Reuse installed React, Tailwind, Lucide, and browser capabilities where suitable. This design does not select shadcn/Radix, a routing package, or any other new dependency. Any new dependency needs separate planning and explicit agreement.

## 9. Accessibility requirements

Target WCAG 2.2 AA. Compliance is a verification target, not a claim that the unimplemented product already conforms.

- Use meaningful landmarks, heading hierarchy, a skip link, native form/table semantics, visible labels, and descriptive button names. Decorative Lucide icons are hidden from assistive technology.
- All actions work by keyboard. Drag/resize also have numeric and single-pointer alternatives. Avoid hover-only instructions. Standard targets are 44px or larger with adequate separation.
- Keep text contrast at least 4.5:1 for normal text; essential component boundaries and focus indicators need at least 3:1 against adjacent colors. Check actual rendered hover, error, selected, and focus combinations. Distinguish statuses with words/icons, not color alone.
- Focus is visible and unobscured by headers, dialogs, or action areas. Dialogs receive focus, contain it while open, support appropriate dismissal, and return focus to a sensible surviving trigger. Confirming destructive loss is never the accidental default.
- Associate field errors with inputs. After a failed submitted action, focus the summary/first actionable error as appropriate. Do not repeatedly interrupt typing with announcements.
- Outside the canvas, expose selected participant text, page dimensions, name-area geometry, font settings, selected/fitted size, and issues. The visual canvas is not the sole source of certificate information. These equivalents support editing; exported PDF tagging/accessibility needs are not silently added to the MVP.
- Announce step changes, validation results, progress milestones, cancellation, and output readiness. Do not announce every processed name or flood live regions. Progress has a named phase and actual values where available.
- Do not disable browser zoom. Support text enlargement/reflow for forms, dialogs, instructions, and controls. A narrow-width editor fallback must not trap zoom users or hide session controls. Restrict any unavoidable two-dimensional viewport to artwork/data that actually requires it.
- Respect reduced motion; no animation is required to understand status. Password managers, paste, and password visibility remain available in auth.

## 10. Responsive behavior

| Available CSS viewport width | Intended behavior                                                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1280px and wider             | Canvas left, settings right; keep the artwork large and controls readable                                                                  |
| 1024–1279px                  | Canvas above settings; participant review remains usable with 50-row pagination                                                            |
| Below 1024px                 | Advisory desktop notice; keep file inputs, names, settings, and numeric layout controls available in a stacked layout; no hard editor gate |
| Down to 320px                | Reflow-capable editor controls, auth, dialogs, notices, errors, and session controls remain usable without page-level horizontal overflow  |

Breakpoints are initial layout targets to validate with real content, not device-detection rules or a way to disable zoom. Below 1024px, advise that a larger desktop viewport is recommended without replacing or disabling reflow-capable editing. File inputs, participant fields, settings, numeric layout alternatives, and workflow actions remain available. This refines Q15 under the approved Q25 clarification; it does not promise a mobile-optimized visual canvas editor. An existing session narrowed by window resize/zoom is retained. Generation continues, with progress and Cancel still usable. Keep account/session actions accessible. Widening returns the same step and data.

Allow labels/messages to wrap. Avoid fixed-height text regions and unbounded table columns for long Unicode names. If the data table needs local horizontal scrolling, identify the region and preserve keyboard access without making the whole page scroll sideways. Test actual controls, long names, and error copy at the intended widths.

## 11. Design validation and acceptance

This is a plan; browser usability, accessibility, output fidelity, and 500-participant performance are not yet verified. Implementation review should cover:

| Scenario                                                  | Observable design acceptance                                                                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First-time bulk organizer                                 | Can identify supported files, explicitly confirm the source column, review inclusion, configure layout, preview, and request the exact batch count                  |
| Single organizer                                          | Can enter one name and obtain one correct PDF without CSV/table-only controls                                                                                       |
| 100 and 500 synthetic participants                        | Counts and generation scope remain accurate across search, filters, pages, edits, additions, and exclusions; 500 capacity is demonstrated on a recorded environment |
| Duplicates, blank names, long names, Unicode              | No silent removal/substitution/truncation; correct warning/blocker distinction and direct corrective paths                                                          |
| Invalid replacement                                       | Existing valid work survives; confirmation states the actual loss                                                                                                   |
| Layout adjustment                                         | Mouse, keyboard, and numeric alternatives work; preview matches PDF and physical units are consistent                                                               |
| Authentication lapse / service failure / changed identity | Correct message and action; retained work is hidden until the original identity is verified; no automatic generation                                                |
| Generation failure / packaging failure / cancel           | No partial ZIP or false success; editable session retained; cancel acknowledgment honest                                                                            |
| Output ready                                              | Exact count and distinct files; browser download request is distinguished from a confirmed save                                                                     |
| Explicit sign-out                                         | Local certificate work cleared, including remote-request failure; no stale preview/output remains accessible                                                        |
| Responsive and zoom                                       | Wide/compact layouts work; narrow notice is advisory; names, settings, numeric editing, auth/dialogs, and processing controls remain usable at zoom                 |
| Keyboard and assistive technology                         | Logical focus, usable table/forms/dialogs, nonvisual preview information, concise status announcements                                                              |
| Visual system                                             | Inter/fallback behavior, approved color roles, rendered contrast, readable long content, and reduced motion checked                                                 |

Use synthetic participant fixtures. Follow the repository's risk-based testing policy: meaningful automated protection for logic/state/failure paths and browser inspection for visual behavior. The development plan owns test-tool selection and dependency approval. Do not treat document approval as a passed test, performance result, or authorization to install a framework.

## 12. Development coordination and unresolved validation

**Coordination status: pending.** The owner will ask the parallel development-planning agent to read this file before continuing that plan. No coordination acceptance or technical feasibility validation is claimed here.

| Topic                           | Design contract / unresolved value                                                                                                   | Required development-plan response                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Navigation and session lifetime | Four revisitable steps; browser Back retains work; auth hides rather than destroys the session                                       | Define routes/history and provider lifetime; preserve architecture boundaries                                                                  |
| Readiness and race handling     | All included entries validated; relevant edits stale readiness/output                                                                | Define revision/snapshot ownership, pending edit commits, and rejection of obsolete async results                                              |
| Replacement and undo            | Section 7 reset boundaries; retained numeric geometry must not silently move                                                         | Define atomic replacement, CSV mapping commit, undo capacity/grouping/reset boundaries                                                         |
| Auth verification               | Live pre-generation check; distinguish expiry, denied access, and unavailable service                                                | Validate intended revocation behavior from the auth plan; do not make stronger guarantees based only on cached state or assumed SDK behavior   |
| Identity boundary               | Same organizer resumes; another identity cannot see retained work                                                                    | Define identity association and confirmed clear/start transition                                                                               |
| Invitation/recovery callbacks   | Shared setup, success returns to Sign in; running-app transitions preserve work, full callback navigation/reload cannot guarantee it | Define actual callback URLs, password policy, link errors, separate-tab recovery guidance, SDK-session handling, and no automatic generation   |
| Sign-out failure                | Clear local work even on remote failure; active operation stops first                                                                | Define output/object-URL cleanup, remote retry, and prevention of accidental local access restoration                                          |
| Image safety                    | PNG/JPG up to 10 MB; pixel/dimension bounds and proportion tolerance unresolved                                                      | Validate safe bounds and exact actionable error copy; preserve artwork proportions                                                             |
| Page and area geometry          | mm page/X/Y/width/height; pt font size; numeric controls                                                                             | Define custom-page bounds, precision/increments, area bounds, tolerance, and invalid-input behavior                                            |
| Certificate fonts               | Curated licensed fonts; consistent preview/PDF glyph support; no fallback substitution                                               | Select assets/licenses, verify embedding and glyph checks, validate readable shrink floor                                                      |
| Interface font                  | Self-host Inter Variable and license; approved system fallback stack                                                                 | Plan asset sourcing, loading, fallback behavior, and layout stability                                                                          |
| CSV semantics                   | Explicit one-column mapping; Unicode/quoted values; distinguish ambiguous headers                                                    | Define encodings, parsing limits, sample display, stable identities, and duplicate comparison rules                                            |
| Generation and cancellation     | Locked snapshot; real phases; cancel through packaging; complete-batch rule                                                          | Define batch state transitions, safe cancellation, failure handling, packaging readiness, and resource cleanup                                 |
| Filenames and output lifetime   | Safe distinct row-numbered files; repeat download in current tab; stale output invalidated                                           | Define exact filename/row-number pattern including manual additions, sanitization, and resource lifetime                                       |
| Responsive implementation       | Initial 1280/1024 targets; narrow advisory retains work, stacked forms, numeric editing alternatives, and processing controls        | Validate actual content, reflow and keyboard/zoom behavior; no hard viewport gate or device sniffing; mobile-optimized canvas remains deferred |
| UI accessibility                | Keyboard/numeric editing, focus, summaries, accessible preview equivalent                                                            | Plan component contracts and selective assistive-technology/browser checks                                                                     |
| Capacity and browser support    | Desktop; normal 100 and target 500; no speed promise                                                                                 | Record browser/version matrix, reference device, image characteristics, duration, memory/cancellation evidence                                 |
| Dependencies                    | Existing stack first; no UI/routing/test/rendering packages approved here                                                            | Plan each needed dependency and obtain explicit agreement before installation                                                                  |

Technical values must be resolved before affected implementation or release validation as appropriate. If a spike shows an approved behavior is infeasible, bring back the concrete tradeoff; do not silently reduce capacity, omit accessibility, change data retention, or expand backend storage.

## 13. Decision and approval record

These question numbers refer to this UI/UX design session only, not earlier repository planning sessions.

| Decisions       | Owner-approved outcome                                                                                                                                                                     |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Q1–Q4           | Guided four-step workspace; restrained light direction; desktop-first scope; WCAG 2.2 AA target with non-drag alternatives                                                                 |
| Q2 amendment    | Interface family changed to Inter Variable with the specified system fallback stack; self-hosting proposed and accepted in subsequent consolidation                                        |
| Q5–Q9           | Bulk default and explicit page choice; editable/paginated participant review and explicit mapping; canvas/settings layout; batch validation; confirmations for destructive loss            |
| Brand amendment | Organization anchors supplied by owner: coral `#f26c4f`, navy `#0f1f37`, and soft coral `#ffede9`                                                                                          |
| Auth amendment  | Owner-approved desktop split-screen card with a navy certificate showcase and a white form panel. Narrow screens show the form panel on its own.                                           |
| Q10–Q14         | Navy-on-coral primary actions and light-only MVP; consistent auth screens; same-identity restoration; locked generation/progress/cancel; honest output-ready/download handling             |
| Q15–Q20         | Responsive targets; edit commit/Escape behavior; explicit replacement boundaries; mm/pt/% units; sizing/reusable UI foundations; persistent session guidance                               |
| Q21–Q24         | Navigation gates and focus/readiness rules; auth completion/sign-out failure behavior; actionable issues and accessible preview equivalent; consolidation and technical-validation handoff |
| Q25             | Below-1024px notice becomes advisory; names, settings, and numeric editing remain available in a stacked layout to support desktop zoom without adding a mobile-optimized canvas editor    |

On December 1, 2026, the owner answered “yes to all” to Q21–Q24, confirming shared understanding and authorizing consolidation into `docs/DESIGN.md`, then explicitly approved the Q25 responsive-accessibility refinement after document review. Detailed specifications here operationalize those decisions; designer-selected visual defaults are identified separately from explicit owner choices and unresolved technical values. Recovery-link wording also clarifies the existing no-recovery-after-navigation boundary rather than promising persistence. This approval covers design documentation, not implemented-product validation or the parallel development plan's acknowledgment.
