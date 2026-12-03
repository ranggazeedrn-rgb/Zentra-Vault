# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Developers and small engineering teams who manage API keys and secrets across multiple projects and environments.

## Product Purpose

Zentra Vault is a secrets manager that stores, organizes, and retrieves API keys per project and environment in one encrypted, structured vault. Success means a developer can find, reveal, and copy the right secret quickly without leaking plaintext to the client or committing it to version control.

## Positioning

Envelope encryption (AES-256-GCM, per-secret data keys wrapped by a master key) with a zero-plaintext-to-client architecture: the browser receives metadata only, plaintext exists only through an explicit reveal or export, and every sensitive action is written to an audit trail.

## Operating Context

Used in the browser at the start of or during development work to provision and check project credentials; projects are split by environment (development, staging, production); destructive and revealing actions are journaled.

## Capabilities and Constraints

- Projects are scoped per user; a secret key is unique per project + environment and must match `/^[A-Z0-9_]+$/`.
- Environments: development, staging, production.
- Email/password authentication with optional TOTP two-factor.
- Server Actions enforce an authenticated session and ownership before any read or mutation.
- Secrets never reach the client except through explicit reveal or `.env` export.
- Audit log covers create, reveal, update, delete, and export actions.
- Stack: Next.js 15 App Router, React 19, Tailwind CSS v4, Drizzle ORM + PostgreSQL, Better-Auth.

## Implementation Status

The application in `src/` currently implements projects, secrets (create, reveal, update, delete), `.env` export, audit logging, email/password auth, and TOTP two-factor. The static preview catalogue at the repository root is design exploration only: it demonstrates planned flows and is not connected to the database, auth, or encryption modules. Never describe a preview screen as shipped functionality.

## Brand Commitments

Name: Zentra Vault. Voice: precise, calm, security-first, no hype. Existing logo assets live in `/public/logo` (symbol, reversed symbol, horizontal and stacked lockups).

## Evidence on Hand

- Working application UI: vault workspace, login, and dashboard under `src/app` and `src/components`.
- Static preview catalogue: 32 feature pages plus `previews-index.html` at the repository root, sharing `preview.css` and `preview.js`.
- Logo SVGs: `/public/logo/symbol.svg`, `symbol-reversed.svg`, `horizontal-lockup.svg`, `stacked-lockup.svg`.
- No real customer testimonials, benchmarks, or pricing exist; future work must not fabricate them.

## Preview Catalogue

Run `python3 -m http.server 8080` from the repository root and open `http://localhost:8080/previews-index.html`.

- **Account and sign-in (16 pages):** landing, login, forgot password, email verification, lockout, account overview, email change, password change, devices and sessions, login history, recovery codes, two-factor reset, passkeys, security alerts, notification preferences, delete account.
- **Workspace (16 pages):** dashboard, secret detail, per-secret access log, secret references, import `.env`, compare environments, clone environment, share link, approvals, CLI/API tokens, team and security, webhooks, encrypted backup, command palette, notifications, onboarding.

Each page is self-contained HTML using the same tokens, background layers, and motion rules. Interactions are local demos with no network calls. The previews are not a specification of shipped behaviour; they are a design record to be ported deliberately.

## Design System

- Type: Schibsted Grotesk for UI, IBM Plex Mono for keys and values.
- Palette: obsidian `#05070B`, panel `#0A0D14`, cobalt `#4374E0`, periwinkle `#8CB5F8`, muted text `#94A3B8`.
- Surfaces: floating pill navigation, inset panels with 1px `white/10` borders, no nested bordered cards.
- Background: vault-arc rings, dotted dial, breathing cobalt/cyan aurora, canvas dust with constellation lines, slow radar sweep, vignette, grain.
- Motion: animation disabled under `prefers-reduced-motion`; pointer effects only on `(hover: hover) and (pointer: fine)`.
- Quality gate: the Impeccable detector must report zero findings for changed files before a preview is considered done.

## Product Principles

1. Plaintext stays server-side; the UI shows metadata until an explicit reveal.
2. Sensitive actions are visible and auditable; destructive ones require confirmation.
3. Fast retrieval: reach a key by project and environment in one or two steps.
4. Calm, uncluttered surfaces over decoration.

## Accessibility & Inclusion

No product-specific accessibility standard was established; target WCAG AA for contrast and keyboard access.
