# AGENTS.md — Panduan Handoff Zentra Secrets Manager

Dokumen handoff untuk AI coding agent berikutnya di repositori `/sdcard/API-KEY-AJOP`.
> **Catatan:** Repo ini punya tiga lapisan:
> 1. **Aplikasi Next.js aktif** di `src/` — fokus pengembangan produksi.
> 2. **Katalog preview statis** di root (`*-preview.html`, `previews-index.html`, `preview.css`, `preview.js`) — eksplorasi desain, tanpa backend.
> 3. **Prototipe PWA lama** di `legacy/` — arsip, tidak aktif.
>
> Jangan memindahkan perubahan preview ke `src/` tanpa izin eksplisit dari user. Preview bukan bukti fitur backend sudah berjalan.

---

## 1. Arsitektur & Tech Stack

- **Framework:** Next.js 15 (App Router, Server Actions `bodySizeLimit: '1mb'`), React 19, TypeScript (`strict: true`, path alias `@/*` → `./src/*`).
- **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/postcss`, `src/app/globals.css`), `lucide-react`, komponen UI di `src/components/ui/`.
- **Database:** PostgreSQL (`pg` Pool di `src/db/index.ts`) + Drizzle ORM (`src/db/schema.ts`, `drizzle.config.ts`).
- **Autentikasi:** Better-Auth (`src/lib/auth.ts`, `src/lib/auth-client.ts`, handler `src/app/api/auth/[...all]/route.ts`) dengan email/password, session cookie cache, dan plugin `twoFactor` (TOTP) + `nextCookies`.
- **Enkripsi (`src/lib/encryption.ts`):** `node:crypto` menggunakan **AES-256-GCM Envelope Encryption**:
  - Tiap secret dienkripsi dengan **DEK** 256-bit acak unik (`encryptedValue`, `iv`, `authTag`).
  - DEK di-wrap menggunakan `MASTER_ENCRYPTION_KEY` dari env (`wrappedDek`, `dekIv`, `dekAuthTag`).
  - IV 12-byte (96-bit) & AuthTag 16-byte (128-bit); buffer `dek` dan `masterKey` di-zero-fill di blok `finally`; tersedia `safeEqual()` berbasis `crypto.timingSafeEqual`.

---

## 2. Struktur Folder & File Selesai

```text
├── .env.example                      # Template env (DATABASE_URL, BETTER_AUTH_*, MASTER_ENCRYPTION_KEY)
├── drizzle.config.ts                 # Konfigurasi Drizzle Kit (schema: ./src/db/schema.ts, out: ./drizzle)
├── next.config.ts                    # Konfigurasi Next.js (serverActions.bodySizeLimit: '1mb')
├── package.json                      # Dependencies & scripts
├── tsconfig.json                     # Konfigurasi TypeScript (@/* -> ./src/*)
├── PRODUCT.md                        # Product record (Impeccable) + status implementasi
├── previews-index.html               # Indeks 32 halaman preview
├── preview.css                       # Design system preview (token, background, komponen)
├── preview.js                        # Perilaku bersama + IIFE per halaman preview
├── *-preview.html                    # 32 halaman preview statis (akun, workspace, produk)
├── legacy/                           # Prototipe PWA lama (arsip: index, login, dashboard, sw, styles)
├── public/                           # Logo, favicon, manifest, icon PWA
├── src/
│   ├── db/
│   │   ├── index.ts                  # Singleton pg.Pool & instance Drizzle (db)
│   │   └── schema.ts                 # Skema tabel Better-Auth & aplikasi + relasi
│   ├── lib/
│   │   ├── auth.ts                   # Konfigurasi server Better-Auth + twoFactor + nextCookies
│   │   ├── auth-client.ts            # Client helper Better-Auth
│   │   ├── encryption.ts             # Envelope Encryption AES-256-GCM (encryptSecret, decryptSecret, safeEqual)
│   │   ├── session.ts                # Helper server getServerSession() & requireSession()
│   │   └── utils.ts                  # Utility (cn, dll.)
│   ├── actions/
│   │   ├── projects.ts               # Server Actions: getProjects, createProject, deleteProject
│   │   ├── secrets.ts                # Server Actions: getSecrets, createSecret, revealSecret, updateSecret, deleteSecret, exportEnv
│   │   └── audit.ts                  # Server Action: getAuditLogs (maks. 100 entri terbaru)
│   ├── app/
│   │   ├── api/auth/[...all]/route.ts # Route handler Better-Auth
│   │   ├── globals.css & layout.tsx  # Root layout & styling Tailwind v4
│   │   ├── page.tsx                  # Redirect ke /dashboard (jika login) atau /login
│   │   ├── login/page.tsx            # UI Login, Registrasi, dan verifikasi TOTP 2FA
│   │   └── dashboard/page.tsx        # Server Component loader untuk VaultWorkspace
│   └── components/
│       ├── ui/                       # Primitif UI (badge.tsx, button.tsx, input.tsx)
│       ├── vault-workspace.tsx       # Workspace utama (project, environment, audit logs, export .env)
│       └── secret-list.tsx           # Daftar secrets (masked, reveal, copy, edit, delete)
└── tests/
    └── encryption.test.ts            # Unit test node:test untuk encryptSecret, decryptSecret, safeEqual
