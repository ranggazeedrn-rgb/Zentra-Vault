# DESIGN.md — Atmospheric Cobalt API Key Vault

## 1. Konsep & Tujuan Produk
Aplikasi brankas manajemen dan penyimpanan **API Key** yang rapi, terstruktur, dan aman (mendukung pengelompokan berdasarkan *Provider*, *Project*, dan *Environment*). Antarmuka menggabungkan estetika **Deep Obsidian Dark Mode** dengan **Atmospheric Cobalt-Periwinkle Glow** untuk menghadirkan nuansa brankas digital modern yang bersih, tajam, dan responsif di perangkat mobile maupun desktop.

---

## 2. Sistem Warna & Formula Gradasi Presisi

### A. Palet Warna Dasar (Surface & Teks)
- **Canvas Utama (Deep Obsidian):** `#05070B`
- **Permukaan Kartu Daftar (Elevated Charcoal):** `#0D1017`
- **Permukaan Hover Kartu:** `#131824`
- **Permukaan Input / Track Pill:** `#111520`
- **Garis Batas Kartu:** `rgba(255, 255, 255, 0.08)`
- **Garis Pemisah Antar-Item (Divider):** `rgba(255, 255, 255, 0.06)`
- **Teks Utama (Judul & Nama Provider):** `#FFFFFF`
- **Teks Sekunder (Deskripsi & Metadata):** `#8F98AA`
- **Teks Muted / Timestamp / Legal:** `#5E6678`

### B. Formula Gradasi Sesuai Referensi Visual
1. **Gradasi Hero / Vault Lock Screen (Diagonal Misty Periwinkle ke Obsidian):**
   Pendaran cahaya biru periwinkle lembut dari sudut kiri atas yang memudar ke biru kobalt pekat lalu larut mulus ke hitam obsidian di bagian bawah:
   ```css
   background:
     radial-gradient(120% 75% at 22% 12%, #9AB5E6 0%, #4678DC 34%, #132C6B 64%, rgba(5, 7, 11, 0) 100%),
     linear-gradient(180deg, #1B459C 0%, #091229 52%, #05070B 78%);
   ```

2. **Gradasi Header Dashboard (Top-Center Atmospheric Dome):**
   Pendaran cahaya kubah biru di bagian atas tengah layar yang menyatu halus dengan area kartu daftar gelap di bawahnya:
   ```css
   background:
     radial-gradient(95% 58% at 50% 0%, #A3BDF0 0%, #3E72DA 38%, #102559 72%, #05070B 100%);
   ```

3. **Gradasi Tombol Aksi Utama (Primary Pill CTA):**
   Tombol kapsul penuh (`border-radius: 9999px`) dengan gradasi horizontal biru elektrik ke biru langit cerah serta kilau tipis di sisi atas:
   ```css
   background: linear-gradient(90deg, #1B56F0 0%, #4C87FF 55%, #7EB2FF 100%);
   box-shadow: 0 8px 24px rgba(46, 101, 216, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.35);
   ```

4. **Gradasi Tab Aktif (Segmented Pill Active State):**
   Indikator pilihan tab aktif (`Production` / `Development`) dengan efek cahaya biru lembut:
   ```css
   background: linear-gradient(135deg, #4374E0 0%, #8CB5F8 100%);
   box-shadow: 0 4px 14px rgba(75, 123, 229, 0.35);
   ```

---

## 3. Tipografi & Hierarki Teks
- **Font Utama (UI & Heading):** `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`
- **Font Kode (API Key & Prefix):** `'JetBrains Mono', 'Fira Code', monospace`
- **Skala Tipografi:**
  - **Hero Title:** `32px` (Mobile) / `40px` (Desktop), `font-weight: 700`, `line-height: 1.15`, `letter-spacing: -0.025em`, warna `#FFFFFF`.
  - **Section Header:** `26px`, `font-weight: 700`, `letter-spacing: -0.02em`, warna `#FFFFFF`.
  - **Card Item Title (Nama Provider & Label):** `15px`, `font-weight: 600`, warna `#FFFFFF`.
  - **Card Item Subtitle (Deskripsi & Proyek):** `13px`, `font-weight: 400`, `line-height: 1.45`, warna `#8F98AA`.
  - **API Key Token String:** `12.5px` Monospace, `letter-spacing: 0.03em`, warna `#CBD5E1`.

