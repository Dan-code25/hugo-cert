# Project Structure and Naming Conventions

## AWS Student Builder Groups–Hugo Certificate Generator

| Document field        | Value                                                                                 |
| --------------------- | ------------------------------------------------------------------------------------- |
| Status                | Approved planning decisions                                                           |
| Version               | 1.1                                                                                   |
| Last updated          | December 1, 2026                                                                      |
| Product requirements  | [PRD.md](PRD.md)                                                                      |
| Planned stack         | React.js, TypeScript, Tailwind CSS, Supabase Authentication                           |
| Organization approach | Feature-based                                                                         |
| Implementation status | Baseline application and folder skeleton initialized; feature implementation deferred |

> **Purpose:** Give contributors a predictable place for application code, explain who owns each responsibility, and establish consistent filenames without introducing unnecessary layers.

## Contents

1. [Principles and selected approach](#1-principles-and-selected-approach)
2. [Target folder tree](#2-target-folder-tree)
3. [Folder and file responsibilities](#3-folder-and-file-responsibilities)
4. [Naming conventions](#4-naming-conventions)
5. [Import and ownership boundaries](#5-import-and-ownership-boundaries)
6. [Certificate state and authentication lifecycle](#6-certificate-state-and-authentication-lifecycle)
7. [Shared layout and generation responsibilities](#7-shared-layout-and-generation-responsibilities)
8. [Testing and fixtures](#8-testing-and-fixtures)
9. [Assets and configuration](#9-assets-and-configuration)
10. [Contributor placement guide](#10-contributor-placement-guide)
11. [Deferred decisions and approval record](#11-deferred-decisions-and-approval-record)

---

## 1. Principles and selected approach

### 1.1 Selected approach: organize by feature

The application has two initial features:

- **Authentication:** organizer identity, sign-in, password recovery, and sign-out.
- **Certificates:** template setup, participant input/review, name layout, preview, and generation.

Certificate workflow steps stay within one feature because they share the same working session, validation, and rendering behavior. The application layer composes both features.

| Approach considered                      | Benefit                                  | Tradeoff                                                               | Decision                                     |
| ---------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------- |
| Global folders by file type              | Simple starting layout                   | A feature's components, hooks, types, and processing become scattered  | Not selected                                 |
| Feature-based organization               | Related behavior and tests stay together | Requires clear rules for shared code                                   | **Selected**                                 |
| Separate feature for every workflow step | Makes each step visibly separate         | Adds coordination boundaries around closely connected state and layout | Deferred unless genuine independence emerges |

### 1.2 Working principles

1. Create source files when they have an implemented responsibility. The approved initial folder skeleton uses `.gitkeep` markers, without placeholder feature implementations.
2. Keep domain-specific code inside its feature.
3. Share code when there is a concrete shared purpose; do not move a component globally just because it is reusable within one feature.
4. Keep UI orchestration separate from CSV parsing, layout calculations, and PDF/ZIP processing.
5. Preserve one source of certificate-session state and one shared set of layout calculations.
6. Use descriptive filenames and direct imports instead of catch-all modules and blanket export files.
7. Keep all project-authored named types/interfaces in an owning `types/` folder, including component props and implementation-specific definitions.
8. Keep presentation components focused on prepared data and callbacks; hooks orchestrate behavior, state modules own transitions, and processing modules own data logic.

The root [AGENTS.md](../AGENTS.md) records the approved skill routing, proportional testing policy, and day-to-day working rules.

## 2. Target folder tree

This is an approved target structure. The initial application shell, stylesheet, configuration, and empty directories are initialized; the feature files below remain planned. The display name `hugo-cert/` represents the project root; it does not require renaming the current workspace.

```text
hugo-cert/
├── AGENTS.md                      # Agent working rules
├── docs/
│   ├── PRD.md
│   └── project-structure.md
│
├── public/
│   └── fonts/
│       └── <font-family>/          # Font files and license
│
├── src/
│   ├── app/
│   │   ├── App.tsx                 # Composition and navigation
│   │   └── AppProviders.tsx        # Provider setup and lifecycle
│   │
│   ├── components/
│   │   └── ui/                     # Domain-independent shared controls
│   │       ├── Button.tsx
│   │       ├── ConfirmDialog.tsx
│   │       └── types/
│   │           ├── button.types.ts
│   │           └── confirm-dialog.types.ts
│   │
│   ├── features/
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   │   ├── SignInForm.tsx
│   │   │   │   ├── ForgotPasswordForm.tsx
│   │   │   │   └── ResetPasswordForm.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── use-auth.ts
│   │   │   │   └── use-sign-in.ts
│   │   │   ├── state/
│   │   │   │   └── AuthProvider.tsx
│   │   │   └── types/
│   │   │       ├── auth.types.ts
│   │   │       └── sign-in-form.types.ts
│   │   │
│   │   └── certificates/
│   │       ├── CertificateWorkspace.tsx
│   │       ├── certificate-limits.ts
│   │       ├── fonts.ts
│   │       │
│   │       ├── components/
│   │       │   ├── TemplateUpload.tsx
│   │       │   ├── PageSetup.tsx
│   │       │   ├── ParticipantImport.tsx
│   │       │   ├── NameColumnSelector.tsx
│   │       │   ├── ParticipantReview.tsx
│   │       │   ├── CertificateEditor.tsx
│   │       │   ├── NameStyleControls.tsx
│   │       │   ├── CertificatePreview.tsx
│   │       │   └── GenerationProgress.tsx
│   │       │
│   │       ├── hooks/
│   │       │   ├── use-certificate-session.ts
│   │       │   ├── use-participant-review.ts
│   │       │   └── use-certificate-generation.ts
│   │       │
│   │       ├── state/
│   │       │   ├── CertificateSessionProvider.tsx
│   │       │   ├── certificate-reducer.ts
│   │       │   └── certificate-reducer.test.ts
│   │       │
│   │       ├── lib/
│   │       │   ├── validate-template.ts
│   │       │   ├── parse-participants.ts
│   │       │   ├── parse-participants.test.ts
│   │       │   ├── validate-participants.ts
│   │       │   ├── calculate-name-layout.ts
│   │       │   ├── calculate-name-layout.test.ts
│   │       │   ├── generate-certificate.ts
│   │       │   ├── generate-batch.ts
│   │       │   └── create-certificate-filename.ts
│   │       │
│   │       └── types/
│   │           ├── certificate.types.ts
│   │           ├── participant.types.ts
│   │           ├── participant-review.types.ts
│   │           └── certificate-session.types.ts
│   │
│   ├── lib/
│   │   └── supabase.ts             # Supabase client configuration
│   │
│   ├── styles/
│   │   └── globals.css
│   │
│   └── main.tsx                    # Browser entry point
│
├── tests/
│   ├── e2e/                        # Complete browser workflows
│   └── fixtures/                   # Synthetic CSVs and template images
│
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Existing `.agents/`, skill files, and other development-support materials remain separate from product source code and are omitted from this application-focused tree.

The approved baseline now uses Vite and npm, with `index.html`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, and `package-lock.json` at the root. Tailwind uses its Vite plugin and the global CSS import. Icons use `lucide-react`. Prettier is configured through `.prettierrc.json` and `.prettierignore`, with two-space indentation and semicolons enabled; use `npm run format` and `npm run format:check`. Routing, UI component libraries, lint tools, and test frameworks remain undecided.

The hooks and type files shown are examples of meaningful responsibilities, not a required file count. Add further prop/type files under their owner's `types/` as implementations require them. App-only definitions may use `src/app/types/`; genuinely cross-application definitions may use `src/types/`. Neither folder is needed until such definitions exist. The December 1 documentation update does not create or move application files.

## 3. Folder and file responsibilities

### 3.1 Application and shared infrastructure

| Location                   | Owns                                                     | Boundary                                                             |
| -------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/main.tsx`             | Browser application entry point                          | Keep feature behavior out of startup code                            |
| `src/app/App.tsx`          | Composition, navigation, and authenticated access gating | Coordinates features without taking over their internal processing   |
| `src/app/AppProviders.tsx` | Provider composition and lifetime                        | Keep certificate state alive during reauthentication                 |
| `src/components/ui/`       | Shared controls with domain-independent behavior         | No participant, certificate, or authentication business logic        |
| `src/lib/supabase.ts`      | Supabase client configuration                            | Authentication integration only for this MVP; no participant storage |
| `src/styles/globals.css`   | Global styles and Tailwind entry/setup                   | Feature behavior does not belong in styling infrastructure           |

### 3.2 Authentication feature

| File                                | Responsibility                                                                                      |
| ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| `state/AuthProvider.tsx`            | Own authentication state and expose operations, including sign-in, recovery, and sign-out as needed |
| `hooks/use-auth.ts`                 | Provide React access to authentication context                                                      |
| `hooks/use-sign-in.ts`              | Coordinate sign-in form behavior and outcomes                                                       |
| `components/SignInForm.tsx`         | Display credential fields and outcomes; forward events to supplied callbacks                        |
| `components/ForgotPasswordForm.tsx` | Display the recovery-request form; forward submission to its callback                               |
| `components/ResetPasswordForm.tsx`  | Display the new-password form and supplied validation/results                                       |
| `types/`                            | Own auth domain, context, hook contract, and component-prop type definitions                        |

Authentication does not own certificate-session state. The application coordinates session cleanup when an explicit sign-out occurs.

### 3.3 Certificate feature entry and configuration

| File                         | Responsibility                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| `CertificateWorkspace.tsx`   | Compose workflow UI using prepared data and callbacks supplied by hooks             |
| `types/certificate.types.ts` | Define certificate-domain types used by state, hooks, components, and processing    |
| `certificate-limits.ts`      | Hold approved or validated limits such as participant count and upload bounds       |
| `fonts.ts`                   | Describe curated fonts, asset references, and metadata needed by preview/generation |

All project-authored named TypeScript types and interfaces belong in the owning `types/` folder, including component props, hook contracts, reducer actions, and implementation-specific types. Group definitions by meaningful responsibility rather than creating a file for every alias. Keep participant, certificate, and UI-prop definitions distinct where they serve different concerns. Runtime constants and behavior remain outside `types/`.

### 3.4 Certificate UI

| File                     | Responsibility                                                           |
| ------------------------ | ------------------------------------------------------------------------ |
| `TemplateUpload.tsx`     | File-selection UI and supplied upload validation results                 |
| `PageSetup.tsx`          | Page-dimension controls and supplied proportion feedback                 |
| `ParticipantImport.tsx`  | CSV selection UI and supplied import status                              |
| `NameColumnSelector.tsx` | Headers/samples, supplied suggestion, and confirmation controls          |
| `ParticipantReview.tsx`  | Participant rows, edit/add/exclude controls, and supplied warnings       |
| `CertificateEditor.tsx`  | Visual name-area placement/resizing controls                             |
| `NameStyleControls.tsx`  | Font, size, color, and alignment controls                                |
| `CertificatePreview.tsx` | Display calculated certificate layout and participant preview results    |
| `GenerationProgress.tsx` | Generation status, progress, cancellation, and result/error presentation |

Presentation components receive prepared data and callbacks. They render markup, map prepared items into JSX, display conditional UI, and forward events to callbacks. They do not directly mutate participant data, parse CSVs, detect duplicates, determine eligible participants, calculate name fitting, or launch processing pipelines.

Feature hooks coordinate those interactions with state and processing functions. Providers remain in `state/` as infrastructure components; they are not subject to the presentation-only role. Extract hooks for meaningful behavior, not automatically for every trivial component.

### 3.5 Certificate processing

| File                             | Responsibility                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------- |
| `validate-template.ts`           | Check template acceptance rules and report actionable problems                                |
| `parse-participants.ts`          | Parse CSV structure and expose headers/rows for explicit name-column mapping                  |
| `validate-participants.ts`       | Validate the selected participant list, including blank names, counts, and duplicate warnings |
| `calculate-name-layout.ts`       | Calculate name fitting, font size, alignment, and placement for preview and export            |
| `generate-certificate.ts`        | Render one certificate into a PDF using the shared calculated layout                          |
| `generate-batch.ts`              | Coordinate generation, progress, cancellation, and ZIP packaging                              |
| `create-certificate-filename.ts` | Produce safe, distinct filenames with row numbers                                             |

The parser's name describes its domain purpose; it must still expose mapping information before importing names from the organizer-confirmed column. Do not let parsing bypass the confirmation step.

### 3.6 Hooks, state, and type ownership

| Location                            | Responsibility                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------- |
| Feature `hooks/`                    | Workflow/event orchestration and access to feature state                      |
| Feature `state/`                    | Providers, session ownership, reducers, and state transitions                 |
| Feature `types/`                    | All named project type/interface declarations for that feature                |
| `src/components/ui/types/`          | Shared UI prop and interaction type declarations                              |
| `src/app/types/`, when needed       | App-composition-only type declarations                                        |
| `src/types/`, when genuinely needed | Definitions shared across application areas without importing another feature |

For example, `ParticipantReview.tsx` displays prepared participants and calls `onNameChange`. `use-participant-review.ts` coordinates the edit, the reducer applies it, and `validate-participants.ts` supplies validation. Domain definitions live in `types/participant.types.ts`; presentation props live in `types/participant-review.types.ts`.

Use `import type` for type-only imports. Import third-party types directly and retain TypeScript inference rather than adding redundant wrappers or aliases. Type declarations must not import runtime components/hooks, and domain type modules must remain independent of React/UI-specific prop definitions.

## 4. Naming conventions

| Item                         | Convention                                          | Example                            |
| ---------------------------- | --------------------------------------------------- | ---------------------------------- |
| Folders                      | `kebab-case`                                        | `features/certificates/`           |
| React components and screens | `PascalCase.tsx`                                    | `ParticipantReview.tsx`            |
| React hooks                  | `use-kebab-case.ts`                                 | `use-certificate-session.ts`       |
| Processing modules           | Descriptive `kebab-case.ts`                         | `generate-certificates.ts`         |
| Type-definition modules      | Descriptive `*.types.ts` inside the owning `types/` | `types/certificate.types.ts`       |
| Logic tests                  | Match the source name plus `.test.ts`               | `parse-participants.test.ts`       |
| Component tests              | Match the source name plus `.test.tsx`              | `ParticipantReview.test.tsx`       |
| Documentation                | Descriptive `kebab-case.md`                         | `project-structure.md`             |
| Established document names   | Preserve the existing name                          | `PRD.md`, `README.md`              |
| Tool-owned configuration     | Follow the selected tool's conventions              | Exact names selected with the tool |

### Naming rules

- Prefer responsibility-based names over vague labels such as `utils.ts`, `helpers.ts`, or `service.ts`.
- A React component's exported name should match its filename; a hook's callable name uses normal React camel casing, such as `useCertificateSession` in `use-certificate-session.ts`.
- Keep one primary responsibility per module. Split files when responsibilities become independently meaningful, rather than creating wrappers for every function.
- Put named type/interface definitions in the owning `types/` folder, including implementation-specific types. Do not declare component props or domain types inline in components, hooks, reducers, or processing modules.
- Use direct imports from the owning file, with `@/` resolving to `src/` (for example, `@/app/App`). Keep Vite and TypeScript mappings aligned. The alias does not bypass ownership boundaries. Blanket `index.ts` barrel exports are not part of the initial structure.
- Required third-party asset/license filenames may retain their supplied names.

## 5. Import and ownership boundaries

### 5.1 Allowed dependency direction

```mermaid
flowchart TD
    A[Application composition] --> B[Authentication feature]
    A --> C[Certificate feature]
    B --> D[Shared UI]
    C --> D
    B --> E[Supabase integration]
    C --> I[Certificate hooks]
    I --> F[Certificate state]
    I --> G[Certificate processing]
    F --> H[Certificate types and rules]
    G --> H
```

Arrows mean **may depend on**. The diagram shows intended ownership, not an exhaustive list of individual imports.

| Importing area           | May depend on                                                          | Must not depend on                                                                |
| ------------------------ | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `app/`                   | Both features, shared UI, application integrations                     | Feature internals should not depend back on `app/`                                |
| `features/auth/`         | Its own modules, shared UI, required application integrations          | Certificate feature or application composition                                    |
| `features/certificates/` | Its own modules, shared UI, required application integrations          | Authentication feature or application composition                                 |
| `components/ui/`         | Other domain-independent UI/helpers where needed                       | Feature modules                                                                   |
| Presentation components  | Prepared data, callbacks, rendering helpers, and owner prop types      | Direct domain-state mutation, processing pipelines, authentication operations     |
| Feature hooks            | Their feature's state, processing, and types                           | Other features or app composition                                                 |
| Certificate processing   | Domain types/rules, browser APIs, selected processing libraries        | React components, authentication state, application composition                   |
| Type definitions         | Other appropriate type definitions and direct third-party type imports | Runtime components/hooks; domain types must not depend on UI-specific definitions |
| Application integrations | Configuration and their integration dependency                         | Feature UI or certificate-domain logic                                            |

Both features may use application integrations where genuinely required. The certificate pipeline has no Supabase dependency for participant data or generation.

### 5.2 Cross-feature coordination

Authentication and certificates do not import each other directly. The application layer connects their public operations through composition and callbacks as appropriate.

For example, the explicit sign-out flow must clear the certificate session, while an expired session must retain it. This distinction belongs in application coordination, not in a Supabase client module or PDF generator.

## 6. Certificate state and authentication lifecycle

### 6.1 Initial state approach

Use **React context and a reducer** for the initial certificate session. A separate state-management dependency is not part of the approved starting plan.

| Module                                 | Responsibility                                                    |
| -------------------------------------- | ----------------------------------------------------------------- |
| `state/CertificateSessionProvider.tsx` | Own the in-memory certificate session and expose state/operations |
| `hooks/use-certificate-session.ts`     | Expose session access for workflow hooks and composition          |
| `state/certificate-reducer.ts`         | Apply state transitions and support layout/style undo behavior    |
| `types/certificate-session.types.ts`   | Own session, context, and reducer-action type definitions         |

The session owns the current template, page setup, participants and inclusion, shared layout/style, workflow progress, and relevant generation status. Hooks may own temporary interaction state when it does not need to survive workflow navigation; presentation components consume the prepared values and callbacks.

Do not copy the same participant list or layout into independent state stores for each screen.

### 6.2 Provider lifetime

> **Critical rule:** Hiding the certificate workspace during authentication expiry must not unmount or reset its session provider.

| Event                                     | Application behavior                                   | Certificate state          |
| ----------------------------------------- | ------------------------------------------------------ | -------------------------- |
| Move between workflow steps               | Change visible step                                    | Retained                   |
| Authentication expires                    | Show/require reauthentication; block generation        | Retained in the open tab   |
| Sign-in completes during reauthentication | Restore access to the working flow                     | Retained                   |
| Explicit sign-out                         | Clear certificate session and end authenticated access | Cleared                    |
| Generation fails or is canceled           | Show outcome; allow editing/retry                      | Retained                   |
| Refresh, tab closure, or crash            | No automatic recovery promised                         | Not persisted for recovery |

Provider nesting and component lifetimes must satisfy this behavior. The workspace may be hidden or replaced by sign-in UI while the provider remains mounted at the application level.

## 7. Shared layout and generation responsibilities

### 7.1 One calculated layout for preview and export

```mermaid
flowchart LR
    A[Reviewed name] --> D[Shared name-layout calculation]
    B[Page and name-area settings] --> D
    C[Font metadata and measurements] --> D
    D --> E[Certificate preview]
    D --> F[Single PDF generation]
    F --> G[Batch coordination and ZIP]
```

`calculate-name-layout.ts` owns calculations for fitting, permitted shrinking, alignment, and name placement. Font selection and metrics come from the shared certificate font configuration/processing, rather than independent preview and export choices.

The preview and PDF renderer consume the same layout result. The exact measurement/rendering implementation remains a builder decision and must be tested for font and output fidelity.

Changing participant text, fonts, page setup, template, or layout must refresh the relevant preview/validation result before generation is ready.

### 7.2 Single and bulk generation

| Module                    | Owns                                                                                         | Does not own                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `generate-certificate.ts` | One PDF using the template, page settings, and calculated name layout                        | Authentication, participant eligibility, or batch-level delivery                     |
| `generate-batch.ts`       | Repeated single-certificate generation, progress, cancellation, and ZIP packaging            | A second independent name-layout implementation                                      |
| Hooks/state orchestration | Starting work after validation and preserving editable inputs; UI displays supplied outcomes | Duplicated PDF/ZIP algorithms or domain orchestration inside presentation components |

Batch coordination must preserve the PRD's complete-batch rule: return a successful ZIP only when every included certificate and packaging step succeeds. Failures and cancellation must not clear the editable session.

The location of an eventual browser worker, if performance validation justifies one, is not decided by this document. Adding a worker would not change processing ownership or authorize server uploads.

## 8. Testing and fixtures

### 8.1 Placement

| Test kind                             | Location                 | Example                                       |
| ------------------------------------- | ------------------------ | --------------------------------------------- |
| Focused logic test                    | Beside the tested module | `lib/parse-participants.test.ts`              |
| State-transition test                 | Beside the reducer       | `state/certificate-reducer.test.ts`           |
| Component behavior test, where useful | Beside the component     | `components/ParticipantReview.test.tsx`       |
| Complete browser workflow             | `tests/e2e/`             | Exact filenames follow the selected framework |
| Shared synthetic inputs               | `tests/fixtures/`        | Sample CSVs and certificate backgrounds       |

Tests shown in the tree illustrate important placement and risk areas; they are not an exhaustive test inventory. Add meaningful checks where behavior warrants them rather than one test for every trivial file.

Follow the risk-based testing policy in [AGENTS.md](../AGENTS.md), including when using Superpowers with ponytail for implementation. An automated test is necessary for meaningful correctness, security, data-retention, or workflow-completion risks, or to reproduce a functional regression not adequately caught by type checking/building. Inspect existing coverage and add or extend tests only for distinct unprotected cases. Moving types or separating a component from its hook does not itself require type-declaration tests, prop-wiring tests, duplicate tests at every layer, or snapshot tests for every component. Test meaningful behavior at the narrowest effective level; preserve important correctness and failure-path coverage. No test framework is installed yet, and installing one requires dependency planning and agreement.

### 8.2 Priority verification areas

- CSV quoting, Unicode, empty names, column mapping, participant limits, and duplicate handling.
- Name fitting, shrinking floors, unsupported characters, and preview/PDF consistency.
- Participant inclusion, layout undo, and required validation after changes.
- Preservation of work during reauthentication, cancellation, and recoverable failures; cleanup on explicit sign-out.
- Safe distinct filenames, exact output counts, and complete-batch delivery.
- The PRD's 100- and 500-participant launch scenarios on a recorded reference environment.

Fixture data must be synthetic. Real participant lists and generated certificates do not belong in the repository.

## 9. Assets and configuration

| Location                         | Intended contents                                                          | Constraint                                                     |
| -------------------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `public/fonts/<font-family>/`    | Curated static fonts and their license files                               | Check application/PDF usage rights; preserve required notices  |
| `features/certificates/fonts.ts` | Metadata/references used by the font controls and rendering pipeline       | Keep preview/export font configuration consistent              |
| `.env.example`                   | Documented configuration names and placeholder values                      | No real credentials or privileged secrets                      |
| `.gitignore`                     | Appropriate local environment, dependency, and generated-output exclusions | Final entries depend on selected tooling                       |
| `README.md`                      | Project overview and eventual setup/run instructions                       | Commands must reflect the actual implementation when available |

Uploaded templates, participant lists, and generated certificates are runtime working data, not public assets or repository files. Their handling must follow the browser-only, session-only boundary in the PRD.

Browser application configuration must not contain privileged Supabase administrative credentials. Exact public configuration names and tooling conventions remain implementation decisions.

## 10. Contributor placement guide

Use this guide before adding a new module:

| Question                                                                              | Placement                                                                        |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Does it compose the application, control navigation, or coordinate feature lifetimes? | `src/app/`                                                                       |
| Does it implement sign-in, recovery, or authentication state?                         | `src/features/auth/`                                                             |
| Is it certificate workflow UI?                                                        | Certificate `components/` or `CertificateWorkspace.tsx` for workflow composition |
| Does it coordinate events, processing, or feature-state access?                       | The owning feature's `hooks/`                                                    |
| Does it hold certificate-session state or transitions?                                | Certificate `state/`                                                             |
| Does it parse, validate, calculate, generate, or package certificate data?            | Certificate `lib/`                                                               |
| Is it a truly domain-independent shared UI control?                                   | `src/components/ui/`                                                             |
| Is it a shared external integration?                                                  | `src/lib/`, with a specific filename                                             |
| Is it a named type/interface for a certificate domain or implementation?              | A descriptive file under certificate `types/`                                    |
| Is it a component-prop type?                                                          | The owning feature's `types/`, or shared UI `types/`                             |
| Is it an app-only type?                                                               | `src/app/types/`, when needed                                                    |
| Is it genuinely shared across application areas?                                      | `src/types/`, when needed; do not gather unrelated feature types globally        |
| Is it a focused test?                                                                 | Beside the module                                                                |
| Does it exercise a complete browser workflow?                                         | `tests/e2e/`                                                                     |

Do not introduce global technical-category folders merely to gather unrelated feature code. Feature ownership comes first; a global `src/types/` is justified only by genuinely cross-application definitions.

## 11. Deferred decisions and approval record

### 11.1 Deliberately undecided

| Decision                                        | Constraint                                                                                                         |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Build tool and configuration filenames          | Resolved during setup: Vite, npm, and the root configuration files listed above                                    |
| Routing library and route configuration         | Must preserve recovery flows and certificate-state lifetimes                                                       |
| UI library and component-generation conventions | Must fit the agreed ownership and naming structure; revisit conflicts explicitly                                   |
| CSV, PDF, ZIP, and font-measurement libraries   | Must satisfy PRD correctness, Unicode, licensing, cancellation, and browser-processing requirements                |
| Test frameworks and configuration               | Keep focused tests colocated and browser workflows under `tests/e2e/`                                              |
| Import aliases                                  | Resolved: `@/` maps to `src/` in Vite and TypeScript; import owning files directly and preserve feature boundaries |
| Worker use and module placement                 | Decide from performance validation; keep processing in the browser                                                 |
| Exact font assets and validated limits          | Resolve the builder decisions listed in the PRD                                                                    |

### 11.2 Approval record

The product owner approved:

- **Q27:** Feature-based organization with initial `auth` and `certificates` features.
- **Q28:** The naming conventions recorded in this document.
- **Q29:** Application-controlled provider lifetime, preserved certificate state during reauthentication, explicit sign-out cleanup, and React context/reducer as the initial state approach.
- **Q30:** Shared layout calculations for preview and PDF generation, with separate single-certificate and batch responsibilities.
- **Q31:** Simple import boundaries, application-level cross-feature coordination, and direct imports without blanket barrel exports.

The proposed folder tree and ownership plan were approved for documentation on November 30, 2026. This document complements [PRD.md](PRD.md); it does not expand product scope or authorize implementation, scaffolding, dependency installation, or deployment.

Subsequently, the product owner approved Q32–Q34: Vite/npm setup, the baseline dependencies, deferring other dependencies, and initializing empty directories with `.gitkeep`. The owner also selected `lucide-react` for icons and authorized its installation. This later authorization covers the baseline shell and configuration; Supabase configuration and feature implementation remain deferred.

On December 1, 2026, the product owner approved Q35–Q39 and authorized the root `AGENTS.md` and this documentation update: risk-based testing, proportional workflows and delegation, `grilling` for planning, `ui-ux-pro-max` for UI work, feature-owned `types/` folders for all named definitions, and presentation-only UI with hooks/state/processing owning behavior. This supersedes earlier guidance to colocate implementation-local types or put the session hook in `state/`. No application source files or directories are moved by this documentation update.

The owner additionally specified Superpowers combined with ponytail for implementations, governed by an explicit necessary-test definition rather than blanket test creation. Planning remains led by `grilling`, and UI work uses `ui-ux-pro-max`.
