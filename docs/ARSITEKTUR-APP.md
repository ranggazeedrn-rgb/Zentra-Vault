Bertindaklah sebagai Senior Full-Stack & Security Engineer. Buatkan struktur proyek dan kode fondasi untuk membangun web app "API Key & Secrets Manager" dengan keamanan tinggi (mirip seperti Doppler/Infisical versi sederhana).

### 1. Tech Stack & Arsitektur
- **Framework:** Next.js (App Router, TypeScript)
- **Styling & UI:** Tailwind CSS + Shadcn/UI (tema dark mode, clean, minimalis)
- **Database:** PostgreSQL dengan Drizzle ORM
- **Autentikasi:** Better-Auth (lengkap dengan dukungan Two-Factor Authentication / 2FA)
- **Keamanan & Enkripsi:** Node.js native `crypto` menggunakan algoritma **AES-256-GCM** dengan konsep Envelope Encryption (menggunakan `MASTER_ENCRYPTION_KEY` dari environment variable untuk mengenkripsi/mendekripsi secret di sisi server).

### 2. Fitur Utama yang Harus Dibangun
1. **Project & Environment Management:** Pengguna dapat membuat Project (misal: "Web App A") dan memisahkan API key berdasarkan Environment (`Development`, `Staging`, `Production`).
2. **Secure Secrets CRUD:**
   - Menambah, melihat (dengan tombol *Reveal/Hide* dan *Copy to Clipboard*), mengedit, dan menghapus API key.
   - Nilai API key **wajib** dienkripsi sebelum masuk ke database dan hanya didekripsi di Server Action saat pengguna secara eksplisit meminta untuk melihatnya.
   - Simpan `iv` (Initialization Vector) dan `authTag` bersama data terenkripsi.
3. **Audit Logs:** Mencatat setiap aktivitas sensitif (membuat, melihat/reveal, mengubah, menghapus secret) beserta user ID, timestamp, dan action type.
4. **Export `.env`:** Fitur untuk mengunduh seluruh key dalam satu environment menjadi file `.env`.

### 3. Instruksi Pengerjaan (Langkah demi Langkah)
Tolong buatkan secara berurutan dan lengkap:
1. **Struktur Folder Proyek** yang bersih dan terorganisir.
2. **Skema Database (`schema.ts`)** menggunakan Drizzle ORM untuk tabel: `users`, `projects`, `secrets`, dan `audit_logs`.
3. **Modul Enkripsi (`lib/encryption.ts`)** menggunakan `node:crypto` (AES-256-GCM) yang aman dari *timing attacks* dan menyertakan fungsi `encryptSecret()` serta `decryptSecret()`.
4. **Server Actions (`actions/secrets.ts`)** untuk proses CRUD secrets dan pencatatan otomatis ke `audit_logs` (pastikan validasi input menggunakan Zod).
5. **Komponen UI Utama (`components/secret-list.tsx`)** menggunakan React, Tailwind, dan Shadcn/UI yang menampilkan daftar key dengan nilai tersensor (`••••••••••••`), tombol *Reveal* (memanggil server action), dan tombol *Copy*.

Pastikan tidak ada kunci rahasia atau proses dekripsi yang bocor ke sisi Client Component, serta terapkan praktik keamanan terbaik (validasi sesi di setiap Server Action, parameterized queries, dan sanitasi input).
