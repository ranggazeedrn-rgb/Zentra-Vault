# Zentra Vault — Panduan Pemakaian Logo

**Versi:** 1.0 (final)  
**Tanggal:** 1 Desember 2026  
**Desainer:** AI-generated (direvisi dari konsep awal)

---

## 1. Filosofi Desain

Mark utama adalah **Broken Wave Pulse** — dua busur gelombang dengan jeda sengaja di tengah, melambangkan:

- **Gelombang** = alur data / API key yang mengalir
- **Jeda (negatif space)** = kunci, keamanan, kontrol akses
- **Bentuk terbuka** = transparansi dan terstruktur

Warna utamanya adalah **cobalt `#4374E0`** dari tema aplikasi (Atmospheric Cobalt), cocok dengan latar obsidian `#05070B` dan card `#0D1017` di UI.

---

## 2. File dalam Kit

| File | Digunakan untuk |
|---|---|
| `final/symbol.svg` | Ikon utama (aplikasi, favicon besar, avatar) |
| `final/symbol-reversed.svg` | Ikon putih pada latar gelap (obsidian/card) |
| `final/symbol-small.svg` | Versi kecil (16–32px), stroke lebih tipis |
| `final/horizontal-lockup.svg` | Symbol + "Zentra Vault" + tagline (header, landing page) |
| `final/stacked-lockup.svg` | Symbol di atas teks (sidebar, kartu, mobile) |
| `final/color-palette.json` | Token warna untuk desainer & developer |
| `dist/zentra-symbol-black.svg` | Satu warna hitam (cetak, kertas) |
| `dist/zentra-symbol-white.svg` | Satu warna putih (latar gelap) |
| `dist/zentra-symbol-mono-4374e0.svg` | Satu warna cobalt (materi brand) |
| `dist/zentra-symbol-square.svg` | Mark pada kanvas 256×256 (avatar, media sosial) |
| `dist/zentra-symbol-favicon.svg` | Favicon tight untuk browser tab |
| `dist/zentra-symbol-app-icon.svg` | Mark pada tile rounded-square (app icon) |

## 2b. PNG HD (baru)

Setiap file SVG di atas juga tersedia sebagai PNG di ukuran **1024, 2048, dan 4096 px** (di `logo/dist/`), render via `rsvg-convert` — tajam untuk layar retina / cetak besar. Contoh:

- `symbol-1024.png`, `symbol-2048.png`, `symbol-4096.png`
- `symbol-reversed-1024/2048/4096.png`
- `horizontal-lockup-1024/2048/4096.png`
- `stacked-lockup-1024/2048/4096.png`

File favicon standar (`favicon-16/32/48.png`, `icon-192.png`, `icon-512.png`, `maskable-512.png`, `apple-touch-icon.png`, `favicon.ico`, `site.webmanifest`, `head-snippet.html`) tetap tersedia untuk PWA/web.

---

## 3. Warna (dari tema aplikasi)

| Peran | HEX | Digunakan pada |
|---|---|---|
| Cobalt (utama) | `#4374E0` | Symbol, lockup judul, gradient aplikasi |
| Periwinkle | `#8CB5F8` | Gradient akhir, aksen terang |
| Obsidian | `#05070B` | Latar utama aplikasi |
| Card | `#0D1017` | Latar kartu, panel |
| White | `#FFFFFF` | Teks reversed, symbol-reversed |
| Text muted | `#8F98AA` | Tagline lockup |

**Kontras yang terukur:**
- `#4374E0` di obsidian: **4.62:1** (lulus WCAG AA)
- `#8CB5F8` di obsidian: **9.68:1** (sangat kuat)
- `#8CB5F8` di putih: **2.08:1** (gagal — jangan gunakan di latar terang)
- `#1B459C` di obsidian: **2.28:1** (gagal — tidak digunakan)

---

## 4. Clear Space & Minimum Size