---

## 4. Arsitektur Tampilan & Struktur Data API Key

### A. Layar 1: Vault Welcome / Quick Unlock Screen
- **Atas (65% area):** Kanvas gradasi atmosferik penuh tanpa elemen yang mengganggu.
- **Bawah (35% area):**
  - Logo ikon gelombang minimalis + nama aplikasi (`Zentra Vault`).
  - Judul utama 2 baris dengan aksen biru pada kata kunci: *"Own Your Keys, Secure Your Stack."*
  - Subjudul ringkas: *"Simpan, kelompokkan, dan kelola seluruh API key proyek Anda dalam satu brankas terstruktur."*
  - Indikator *pagination dots* (`18px` pill biru `#2E65D8` untuk aktif, `4px` dot redup untuk non-aktif).
  - Tombol CTA utama berbentuk pill lebar penuh (`Buka Brankas API`) + tautan sekunder minimalis di bawahnya (`Tambah Key Baru`).

### B. Layar 2: Main API Key Vault Dashboard
- **Header Atmosferik:**
  - Judul besar di tengah atas (`More Control` / `API Key Vault`) dengan subjudul status (`12 Keys Tersimpan • Terstruktur & Aman`).
  - Tombol ikon melingkar (`36px x 36px`, border `1px solid rgba(255,255,255,0.25)`) di pojok kanan atas untuk mengunci sesi atau membuka pengaturan ekspor/impor JSON.
- **Segmented Pill Switcher (Filter Environment):**
  - Kapsul gelap (`background: rgba(13, 16, 23, 0.85)`, `padding: 4px`, `border-radius: 9999px`) berisi opsi: **`Production`** (aktif dengan gradasi biru-periwinkle) | **`Development`**.
- **Search & Provider Filter Chips:**
  - Kolom pencarian transparan gelap (`border-radius: 16px`) untuk memfilter cepat berdasarkan nama provider (`OpenRouter`, `Google Gemini`, `OpenAI`, `Groq`, `Firebase`), nama proyek, atau deskripsi.
- **Structured API Key Card Container:**
  - Kartu utama berlatar `#0D1017`, `border-radius: 24px`, `border: 1px solid rgba(255, 255, 255, 0.08)`, dipisahkan garis tipis `1px solid rgba(255, 255, 255, 0.06)` antar-item.
  - **Struktur Setiap Baris Item API Key:**
    1. **Kiri (Identitas & Key Terstruktur):**
       - Baris 1: **Nama Provider & Label Proyek** (contoh: `OpenRouter API — UKK 2026`) + Badge kecil environment (`PROD` / `DEV`).
       - Baris 2: **Deskripsi Kegunaan** (contoh: `Model LLM routing & chat completion utama`).
       - Baris 3: **Masked Key Pill** (`sk-or-v1-••••••••••••89a2`) dalam font monospace.
    2. **Kanan (Ikon Status & Kontrol Cepat):**
       - **Ikon Gembok Outline (`1.5px` stroke):** Menandakan key dalam mode terkunci/tersamar; klik untuk melihat (*unmask*).
       - **Ikon Lingkaran Centang Putih Solid:** Menandakan key aktif, valid, dan siap disalin dengan sekali klik.
- **Sticky Bottom Action Bar:**
  - Tombol gradasi biru berbentuk kapsul (`+ Simpan API Key Baru`) di bagian bawah layar dengan catatan kecil di bawahnya (*"Klik baris key untuk menyalin cepat. Klik gembok untuk melihat token asli."*).