```

---

## 3. Skema Database & Konvensi Kode

### Skema PostgreSQL (`src/db/schema.ts`)
- **Tabel Better-Auth:** `users` (menyimpan `twoFactorEnabled`), `sessions`, `accounts`, `verifications`, `two_factors`.
- **Tabel Aplikasi:**
  - `projects`: `id` (uuid), `userId`, `name`, `slug` (unique per user), `description`, timestamps.
  - `secrets`: `id` (uuid), `projectId`, `environment` (`development` | `staging` | `production`), `keyName` (unique per `projectId + environment`), `encryptedValue`, `iv`, `authTag`, `wrappedDek`, `dekIv`, `dekAuthTag`, `description`, `createdBy`, timestamps.
  - `audit_logs`: `id` (uuid), `userId`, `projectId` (onDelete set null), `secretId` (onDelete set null), `secretKeyName`, `environment`, `action` (`CREATE_SECRET`, `REVEAL_SECRET`, `UPDATE_SECRET`, `DELETE_SECRET`, `EXPORT_ENV`, `CREATE_PROJECT`, `DELETE_PROJECT`), `metadata`, `createdAt`.

### Konvensi & Aturan Keamanan
1. **Zero Secret Leak ke Client:** `getSecrets()` hanya mengembalikan metadata (`SecretListItem`). Jangan pernah mengirim `encryptedValue`, `wrappedDek`, atau plaintext ke Client Component kecuali lewat `revealSecret()` atau `exportEnv()`.
2. **AuthZ di Setiap Server Action:** Wajib panggil `requireSession()` dan verifikasi kepemilikan (`assertProjectOwnership` / `assertSecretOwnership`) sebelum query/mutasi.
3. **Validasi Input Ketat:** Semua input Server Action divalidasi dengan `zod`; `keyName` wajib sesuai regex `/^[A-Z0-9_]+$/`.
4. **Audit Trail Wajib:** Setiap aksi sensitif (`CREATE_*`, `REVEAL_SECRET`, `UPDATE_SECRET`, `DELETE_*`, `EXPORT_ENV`) wajib menulis log ke `audit_logs`.
5. **Integritas Enkripsi:** Gunakan hanya `encryptSecret()` / `decryptSecret()` di server; `MASTER_ENCRYPTION_KEY` harus 32-byte (64 karakter hex atau 44 karakter base64) dan tidak boleh terekspos ke client (`NEXT_PUBLIC_*`).

---

## 4. Preview System (Statis)

Root repo berisi 32 halaman `*-preview.html` + `previews-index.html`. Semua memakai dua file bersama:

- **`preview.css`** — token, background layers, panel, button, field, tab, code, diff, meter, modal, banner.
- **`preview.js`** — nav scroll state, spotlight panel, parallax ring, dust/constellation, radar, dan IIFE per halaman. Setiap IIFE wajib diawali guard (`if (!el) return;`) agar aman di halaman lain.

### Aturan

1. Jangan mengubah `src/` saat mengerjakan preview, kecuali user meminta port secara eksplisit.
2. Halaman baru wajib memuat `preview.css`, `preview.js`, font Schibsted Grotesk + IBM Plex Mono, dan shell nav/background yang sama.
3. Gunakan komponen yang ada (`.panel`, `.field`, `.btn-primary`, `.btn-ghost`, `.env-tab`, `.banner`, `.modal-backdrop`). Jangan membuat kartu di dalam kartu.
4. Sembunyikan elemen dengan atribut `hidden` atau `element.style.display`; jangan toggle class Tailwind `.hidden`/`.flex` lewat JS.
5. Tidak boleh ada `href="#"` yang menggantung. Arahkan ke halaman preview nyata atau `previews-index.html`.
6. Semua animasi harus mati di `prefers-reduced-motion`; efek pointer hanya untuk `(hover: hover) and (pointer: fine)`.
7. Teks kecil minimal `text-slate-400`; jangan pakai `text-slate-500` untuk teks 11–12px.
8. Setelah menambah halaman, daftarkan di `previews-index.html` dan pastikan hitungannya benar.

### Verifikasi

```bash
# 1. Sintaks JS
node --check preview.js

