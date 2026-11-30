# Agent Guide — Hugo Certificate Generator

## Project context

Internal certificate generator for AWS Student Builder Groups–Hugo.
Stack: React, TypeScript, Vite, Tailwind CSS, and lucide-react.
Supabase Authentication is planned but not configured. Only the starter shell
and folder skeleton are implemented; authentication and certificate features remain deferred.

Read the relevant sources before changing behavior:

- [PRD](docs/PRD.md): product scope and acceptance criteria.
- [Project structure](docs/project-structure.md): architecture and naming.
- [README](README.md): setup and commands.
- `package.json`: installed dependencies and available scripts.

Do not duplicate these documents or silently expand the approved MVP.

## Working approach

- Make the smallest complete change that solves the requested problem.
- Read connected code and callers before editing; preserve unrelated work.
- Reuse existing code, browser APIs, and installed dependencies where suitable.
- Avoid speculative abstractions, placeholder implementations, and unrelated cleanup.
- Continue authorized work without repeatedly asking for permission.
- Ask when a decision changes scope or requires information you cannot discover.
- New dependencies require planning and explicit agreement before installation.
- Supabase configuration remains deferred until requested.

## Skills and workflow

Read the selected skill's instructions before applying it.
For implementations, use Superpowers together with ponytail: start with
`using-superpowers` to select the applicable process skills, and apply ponytail's
smallest-complete-change discipline throughout. Use only the workflow depth needed.

| Task                                                | Skill                                                                      |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| Planning and refining decisions                     | `grilling` ("grill me")                                                    |
| UI design, implementation, and interface review     | `ui-ux-pro-max`                                                            |
| Implementation, refactoring, and code review        | Superpowers (`using-superpowers` and relevant process skills) + `ponytail` |
| Bugs, failed checks, or unexpected behavior         | `systematic-debugging`                                                     |
| Substantial implementation plans                    | `writing-plans`, when useful                                               |
| Nontrivial behavior requiring regression protection | `test-driven-development`, governed by the testing policy below            |
| Completion claims                                   | `verification-before-completion`                                           |
| Browser verification in Orca                        | `orca-cli`                                                                 |

Match workflow depth to the task. Do not automatically chain every skill,
produce planning documents for trivial edits, or reopen settled decisions.
These proportional workflow and testing rules explicitly override stricter
defaults in local skills, including blanket skill invocation and testing mandates.
Higher-priority platform instructions still apply. If a required skill is unavailable,
report it rather than inventing an invocation or installing it without agreement.

Work directly by default. Delegate when requested or when a separable investigation
or independent review provides a clear benefit. Avoid automatic implementer/reviewer
chains for small changes.

## Architecture reference

Follow [Project Structure and Naming Conventions](docs/project-structure.md)
for folder placement, naming, type ownership, UI/logic separation, import boundaries,
state lifecycles, and shared rendering responsibilities. Read the relevant sections
before adding or moving code. Keep architecture rules in that document rather than
duplicating them here; update it when an architectural change is agreed.

Use `@/` for imports rooted in `src/`, for example `@/app/App`. Keep the Vite
and TypeScript alias mappings aligned; aliases do not bypass feature boundaries.

## Testing: protect behavior without bloat

Before adding a test, identify the regression it would catch. Choose the narrowest
test level that reliably protects that behavior. For nontrivial logic or bug fixes,
prefer a focused failing test first; extend existing relevant tests instead of duplicating them.

An automated test is necessary when it protects changed behavior with a meaningful
correctness, security, data-retention, or workflow-completion risk, or reproduces a
functional regression not adequately caught by type checking/building. Examples are
input transformations, domain decisions, state transitions, async races, and failure paths.
Inspect existing coverage first: add or extend a test only for a distinct unprotected
case. Existing relevant tests may already provide the necessary protection.

For each added test, name the concrete input/action, expected observable result,
and regression it catches. A new file, component, hook, type, or skill invocation
alone is not a reason to add a test. For static copy, styling, type-only changes,
and straightforward configuration, use the lighter checks below unless a specific
behavioral risk justifies automation. Superpowers/TDD does not override this policy.

Require meaningful regression protection for CSV parsing/mapping, participant inclusion
and limits, name fitting, Unicode/font handling, safe distinct filenames, complete output,
cancellation/failures, session preservation, explicit sign-out cleanup, and access controls.

| Change                                            | Proportionate verification                              |
| ------------------------------------------------- | ------------------------------------------------------- |
| Styling, static copy, simple layout               | Browser inspection; build/typecheck when affected       |
| Configuration                                     | Run the affected command                                |
| Documentation                                     | Check accuracy, references, and formatting              |
| Core behavior                                     | Focused automated tests and relevant integration checks |
| Critical workflows crossing meaningful boundaries | Selective end-to-end checks                             |

Avoid tests that mirror implementation details, merely assert mocks, or test library
internals. Avoid snapshots for every component, type-declaration/prop-wiring tests,
duplicate coverage across test levels without distinct value, arbitrary coverage/test-count
quotas, and production abstractions introduced only to enable mocking.

Do not weaken assertions, skip important edge cases, or remove useful tests merely to
reduce test count. Understand the protected behavior before changing coverage.
No testing framework is installed yet; plan its dependency before adding it.

## Product invariants

- Process templates, participant lists, and certificates in the browser; do not upload
  their contents to a backend or include them in application logs/analytics.
- Use synthetic participant data in fixtures and repository examples.
- Require explicit confirmation of the participant-name column.
- Never silently remove duplicates, omit participants, truncate names, substitute
  unsupported characters, or distort artwork.
- Deliver a bulk ZIP only after every included certificate succeeds.
- Preserve editable work on failure, cancellation, and authentication expiry.
- Clear certificate-session state on explicit sign-out.
- Do not add persistent project storage or assume recovery after refresh.
- Treat 500-participant capacity as a launch target requiring validation.

## Formatting

Use the project's Prettier configuration: two-space indentation, no hard tabs,
and semicolons enabled. Format changed files with the installed Prettier.
Use `npm run format` to format the project and `npm run format:check` to verify it.
Do not hand-format generated files or installed skills.

## Verification and reporting

Commands: `npm run dev`, `npm run typecheck`, `npm run build`, `npm run preview`.
`npm run build` includes type checking; do not routinely run both for unchanged work.
No lint or test command exists yet.

Run appropriate checks and inspect actual results. Run affected tests and required
checks once available. Repeat or broaden checks when changes, failures, or unresolved
risks justify it. Never claim checks passed when they were not run.
Report what changed, verification performed, checks omitted, and material limitations concisely.
