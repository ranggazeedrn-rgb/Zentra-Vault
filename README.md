<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="banner.svg">
    <img alt="Zentra Vault — API Key & Secrets Manager" src="banner.svg" width="100%" max-width="1500">
  </picture>
</p>

<h1 align="center">Zentra Vault</h1>

<p align="center">
  <strong>Atmospheric Cobalt API Key &amp; Secrets Manager</strong><br>
  <em>Envelope encryption (AES-256-GCM) · Per-project, per-environment · Zero plaintext to client · Full audit trail</em>
</p>

<p align="center">
  <a href="#-quick-start"><img alt="Quick Start" src="https://img.shields.io/badge/Quick%20Start-Get%20Started-4374E0?style=for-the-badge&logo=rocket"></a>
  <a href="#-features"><img alt="Features" src="https://img.shields.io/badge/Features-Explore-8CB5F8?style=for-the-badge&logo=sparkles"></a>
  <a href="#-preview-ui"><img alt="Preview UI" src="https://img.shields.io/badge/Preview%20UI-32%20Pages-2F6BF0?style=for-the-badge&logo=layout"></a>
  <a href="https://github.com"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-View%20Source-181717?style=for-the-badge&logo=github"></a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=next.js">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind%20CSS-v4-06B6D4?style=flat-square&logo=tailwindcss">
  <img alt="Drizzle ORM" src="https://img.shields.io/badge/Drizzle%20ORM-0.45-C5F74F?style=flat-square&logo=drizzle">
  <img alt="Better-Auth" src="https://img.shields.io/badge/Better--Auth-1.2-7C3AED?style=flat-square">
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql">
</p>

---

## 🎯 Overview

<p align="center">
  <img alt="Design System" src="https://img.shields.io/badge/Obsidian-%2305070B?style=flat-square">
  <img alt="Cobalt" src="https://img.shields.io/badge/Cobalt-%234374E0?style=flat-square">
  <img alt="Periwinkle" src="https://img.shields.io/badge/Periwinkle-%238CB5F8?style=flat-square">
</p>

| | |
|---|---|
| **Purpose** | Centralized, encrypted vault for API keys & secrets across projects & environments |
| **Architecture** | Envelope encryption (AES-256-GCM) — unique DEK per secret, wrapped by master key |
| **Auth** | Email/password + TOTP 2FA (Better-Auth) with session cookies |
| **Audit** | Every create/reveal/update/delete/export logged with user, timestamp, context |
| **Stack** | Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Drizzle ORM · PostgreSQL |

> **🎨 Design System:** Obsidian `#05070B` base · Cobalt `#4374E0` primary · Periwinkle `#8CB5F8` accents · Plus Jakarta Sans + JetBrains Mono

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- **PostgreSQL** (local or managed)
- **`MASTER_ENCRYPTION_KEY`** — 32 bytes (64 hex chars or 44 base64 chars)

### Installation

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your DATABASE_URL, BETTER_AUTH_SECRET, MASTER_ENCRYPTION_KEY, etc.

# 3. Generate a secure master key (if not already set)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 4. Push schema to database
npm run db:push
# Or use file-based migrations:
# npm run db:generate && npm run db:migrate