### C. Skema Data JSON / Storage Terstruktur
```json
{
  "id": "key_01",
  "provider": "OpenRouter",
  "label": "UKK 2026 Main Backend",
  "project": "UKK-2026-ENHANCE",
  "environment": "production",
  "apiKey": "sk-or-v1-94f82c10a7b3d5e6f123456789abcdef89a2",
  "description": "Endpoint utama untuk generasi kode dan asisten AI.",
  "status": "active",
  "createdAt": "2026-11-29T03:30:00Z"
}
```

---

## 5. Fitur Interaktif & Micro-Interactions

1. **One-Click Copy + Dynamic Checkmark Morph:**
   - Mengklik baris item atau tombol salin langsung menyalin string API key asli ke clipboard.
   - Ikon di sisi kanan beranimasi *scale-in* (`transform: scale(1.08)`), disertai *floating toast pill* gelap di bagian bawah layar: `"API Key OpenRouter berhasil disalin"`.
2. **Smart Mask / Unmask dengan Auto-Relock Timer (10 Detik):**
   - Secara default, karakter tengah API key disamarkan (`AIzaSyD••••••••••••3x9Q`).
   - Mengklik **ikon gembok** memicu transisi *blur-to-clear* (`filter: blur(4px) -> blur(0)`), menampilkan key secara utuh selama **10 detik** dengan bilah indikator hitung mundur tipis, lalu otomatis mengunci dan menyamarkannya kembali demi privasi layar.
3. **Interactive Sliding Segmented Control:**
   - Perpindahan antara tab `Production` dan `Development` menggunakan indikator pil bergradasi yang meluncur mulus (`transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)`) dan memfilter daftar kartu secara *real-time* tanpa *reload* halaman.
4. **Interactive Add / Edit Key Drawer (Slide-Up Modal):**
   - Menekan tombol **`+ Simpan API Key Baru`** membuka panel *bottom-sheet* gelap (`#0D1017`) dengan border atas bercahaya.
   - **Auto-Provider Detection:** Saat pengguna menempelkan (*paste*) API key ke kolom input:
     - Prefix `AIza...` otomatis memilih badge **Google Gemini**.
     - Prefix `sk-or-...` otomatis memilih badge **OpenRouter**.
     - Prefix `sk-proj-...` / `sk-...` otomatis memilih badge **OpenAI**.
     - Prefix `gsk_...` otomatis memilih badge **Groq**.
   - Dilengkapi tombol **Ekspor / Impor JSON** agar cadangan API key tetap portabel dan mudah dipindahkan.
5. **Interactive Spotlight Border Hover (Desktop):**
   - Saat kursor diarahkan ke baris API key di layar desktop, muncul pendaran lembut `rgba(78, 137, 255, 0.08)` pada latar baris tersebut dengan transisi `180ms ease`.

---

## 6. Token CSS Siap Pakai (`variables.css`)

```css
:root {
  /* Surfaces */
  --bg-obsidian: #05070B;
  --bg-card: #0D1017;
  --bg-card-hover: #131824;
  --bg-pill-track: #111520;
  --border-subtle: rgba(255, 255, 255, 0.08);
  --border-divider: rgba(255, 255, 255, 0.06);

  /* Typography */
  --text-primary: #FFFFFF;
  --text-secondary: #8F98AA;
  --text-muted: #5E6678;

  /* Gradients */
  --grad-hero-atmospheric:
    radial-gradient(120% 75% at 22% 12%, #9AB5E6 0%, #4678DC 34%, #132C6B 64%, rgba(5, 7, 11, 0) 100%),
    linear-gradient(180deg, #1B459C 0%, #091229 52%, #05070B 78%);
  --grad-header-dome:
    radial-gradient(95% 58% at 50% 0%, #A3BDF0 0%, #3E72DA 38%, #102559 72%, #05070B 100%);
  --grad-cta-pill: linear-gradient(90deg, #1B56F0 0%, #4C87FF 55%, #7EB2FF 100%);
  --grad-tab-active: linear-gradient(135deg, #4374E0 0%, #8CB5F8 100%);

  /* Radii & Shadows */
  --radius-card: 24px;
  --radius-input: 16px;
  --radius-pill: 9999px;
  --shadow-cta: 0 8px 24px rgba(46, 101, 216, 0.38);
}
```