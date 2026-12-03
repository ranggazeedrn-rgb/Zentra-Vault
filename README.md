# Zentra Vault — Atmospheric Cobalt API Key Vault

Brankas manajemen & penyimpanan **API Key** dengan estetika **Deep Obsidian Dark Mode** + **Atmospheric Cobalt-Periwinkle Glow**.

> **Catatan:** Repositori ini terdiri dari tiga bagian:
> 1. **Next.js App** (aktif) di folder `src/` — aplikasi produksi dengan backend PostgreSQL, Drizzle ORM, Better-Auth, dan envelope encryption AES-256-GCM.
> 2. **Preview UI** (statis) di root — 32 halaman HTML + `previews-index.html` untuk eksplorasi desain, memakai `preview.css` dan `preview.js`. Tidak terhubung ke backend.
> 3. **Static/PWA Prototipe** (legacy) di folder `legacy/` — prototipe lama tanpa build-step, disimpan sebagai arsip.

---

## 🚀 Quick Start (Next.js App — Aktif)

Aplikasi utama dibangun dengan Next.js 15, React 19, TypeScript, Tailwind CSS v4, Drizzle ORM, dan Better-Auth.

### Persyaratan
- Node.js (disarankan v18+)
- PostgreSQL (DATABASE_URL)
- `MASTER_ENCRYPTION_KEY` (64 karakter hex atau 44 karakter base64, 32-byte)

### Instalasi

```bash
# 1. Install dependencies
npm install

# 2. Salin template env (lewati jika .env sudah ada)
cp .env.example .env

# 3. Generate MASTER_ENCRYPTION_KEY (32 byte hex)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 4. Push skema ke PostgreSQL
npm run db:push
# atau dengan migrasi berfile:
npm run db:generate
npm run db:migrate

# 5. Jalankan server development
npm run dev
```

Buka **http://localhost:3000**.

### Skrip Tersedia

| Perintah | Keterangan |
|---|---|
| `npm run dev` | Server development (port 3000) |
| `npm run build` | Build produksi Next.js |
| `npm run start` | Menjalankan server produksi |
| `npm run db:push` | Sinkronisasi skema ke DB (cepat, development) |
| `npm run db:generate` | Generate file migrasi Drizzle |
| `npm run db:migrate` | Jalankan migrasi ke DB |
| `npm run typecheck` | TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | ESLint |
| `npm run test:crypto` | Unit test enkripsi (`node --experimental-strip-types`) |

---

## 🖼️ Preview UI (Statis)

Katalog desain berisi **32 halaman fitur + 1 index**, semuanya memakai `preview.css` dan `preview.js` yang sama. Tidak butuh build-step dan tidak terhubung ke database, auth, atau enkripsi.

```bash
python3 -m http.server 8080
```

Buka **http://localhost:8080/previews-index.html**.

> Halaman preview adalah eksplorasi desain, bukan bukti fitur backend sudah berjalan. Interaksinya demo lokal di browser.

### Akun & sign-in (16 halaman)

| Halaman | Isi |
|---|---|
| [Landing](landing-preview.html) | Hero, vault panel, security row |
| [Sign in](login-preview.html) | Email, password, tantangan 2FA |
| [Forgot password](forgot-password-preview.html) | Link reset sekali pakai |
| [Verify email](email-verify-preview.html) | Kode 6 digit + timer resend |
| [Locked out](lockout-preview.html) | Batas percobaan + countdown |
| [Account](account-preview.html) | Profil, workspace, ringkasan keamanan |
| [Change email](email-change-preview.html) | Konfirmasi dua arah |
| [Change password](password-change-preview.html) | Strength, reuse, TOTP |
| [Devices & sessions](sessions-preview.html) | Sesi aktif, trusted devices |
| [Login history](login-history-preview.html) | Sukses, gagal, perangkat baru |
| [Recovery codes](recovery-codes-preview.html) | 10 kode sekali pakai |
| [Reset two-factor](two-factor-reset-preview.html) | Recovery code, delay 24 jam, admin |
| [Passkeys](passkey-preview.html) | Touch ID, Face ID, security key |
| [Security alerts](security-notifications-preview.html) | Enam alert wajib |
| [Notification preferences](notification-preferences-preview.html) | Matriks email / in-app |
| [Delete account](delete-account-preview.html) | Grace period + export data |

### Workspace (16 halaman)

| Halaman | Isi |
|---|---|
| [Dashboard](dashboard-preview.html) | Projects, secrets, audit, rotation, health |
| [Secret detail](secret-detail-preview.html) | Versi, rollback, step-up reveal, rotasi |
| [Access log](secret-access-log-preview.html) | Siapa yang reveal key ini |
| [Secret references](secret-references-preview.html) | Nilai tersusun dari key lain |
| [Import .env](import-preview.html) | Diff sebelum apply |
| [Compare environments](compare-preview.html) | staging vs production |
| [Clone environment](env-clone-preview.html) | Struktur tanpa nilai |
| [Share a secret](share-link-preview.html) | Link kedaluwarsa, sekali lihat |
| [Approvals](approval-preview.html) | Four-eyes untuk production |
| [CLI & API](tokens-preview.html) | Service token dan scope |
| [Team & security](settings-preview.html) | RBAC, master key, audit |
| [Webhooks](webhooks-preview.html) | Event bertanda tangan untuk CI |
| [Encrypted backup](backup-preview.html) | Export dan restore |
| [Command palette](command-palette-preview.html) | Navigasi keyboard-first |
| [Notifications](notifications-preview.html) | Security, rotasi, approval |
| [Getting started](onboarding-preview.html) | Checklist dan docs |