# 5. Start development server
npm run dev
```

🔗 Open **http://localhost:3000** — register, enable 2FA, create your first project & secret.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server (port 3000) |
| `npm run build` | Production build |
| `npm run start` | Production server |
| `npm run db:push` | Push schema to DB (dev) |
| `npm run db:generate` | Generate Drizzle migration files |
| `npm run db:migrate` | Run migrations |
| `npm run typecheck` | TypeScript checking |
| `npm run lint` | ESLint |
| `npm run test:crypto` | Encryption unit tests |

---

## ✨ Features

### 🔐 Security First

| Feature | Detail |
|---|---|
| Envelope Encryption | AES-256-GCM per-secret DEK, wrapped by master key |
| Zero Plaintext to Client | Metadata only until explicit reveal/export |
| TOTP 2FA + Passkeys | Built-in authenticator support, WebAuthn ready |
| Full Audit Trail | Every sensitive action logged with context |

### 🏗️ Project & Environment Management

- Projects scoped per user with unique slugs
- Three environments: `development` · `staging` · `production`
- Secrets unique per `projectId + environment + keyName`
- Clone, compare, and promote environments in one click

### 🔄 Advanced Workflows

- **Import `.env`** with diff preview before apply
- **Versioning & Rollback** per secret
- **Expiring Share Links** — view-limited, revocable, audited
- **CLI/API Service Tokens** — scoped for CI/CD
- **Approval Gates** — four-eyes for production
- **Signed Webhooks** — event-driven CI integration
- **Encrypted Backup/Restore** — portable vault snapshots

### ⌨️ Developer Experience

- **Command Palette** — keyboard-first navigation (`⌘K`)
- **Real-time Search & Filter** across projects/secrets
- **Copy-to-Clipboard** with timed reveal countdown
- **Responsive Dark UI** — works on mobile & desktop

---

## 🖼️ Preview UI (Static Design Catalogue)

32 feature pages + index, zero build step, zero backend connection.

```bash
python3 -m http.server 8080
```

🔗 **http://localhost:8080/previews-index.html**

> ⚠️ **Note:** Previews are design explorations — interactions are local demos, not connected to database, auth, or encryption.

### Account & Sign-in (16 pages)

| Page | Description |
|---|---|
| [Landing](landing-preview.html) | Hero, vault panel, security row |
| [Sign In](login-preview.html) | Email, password, 2FA challenge |
| [Forgot Password](forgot-password-preview.html) | Single-use reset link |
| [Verify Email](email-verify-preview.html) | 6-digit code + resend timer |
| [Locked Out](lockout-preview.html) | Attempt limits + countdown |
| [Account](account-preview.html) | Profile, workspace, security summary |
| [Change Email](email-change-preview.html) | Two-way confirmation |
| [Change Password](password-change-preview.html) | Strength, reuse check, TOTP |
| [Devices & Sessions](sessions-preview.html) | Active sessions, trusted devices |
| [Login History](login-history-preview.html) | Success/fail, new device alerts |
| [Recovery Codes](recovery-codes-preview.html) | 10 single-use codes |
| [Reset 2FA](two-factor-reset-preview.html) | Recovery code, 24h delay, admin |
| [Passkeys](passkey-preview.html) | Touch ID, Face ID, security key |
| [Security Alerts](security-notifications-preview.html) | 6 mandatory alert types |
| [Notification Preferences](notification-preferences-preview.html) | Email / in-app matrix |
| [Delete Account](delete-account-preview.html) | Grace period + data export |

### Workspace (16 pages)

| Page | Description |
|---|---|
| [Dashboard](dashboard-preview.html) | Projects, secrets, audit, rotation, health |
| [Secret Detail](secret-detail-preview.html) | Versions, rollback, step-up reveal, rotation |
| [Access Log](secret-access-log-preview.html) | Who revealed this key |
| [Secret References](secret-references-preview.html) | Values composed from other keys |
| [Import .env](import-preview.html) | Diff before apply |
| [Compare Environments](compare-preview.html) | Staging vs production |
| [Clone Environment](env-clone-preview.html) | Structure without values |
| [Share Secret](share-link-preview.html) | Expiring, single-view, revocable |
| [Approvals](approval-preview.html) | Four-eyes for production |
| [CLI & API Tokens](tokens-preview.html) | Service tokens & scopes |
| [Team & Security](settings-preview.html) | RBAC, master key rotation, audit |
| [Webhooks](webhooks-preview.html) | Signed events for CI |
| [Encrypted Backup](backup-preview.html) | Export & restore |
| [Command Palette](command-palette-preview.html) | Keyboard-first navigation |
| [Notifications](notifications-preview.html) | Security, rotation, approval alerts |
| [Onboarding](onboarding-preview.html) | Checklist & docs |

### Design System (Preview)

- **Typography:** Plus Jakarta Sans (UI) + JetBrains Mono (keys/values)
- **Colors:** Obsidian `#05070B` · Panel `#0A0D14` · Cobalt `#4374E0` · Periwinkle `#8CB5F8`
- **Surfaces:** Translucent pill nav · Inset panels with `white/10` borders · No nested cards
- **Background:** Vault-arc rings · Dotted dial · Breathing auroras · Canvas dust + constellations · Slow radar sweep · Vignette + film grain
- **Motion:** Disabled under `prefers-reduced-motion` · Pointer effects only on `(hover: hover) and (pointer: fine)`