- **Clear space minimal:** setinggi satu stroke (28 unit pada viewBox 256) di sekitar symbol.
- **Minimum ukuran cetak:** 12 mm (lebar symbol).
- **Minimum ukuran layar:** 16px (gunakan `symbol-small.svg` di bawah 32px).
- Jangan perkecil symbol di bawah 16px — jeda di tengah akan tertutup.

---

## 5. Penggunaan yang Diizinkan & Dilarang

### ✅ Diizinkan
- Symbol cobalt di atas obsidian atau card
- Symbol putih (reversed) di atas latar gelap
- Horizontal lockup di header / landing page
- Stacked lockup di sidebar / mobile view
- Satu warna (hitam/putih/cobalt) untuk cetak atau materi satu warna

### ❌ Dilarang
- Mengubah warna symbol selain yang tercantum di `color-palette.json`
- Membungkus symbol di dalam bulatan/persegi tambahan (kecuali `symbol-square.svg` resmi)
- Memutar, meremas, atau merubah proporsi symbol
- Menambahkan bayangan, gradasi, atau outline pada symbol (kecuali versi resmi di kit)
- Menggunakan periwinkle `#8CB5F8` di atas latar putih (kontras gagal)
- Mengubah teks dalam lockup (font, ukuran, spasi, atau kata)

---

## 6. Lockup — Aturan Tata Letak

| Varian | Kapan digunakan | Posisi symbol vs teks |
|---|---|---|
| Horizontal | Header, hero, dokumen | Symbol kiri, teks kanan |
| Stacked | Sidebar, mobile, kartu | Symbol atas, teks bawah |
| Symbol-only | Favicon, avatar, notifikasi | Tanpa teks |

Jeda antara symbol dan teks dalam horizontal lockup minimal 24 unit (viewBox 256 skala).

---

## 7. Catatan Produksi

1. **Live `<text>`**: File lockup saat ini masih menggunakan elemen `<text>` (karena tidak ada renderer SVG untuk memeriksa outline path di lingkungan ini). Untuk produksi cetak besar, ubah letterforms menjadi path outline di editor vektor (Illustrator, Inkscape, Figma).
2. **Stroke-based master**: Symbol menggunakan stroke, bukan filled outline. Untuk cetak atau pemotongan (vinyl, emblom), expand stroke menjadi filled path di editor vektor.
3. **Irradiation**: Versi putih (reversed) terlihat lebih tebal. Untuk penggunaan kritis di latar gelap, kurangi stroke sedikit secara manual.
4. **Tidak ada renderer**: Semua file SVG divalidasi secara struktural (XML valid, satu warna, tanpa gradient di symbol utama, tanpa raster) tetapi **belum dapat dicek secara visual** di lingkungan ini. Sebelum rilis, buka `preview-rev.html` dan file SVG di browser untuk memastikan tampilan di berbagai ukuran.

---

## 8. Regenerasi Variansi Web

Jika renderer SVG tersedia (cairosvg, rsvg-convert, Inkscape, atau Chromium), jalankan:

```bash
python3 <skill-dir>/scripts/export_variants.py \
  logo/final/symbol.svg \
  --name zentra-symbol \
  --title "Zentra Vault logo" \
  --mono "#4374E0" \
  --icon-bg "#05070B" \
  --icon-fg "keep" \
  --favicon-source logo/final/symbol-small.svg \
  --web-icons \
  --out-dir logo/dist
```

Ini menghasilkan `favicon.ico`, PNG 16/32/48/192/512, `apple-touch-icon.png`, `maskable-512.png`, `site.webmanifest`, dan `head-snippet.html`.

---

## 9. Kontak & Revisi

Logo ini adalah revisi dari konsep awal (shield + keyhole) yang tidak sesuai dengan spec aplikasi (yang meminta *ikon gelombang minimalis*). Untuk revisi lanjutan, ubah file di `logo/final/` dan regenerasi variansi dengan `export_variants.py`.
