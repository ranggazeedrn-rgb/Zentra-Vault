# AGENTS.md — Panduan Handoff Zentra Secrets Manager

Dokumen handoff untuk AI coding agent berikutnya di repositori `/sdcard/API-KEY-AJOP`.
> **Catatan:** Root repo juga menyimpan prototipe statis/PWA (`index.html`, `login.html`, `dashboard.html`, `scripts/`, `styles/`, `sw.js`, `manifest.json`). Fokus pengembangan aktif adalah aplikasi Next.js di `src/` (lihat spesifikasi awal di `ARSITEKTUR-APP.md`).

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

## 4. Status Pekerjaan (Done & Next Steps)

### Done
- Fondasi proyek Next.js 15, TypeScript, Tailwind v4, dan konfigurasi Drizzle ORM.
- Skema database lengkap (`users`, `sessions`, `accounts`, `verifications`, `two_factors`, `projects`, `secrets`, `audit_logs`).
- Modul Envelope Encryption AES-256-GCM + unit test (`npm run test:crypto` lulus 3/3 test).
- Integrasi Better-Auth (email/password + 2FA TOTP).
- Seluruh Server Actions CRUD (`projects`, `secrets`, `audit`) beserta validasi Zod, cek kepemilikan, dan audit logging.
- Halaman `/login`, `/dashboard`, dan komponen UI (`VaultWorkspace`, `SecretList`).

### Next Steps
1. Jalankan `npm install` di lingkungan yang mendukung symlink/binari (saat ini `node_modules/.bin` belum tersedia di workspace ini sehingga `tsc` / `next` / `drizzle-kit` belum bisa dieksekusi).
2. Salin `.env.example` → `.env`, isi `DATABASE_URL`, `BETTER_AUTH_SECRET`, dan generate `MASTER_ENCRYPTION_KEY` baru.
3. Push/migrasi skema ke PostgreSQL (`npm run db:push` atau `npm run db:generate && npm run db:migrate`).
4. Jalankan verifikasi penuh: `npm run typecheck`, `npm run lint`, dan `npm run build`.
5. Uji alur end-to-end di browser (`npm run dev`): register/login, aktivasi & verifikasi 2FA TOTP, CRUD project & secrets, reveal/copy, export `.env`, dan audit logs.
6. Putuskan apakah prototipe statis/PWA di root perlu dipertahankan atau dihapus/diarsipkan.

---

## 5. Perintah Terminal Penting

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
```
