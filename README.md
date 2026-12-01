# Zentra Vault — Atmospheric Cobalt API Key Vault

Brankas manajemen & penyimpanan **API Key** dengan estetika **Deep Obsidian Dark Mode** + **Atmospheric Cobalt-Periwinkle Glow**.

> **Catatan:** Repositori ini terdiri dari dua bagian:
> 1. **Next.js App** (aktif) di folder `src/` — aplikasi produksi dengan backend PostgreSQL, Drizzle ORM, Better-Auth, dan envelope encryption AES-256-GCM.
> 2. **Static/PWA Prototipe** (legacy) di root (`index.html`, `login.html`, `dashboard.html`, `scripts/`, `styles/`, `sw.js`) — web app tanpa build-step untuk demonstrasi cepat.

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

# 2. Salin template env dan isi nilai yang diperlukan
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

Untuk demonstrasi cepat tanpa build-step:

```bash
python3 -m http.server 8080
```

Buka **http://localhost:8080** di browser.

### Install sebagai aplikasi (PWA)
- **Android (Chrome):** menu ⋮ → *Tambahkan ke layar utama*.
- **Desktop (Chrome/Edge):** ikon install di address bar.

Struktur file legacy:
```
index.html              # Halaman Welcome / Landing
login.html              # Halaman Masuk / Master Passcode
dashboard.html          # Dashboard Vault
manifest.json           # PWA manifest
sw.js                   # Service worker (offline-first)
assets/icon.svg         # Ikon app
styles/                 # Token warna & styling
scripts/                # Logic landing, login, dashboard, storage, crypto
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

---

## 📄 Lisensi

Tidak ada lisensi spesifik. Silakan gunakan untuk pembelajaran dan pengembangan internal.

---

> Dibangun dengan **Zentra Vault** — *Own Your Keys, Secure Your Stack.*