---

## 🎨 Branding & Logo

Visual identity built around **Atmospheric Cobalt** on **Obsidian** dark surfaces.

| Role | HEX | Usage |
|------|-----|-------|
| Cobalt Primary | `#4374E0` | Logo, primary buttons, links, gradients |
| Active Cobalt | `#2F6BF0` | Interactive states, gradient start |
| Periwinkle | `#8CB5F8` | Gradient end, bright accents, focus rings |
| Obsidian | `#05070B` | App background, card base |
| Panel | `#0A0D14` | Elevated surfaces, modals |
| Muted Text | `#8F98AA` | Secondary copy, descriptions |

### Logo Assets

```
public/
├── logo/
│   ├── symbol.svg              # Double-Rail Z symbol (cobalt)
│   ├── symbol-reversed.svg     # White version for dark backgrounds
│   ├── horizontal-lockup.svg   # Symbol + wordmark (light)
│   ├── horizontal-lockup-dark.svg  # Symbol + wordmark (dark)
│   ├── stacked-lockup.svg      # Stacked variant (light)
│   └── stacked-lockup-dark.svg     # Stacked variant (dark)
├── favicon.ico
├── favicon-16x16.png
├── favicon-32x32.png
├── favicon-48x48.png
├── apple-touch-icon.png        # 180×180
├── icon-192x192.png
├── icon-512x512.png
├── maskable-icon-512x512.png
└── site.webmanifest            # PWA manifest
```

**Concept:** *Double-Rail Z* — two interlocking 60° geometric rails forming a precision Z with a uniform seam, echoing the vault-ring/dial aesthetic of the UI.

---

## 📱 Legacy PWA Prototype (Archived)

Legacy prototype in `legacy/` — not under active development.

```bash
cd legacy && python3 -m http.server 8081
```

| Platform | Install Method |
|---|---|
| Android (Chrome) | Menu ⋮ → *Add to Home Screen* |
| Desktop (Chrome/Edge) | Install icon in address bar |

---

## 🔐 Security Model

```
┌─────────────────────────────────────────────────────────────┐
│                    ENVELOPE ENCRYPTION                       │
├─────────────────────────────────────────────────────────────┤
│  Secret Value                                                │
│       │                                                      │
│       ▼                                                      │
│  ┌─────────┐    Random DEK (256-bit)    ┌──────────────┐   │
│  │ Encrypt │ ─────────────────────────► │  DEK Encrypt │   │
│  └─────────┘                            └──────┬───────┘   │
│       │                                         │           │
│       ▼                                         ▼           │
│  Encrypted Value                          Wrapped DEK      │
│  (stored)                                 (stored)         │
│                                                          │
│  Master Key (32-byte, from env) ◄──────────────────────┘   │
│  (never leaves server, never to client)                    │
└─────────────────────────────────────────────────────────────┘
```

- **`MASTER_ENCRYPTION_KEY`** — 32 bytes, **never** exposed to client (no `NEXT_PUBLIC_` prefix)
- **Server Actions** — require active session (`requireSession()`) + ownership verification
- **Audit Trail** — mandatory for create, reveal, update, delete, export
- **`getSecrets()`** — returns metadata only; plaintext via `revealSecret()` or `exportEnv()` only

---

## 🧱 Architecture

