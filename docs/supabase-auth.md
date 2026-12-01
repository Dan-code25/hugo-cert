# Supabase Authentication and Database Plan

## AWS Student Builder Groups–Hugo Certificate Generator

| Document field        | Value                                                                        |
| --------------------- | ---------------------------------------------------------------------------- |
| Status                | Approved planning decisions                                                  |
| Version               | 1.0                                                                          |
| Last updated          | December 1, 2026                                                             |
| Product requirements  | [PRD.md](PRD.md)                                                             |
| Architecture guide    | [project-structure.md](project-structure.md)                                 |
| Database scope        | Supabase-managed `auth` schema only (zero custom `public` tables in the MVP) |
| Implementation status | Planning complete; Supabase project configuration and auth code deferred     |

> **Summary:** For the approved MVP, Supabase is used **exclusively for authentication**. No custom `public` tables, database migrations, or Supabase Storage buckets are created. Templates, participant lists, and generated certificates remain strictly in the organizer's browser.

---

## 1. Data Boundary and Schema Decision

Per [PRD.md](PRD.md) (Sections 5.1, 7.1, and 10):

- **No custom `public` tables:** The MVP has uniform organizer permissions, no saved projects, no issuance history, and no in-app user administration. Supabase's built-in `auth` schema covers every authentication requirement without custom tables.
- **No Supabase Storage buckets:** Certificate templates, CSV files, and generated PDFs/ZIPs are never uploaded to Supabase.
- **No participant PII in Supabase:** Only approved organizer account credentials and session records live in Supabase Auth.
- **Future scope note:** Adding saved templates, project history, or certificate verification records would require an explicit PRD scope update before introducing `public` schema tables and Row Level Security (RLS) policies.

---

## 2. Database & Architecture Overview

### 2.1 Where Data Lives (MVP Boundary)

```mermaid
flowchart LR
    subgraph Browser["Organizer's Browser (Local Only)"]
        W["Working Session: Template, CSV, Layout, PDFs/ZIP"]
    end

    subgraph Supabase["Supabase Project (Auth Only)"]
        A["auth schema (Managed by Supabase): Organizer accounts and sessions"]
        P["public schema: Empty (0 tables)"]
        S["Storage: Unused (0 buckets)"]
    end

    M["Maintainer (Supabase Dashboard)"] -->|"Invite or Ban"| A
    Browser <-->|"Sign in, Reset password, getUser check, Sign out"| A
```

### 2.2 Simplified ERD (Managed `auth` Schema)

Supabase Auth creates and manages this schema automatically—**do not create custom tables or handle passwords directly**. Password hashing, email/password credentials, and refresh-token rotation are all handled internally by Supabase Auth and omitted below for clarity.

```mermaid
erDiagram
    "auth.users" {
        uuid id PK "Organizer unique ID"
        string email UK "Approved organizer email"
        timestamptz invited_at "Set when maintainer sends invite"
        timestamptz email_confirmed_at "Set when organizer accepts invite"
        timestamptz banned_until "Set to revoke access"
        timestamptz last_sign_in_at "Last sign-in timestamp"
    }

    "auth.sessions" {
        uuid id PK "Active login session"
        uuid user_id FK "References auth.users.id"
        timestamptz created_at "Session start time"
        timestamptz not_after "Session expiration"
    }

    "auth.users" ||--o{ "auth.sessions" : "has active"
```

### 2.3 Requirement Mapping

| PRD Requirement                                                    | Handled By                                | How It Works                                                                                                        |
| ------------------------------------------------------------------ | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `AUTH-01` Approved organizer email/password sign-in                | `auth.users` (Supabase Email Auth)        | Individual organizer accounts authenticate via Supabase Auth; credentials and hashing are managed by Supabase.      |
| `AUTH-02` Password recovery                                        | Supabase Auth recovery email              | Organizer requests reset via `ForgotPasswordForm.tsx` and sets a new password in `ResetPasswordForm.tsx`.           |
| `AUTH-03` No public registration; external provisioning/revocation | Auth settings + `auth.users.banned_until` | Public signups are disabled; maintainers invite and ban accounts in the Supabase Dashboard.                         |
| `AUTH-04` Uniform organizer permissions                            | No role/permission tables                 | Any non-banned authenticated user has full MVP organizer access.                                                    |
| `AUTH-05` Reauthentication on expiry without losing tab work       | `auth.sessions` + `getUser()` gate        | Live auth check before generation blocks expired/revoked sessions while `CertificateSessionProvider` stays mounted. |
| `AUTH-06` Clear working session on explicit sign-out               | `supabase.auth.signOut()` + app state     | Explicit sign-out revokes the session and resets `CertificateSessionProvider` state.                                |