### Sistem desain preview

- **Font:** Schibsted Grotesk (UI) + IBM Plex Mono (key/value).
- **Warna:** obsidian `#05070B`, panel `#0A0D14`, cobalt `#4374E0`, periwinkle `#8CB5F8`.
- **Permukaan:** navigasi pill transparan, panel inset dengan border `white/10`, tanpa kartu bersarang.
- **Latar:** vault-arc ring, dial titik, aurora cobalt/cyan, dust + constellation, radar sweep lambat, vignette, grain.
- **Motion:** semua animasi mati saat `prefers-reduced-motion`; efek pointer hanya untuk `(hover: hover) and (pointer: fine)`.
- **Interaksi:** pencarian, filter environment, reveal + hitung mundur, copy, restore versi, import diff, pembuatan token, dan filter audit berjalan lokal.

Cek cepat setelah mengubah preview:

```bash
node --check preview.js
```

---

## 🎨 Branding & Logo

Identitas visual **Zentra Vault** menggunakan tema **Atmospheric Cobalt**:

| Peran | HEX | Digunakan untuk |
|---|---|---|
| Cobalt (utama) | `#4374E0` | Logo, link, tombol primer, gradient |
| Periwinkle | `#8CB5F8` | Gradient akhir, aksen terang |
| Obsidian | `#05070B` | Latar utama aplikasi |
| Card | `#0D1017` | Latar kartu, panel, modal |
| Text Muted | `#8F98AA` | Teks sekunder, deskripsi |

### Aset Logo

Semua file berada di `logo/` dan disalin ke `public/`:

```
logo/
├── final/
│   ├── symbol.svg              # Ikon utama (gelombang terputus)
│   ├── symbol-reversed.svg     # Versi putih untuk latar gelap
│   ├── symbol-small.svg        # Versi kecil (16–32 px)
│   ├── symbol-hd.svg           # Versi HD (filled path)
│   ├── horizontal-lockup.svg   # Symbol + "Zentra Vault" + tagline
│   ├── stacked-lockup.svg      # Symbol di atas teks
│   ├── color-palette.json      # Token warna
│   └── USAGE-GUIDE.md          # Panduan pemakaian logo
├── concepts/                   # Konsep desain (A, B, C)
└── dist/                       # Export hasil render (PNG HD, favicon, webmanifest)
```

File siap pakai di `public/`:
- `public/logo/symbol.svg` — ikon aplikasi
- `public/logo/horizontal-lockup.svg` — header penuh
- `public/favicon.ico`, `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/favicon-48x48.png`
- `public/apple-touch-icon.png`, `public/icon-192x192.png`, `public/icon-512x512.png`
- `public/site.webmanifest` — PWA manifest

---

## 📱 Static/PWA Prototipe (Legacy)

Prototipe lama dipindah ke folder `legacy/` dan tidak lagi menjadi fokus pengembangan. Untuk melihatnya:

```bash
cd legacy
python3 -m http.server 8081
```

Buka **http://localhost:8081** di browser.

### Install sebagai aplikasi (PWA)
- **Android (Chrome):** menu ⋮ → *Tambahkan ke layar utama*.
- **Desktop (Chrome/Edge):** ikon install di address bar.

Struktur file legacy:
```
legacy/
├── index.html              # Halaman Welcome / Landing
├── login.html              # Halaman Masuk / Master Passcode
├── dashboard.html          # Dashboard Vault
├── manifest.json           # PWA manifest
├── sw.js                   # Service worker (offline-first)
├── assets/icon.svg         # Ikon app
├── styles/                 # Token warna & styling
└── scripts/                # Logic landing, login, dashboard, storage, crypto
```

---

## 🔐 Keamanan

- Envelope encryption **AES-256-GCM**: setiap secret dienkripsi dengan DEK acak unik, DEK di-wrap dengan `MASTER_ENCRYPTION_KEY`.
- `MASTER_ENCRYPTION_KEY` **tidak boleh** terekspos ke client (jangan gunakan prefix `NEXT_PUBLIC_`).
- Semua Server Action memerlukan sesi aktif (`requireSession()`) dan verifikasi kepemilikan sebelum query/mutasi.
- Audit trail wajib untuk setiap aksi sensitif (create, reveal, update, delete, export).
- `getSecrets()` hanya mengembalikan metadata — plaintext tidak pernah dikirim ke client kecuali melalui `revealSecret()` atau `exportEnv()`.

---

## 🧱 Arsitektur Singkat

| Folder | Keterangan |
|---|---|
| `src/app/` | App Router Next.js (route auth, halaman dashboard/login, globals) |
| `src/actions/` | Server Actions (projects, secrets, audit) |
| `src/components/` | UI komponen (vault-workspace, secret-list, ui primitives) |
| `src/db/` | PostgreSQL pool + skema Drizzle |
| `src/lib/` | Auth, encryption, session, utils |
| `tests/` | Unit test enkripsi dan validasi |
| `*-preview.html`, `previews-index.html` | Katalog preview statis (desain) |
| `preview.css`, `preview.js` | Design system dan interaksi preview |
| `legacy/` | Prototipe PWA lama (arsip, tidak aktif) |

---

## 📄 Lisensi

Tidak ada lisensi spesifik. Silakan gunakan untuk pembelajaran dan pengembangan internal.

---

> Dibangun dengan **Zentra Vault** — *Own Your Keys, Secure Your Stack.*