# 2. Detector desain (target 0 findings)
bash /root/.config/opencode/skills/impeccable/scripts/impeccable detect --json --changed

# 3. Server preview + cek HTTP
python3 -m http.server 8080
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:8080/previews-index.html
```

Target akhir: 0 findings, semua halaman 200, tidak ada link lokal rusak, dan tag `div`/`section`/`ul`/`li`/`form` seimbang.

---

## 5. Status Pekerjaan (Done & Next Steps)

### Done
- Fondasi proyek Next.js 15, TypeScript, Tailwind v4, dan konfigurasi Drizzle ORM.
- Skema database lengkap (`users`, `sessions`, `accounts`, `verifications`, `two_factors`, `projects`, `secrets`, `audit_logs`).
- Modul Envelope Encryption AES-256-GCM + unit test (`npm run test:crypto` lulus 2/2 test).
- Integrasi Better-Auth (email/password + 2FA TOTP).
- Seluruh Server Actions CRUD (`projects`, `secrets`, `audit`) beserta validasi Zod, cek kepemilikan, dan audit logging.
- Halaman `/login`, `/dashboard`, dan komponen UI (`VaultWorkspace`, `SecretList`).
- Katalog preview statis: 32 halaman fitur + `previews-index.html`, dengan `preview.css` dan `preview.js` bersama.
- Preview mencakup alur akun/keamanan, versioning & rollback, import `.env`, compare/clone environment, share link, approval, token CLI, RBAC, webhooks, backup, command palette, onboarding, dan notifications.
- Verifikasi preview: `node --check preview.js` lolos, detector 0 findings, 33 halaman HTTP 200, tidak ada link lokal rusak.

### Next Steps
1. Jalankan `npm install` ulang di lingkungan yang mendukung symlink/binari. Saat ini `node_modules/.bin` belum tersedia sehingga `tsc` / `next` / `drizzle-kit` belum bisa dipanggil lewat npm script. `node node_modules/typescript/bin/tsc --noEmit` bisa dipakai, tetapi masih gagal pada deklarasi `better-auth`.
2. `.env` sudah ada dan berisi `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `NEXT_PUBLIC_APP_URL`, dan `MASTER_ENCRYPTION_KEY`. Pastikan nilainya valid dan `MASTER_ENCRYPTION_KEY` 32-byte (64 hex atau 44 base64).
3. Pastikan PostgreSQL aktif, lalu push/migrasi skema (`npm run db:push` atau `npm run db:generate && npm run db:migrate`).
4. Jalankan verifikasi penuh: `npm run typecheck`, `npm run lint`, dan `npm run build`.
5. Uji alur end-to-end di browser (`npm run dev`): register/login, aktivasi & verifikasi 2FA TOTP, CRUD project & secrets, reveal/copy, export `.env`, dan audit logs.
6. Tentukan fitur preview mana yang diport ke `src/` (mulai dari versioning + rollback karena perubahan skema paling murah). Preview tetap statis sampai benar-benar diimplementasikan.
7. Putuskan status `legacy/` dan apakah file preview (`*-preview.html`, `preview.css`, `preview.js`) perlu di-track ke git atau diarsipkan.

---

## 6. Perintah Terminal Penting

```bash
# 1. Install dependencies & siapkan environment
npm install
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))" # untuk MASTER_ENCRYPTION_KEY

# 2. Migrasi / Push Skema Database PostgreSQL
npm run db:push          # sinkronisasi cepat ke DB saat development
# atau menggunakan file migrasi:
npm run db:generate
npm run db:migrate

# 3. Verifikasi & Testing
npm run test:crypto      # unit test enkripsi (node --experimental-strip-types tests/encryption.test.ts)
npm run typecheck        # tsc --noEmit
npm run lint             # next lint

# 4. Menjalankan Aplikasi
npm run dev              # development server (http://localhost:3000)
npm run build && npm run start

# 5. Preview statis (tanpa build)
python3 -m http.server 8080          # http://localhost:8080/previews-index.html
node --check preview.js              # cek sintaks JS preview
bash /root/.config/opencode/skills/impeccable/scripts/impeccable detect --json --changed
```