---

## 3. Supabase Project Configuration

### 3.1 Authentication Settings

| Setting                    | Required Value                                          | Reason                                                                                            |
| -------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Email provider             | Enabled                                                 | Supports email/password sign-in (`AUTH-01`).                                                      |
| Allow new users to sign up | **Disabled**                                            | Prevents public registration (`AUTH-03`, `AC-01`).                                                |
| Confirm email              | Enabled                                                 | Ensures invited accounts verify ownership of their email.                                         |
| Site URL                   | Production app URL                                      | Base redirect target for invite and recovery links.                                               |
| Additional Redirect URLs   | Local dev URL(s) + production reset/invite callback URL | Allows both invite password setup and password recovery to land on the app's password-setup flow. |
| SMTP (local development)   | Supabase built-in email                                 | Acceptable only for low-volume initial local testing (subject to Supabase rate limits).           |
| SMTP (production)          | **Custom SMTP** (e.g., org email, Resend, or AWS SES)   | Reliable delivery for organizer invitations and password recovery (`AUTH-02`, `AC-13`).           |

### 3.2 Database, Storage, and Key Hardening

- **Empty `public` schema:** Maintain zero application tables in `public` for the MVP.
- **Zero Storage buckets:** Do not create Supabase Storage buckets for this project.
- **Minimal API surface:** Disable or restrict unused PostgREST Data API exposure in project settings where supported, since the app only uses the Auth API.
- **Browser environment variables:** Expose only the public project URL and public client key (e.g., `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` / publishable key) in `.env.example` and client builds. Never place the `service_role` key in client code or repository files.

---

## 4. Application Auth Integration Rules

These rules align with [project-structure.md](project-structure.md) (Sections 3.2, 5.2, and 6.2):

1. **Invite and recovery flow share password setup:**
   - Accepting a Supabase "Invite user" email link and clicking a "Forgot password" link both direct the organizer into the app's password-setting flow (`ResetPasswordForm.tsx`) so the organizer sets their own password without the maintainer ever seeing it.
2. **Pre-generation live verification (`AUTH-05`, `AC-01`):**
   - Immediately before starting single or bulk certificate generation, verify live authentication status with `supabase.auth.getUser()` (not just local cached session state).
   - Because `getUser()` validates the token against Supabase Auth, both **expired sessions** and **newly banned accounts** are blocked immediately before generation runs.
   - If verification fails, prompt for renewed sign-in while keeping `CertificateSessionProvider` mounted so all open-tab work (template, participants, layout) is preserved.
3. **Explicit sign-out cleanup (`AUTH-06`, `AC-11`):**
   - Explicit sign-out calls `supabase.auth.signOut()` and triggers application-level cleanup of `CertificateSessionProvider`.

---

## 5. Maintainer Operations (External Provisioning and Revocation)

All account administration happens in the **Supabase Dashboard** (outside the web application).

### 5.1 Provisioning a New Approved Organizer

1. Open the Supabase Dashboard → **Authentication** → **Users**.
2. Click **Add user** → **Invite user**.
3. Enter the approved organizer's email address and send the invitation.
4. The organizer clicks the email link, lands on the application's password-setup screen, and sets their own password.
5. Maintainers must never create shared accounts or handle organizer passwords.

### 5.2 Revoking an Organizer's Access

1. Open the Supabase Dashboard → **Authentication** → **Users**.
2. Locate the organizer's account and **ban the user indefinitely** (rather than deleting the row, preserving the `auth.users` audit record).
3. If the organizer has an active open tab, their next refresh or pre-generation `supabase.auth.getUser()` check fails immediately, blocking further certificate generation.

### 5.3 Verifying Authentication Operations Before Launch (`AC-01`, `AC-13`)

Before release, validate and record:

- Public signup attempts are rejected by Supabase Auth.
- An invited organizer can set a password via email link and sign in.
- Password recovery email arrives via the configured custom SMTP and completes cleanly.
- A banned organizer cannot sign in and is blocked on their next pre-generation `getUser()` check.
- An expired session preserves open-tab work until reauthentication succeeds; explicit sign-out clears it.
