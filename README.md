# Zentra Vault — Atmospheric Cobalt API Key Vault

Brankas manajemen & penyimpanan **API Key** dengan estetika *Deep Obsidian Dark Mode* +
*Atmospheric Cobalt-Periwinkle Glow*. Dibangun sebagai **web app tanpa build-step**
(HTML5 + CSS Variables + Vanilla ES Modules + Web Crypto API + PWA).

## Cara Menjalankan

Karena aplikasi memakai **ES Modules** dan **Web Crypto API**, wajib dibuka lewat
`http://localhost` (bukan langsung `file://`):

```bash
# dari folder proyek ini
python3 -m http.server 8080
```

Lalu buka **http://localhost:8080** di browser (Chrome/Edge/Firefox/Safari).

> Di Termux/Android: jalankan perintah di atas, lalu buka `http://localhost:8080`
> atau `http://127.0.0.1:8080` di browser HP.

### Install sebagai aplikasi (PWA)

- **Android (Chrome):** menu ⋮ → *Tambahkan ke layar utama*.
- **Desktop (Chrome/Edge):** ikon install di address bar.

Setelah terpasang, aplikasi berjalan **offline** berkat service worker (`sw.js`).

## Fitur Utama

| Fitur | Detail |
| --- | --- |
| Welcome / Quick Unlock | Hero gradasi atmosferik, slide pengantar + pagination dots, CTA pill |
| Dashboard Vault | Header dome, counter key, segmented `Production`/`Development` dengan indikator pil meluncur |
| Pencarian & Filter | Search provider/proyek/deskripsi + chip filter provider dengan counter |
| One-Click Copy | Klik baris → salin token asli + animasi checkmark + toast |
| Smart Mask/Unmask | Klik gembok → blur-to-clear 10 detik dengan bar hitung mundur, auto-relock |
| Add/Edit Drawer | Bottom-sheet dengan **auto-provider detection** (`AIza…`, `sk-or-…`, `sk-…`, `gsk_…`, `sk-ant-…`) |
| Ekspor / Impor | JSON biasa, atau **terenkripsi AES-256-GCM** (`.vault.json`) |
| Master Passcode | Enkripsi lokal PBKDF2 (250k iterasi) + AES-GCM 256-bit, opsional |
| Desktop Spotlight | Pendaran lembut mengikuti kursor pada baris key |

## Skema Data

```json
{
  "id": "key_01",
  "provider": "OpenRouter",
  "label": "UKK 2026 Main Backend",
  "project": "UKK-2026-ENHANCE",
  "environment": "production",
  "apiKey": "sk-or-v1-…",
  "description": "…",
  "status": "active",
  "createdAt": "2026-11-28T03:30:00Z"
}
```

## Struktur Proyek

```
├── index.html              # Halaman Welcome / Landing
├── login.html              # Halaman Masuk / Master Passcode
├── dashboard.html          # Dashboard Vault, drawer, menu, modal PIN/konfirmasi, toast
├── manifest.json           # PWA manifest
├── sw.js                   # Service worker (offline-first)
├── assets/
│   └── icon.svg            # Ikon app (dome cobalt + gelombang)
├── styles/
│   ├── variables.css       # Token warna, gradasi, radius, shadow (sesuai DESIGN.md)
│   └── main.css            # Seluruh styling layar, overlay, animasi
└── scripts/
    ├── landing.js          # Logika slide pengantar & navigasi landing
    ├── login.js            # Logika autentikasi / aktivasi Master Passcode
    ├── app.js              # Logika UI & interaksi dashboard
    ├── storage.js          # Persistensi localStorage + deteksi provider + impor/ekspor
    └── crypto.js           # PBKDF2 + AES-GCM (Web Crypto API)
```

## Catatan Keamanan

- Data disimpan **lokal di browser perangkat ini** — tidak ada server, tidak ada pengiriman keluar.
- Tanpa Master Passcode, key tersimpan sebagai teks di `localStorage` (mode terbuka).
  Aktifkan **Pengaturan → Aktifkan Master Passcode** untuk enkripsi AES-256-GCM.
- Lupa passcode = data tidak dapat dipulihkan (tidak ada backdoor). Ekspor JSON secara berkala.
- Saat pertama dijalankan, brankas diisi **5 data contoh** — hapus melalui menu edit atau
  `Pengaturan → Reset Brankas` setelah data asli dimasukkan.