```
src/
├── app/                          # Next.js App Router
│   ├── api/auth/[...all]/        # Better-Auth handler
│   ├── dashboard/[projectId]/    # Project-scoped routes
│   │   ├── secrets/              # Secret CRUD, detail, import, compare, clone, share
│   │   ├── approvals/            # Four-eyes workflow
│   │   ├── tokens/               # CLI/API service tokens
│   │   ├── webhooks/             # Signed event endpoints
│   │   ├── backup/               # Encrypted export/restore
│   │   └── settings/             # Team, RBAC, encryption, audit
│   ├── login/                    # Auth pages (login, register, 2FA)
│   ├── onboarding/               # Getting started checklist
│   └── globals.css               # Tailwind v4 + design tokens
├── actions/                      # Server Actions (RSC-safe)
│   ├── projects.ts               # CRUD projects
│   ├── secrets.ts                # CRUD secrets, reveal, export
│   ├── audit.ts                  # Audit log queries
│   └── ...
├── components/
│   ├── vault-workspace.tsx       # Main dashboard (client)
│   ├── secret-list.tsx           # Secret list with reveal/copy/edit/delete
│   ├── command-palette.tsx       # ⌘K navigation
│   ├── vault-backdrop.tsx        # Animated background
│   └── ui/                       # Primitives (button, input, badge)
├── db/
│   ├── index.ts                  # pg.Pool + Drizzle instance
│   └── schema.ts                 # Tables: users, projects, secrets, audit_logs, 2FA
├── lib/
│   ├── auth.ts                   # Better-Auth server config
│   ├── auth-client.ts            # Client helpers
│   ├── encryption.ts             # AES-256-GCM envelope encrypt/decrypt
│   ├── session.ts                # Server session helpers
│   └── utils.ts                  # cn(), formatters
└── middleware.ts                 # Auth protection (if used)
```

---

## 📊 Database Schema (Key Tables)

```sql
-- Projects (per user)
projects {
  id           uuid PK
  user_id      uuid FK → users
  name         text
  slug         text UNIQUE (per user)
  description  text
  created_at   timestamp
}

-- Secrets (per project + environment)
secrets {
  id                  uuid PK
  project_id          uuid FK → projects
  environment         enum: development | staging | production
  key_name            text UNIQUE (per project + env)  -- ^[A-Z0-9_]+$
  encrypted_value     bytea
  iv                  bytea       -- 12-byte
  auth_tag            bytea       -- 16-byte
  wrapped_dek         bytea
  dek_iv              bytea
  dek_auth_tag        bytea
  description         text
  created_by          uuid FK → users
  created_at          timestamp
}

-- Audit Logs
audit_logs {
  id                 uuid PK
  user_id            uuid FK → users
  project_id         uuid FK → projects (nullable)
  secret_id          uuid FK → secrets (nullable)
  secret_key_name    text
  environment        enum
  action             enum: CREATE_SECRET | REVEAL_SECRET | UPDATE_SECRET | DELETE_SECRET | EXPORT_ENV | CREATE_PROJECT | DELETE_PROJECT
  metadata           jsonb
  created_at         timestamp
}
```

---

## 🛡️ Security Checklist

- [x] Envelope encryption (AES-256-GCM)
- [x] Per-secret unique DEK
- [x] Master key never to client
- [x] TOTP 2FA + Passkeys (WebAuthn)
- [x] Server-side session validation
- [x] Ownership checks on every action
- [x] Full audit trail (immutable)
- [x] Zod validation on all inputs
- [x] `key_name` regex enforcement (`^[A-Z0-9_]+$`)
- [x] Secure cookies (HttpOnly, SameSite, Secure)
- [x] Rate limiting on auth endpoints
- [x] CSP headers via Next.js

---

## 📄 License

No specific license — use for learning, internal development, or as a reference architecture.

---

## 🤝 Contributing

Issues and PRs welcome. For major changes, open an issue first to discuss.

1. Fork the repo
2. Create a feature branch (`git checkout -b feature/amazing`)
3. Commit changes (`git commit -m 'feat: add amazing'`)
4. Push (`git push origin feature/amazing`)
5. Open a Pull Request

---

<div align="center">
  <sub>Built with <strong>Zentra Vault</strong> — <em>Own Your Keys, Secure Your Stack.</em></sub>
</div>
