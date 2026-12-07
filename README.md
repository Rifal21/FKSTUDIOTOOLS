# FKStudio Tools

Kumpulan konverter dan utilitas file yang berjalan **sepenuhnya di browser**. File pengguna tidak diunggah ke server mana pun.

Dibangun dengan SvelteKit 3 + TypeScript, dirilis sebagai situs statis (`adapter-static`), dan disiapkan agar nanti bisa dibungkus Tauri untuk Windows dan Linux.

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:5173
```

| Perintah          | Fungsi                                        |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | Server development                            |
| `npm run build`   | Build produksi ke `build/` (situs statis)     |
| `npm run preview` | Jalankan hasil build di http://localhost:4173 |
| `npm run check`   | Type-check (svelte-check)                     |
| `npm run lint`    | Prettier + ESLint (type-aware)                |
| `npm test`        | Unit test (Vitest)                            |

`predev` dan `prebuild` otomatis menyalin core FFmpeg (~32 MB) dari `node_modules` ke `static/ffmpeg/` lewat [scripts/copy-ffmpeg.mjs](scripts/copy-ffmpeg.mjs). Folder itu di-gitignore.

## Daftar tool

| Kategori      | Tool                                                                                  |
| ------------- | ------------------------------------------------------------------------------------- |
| Gambar        | Konversi gambar (PNG/JPG/WebP, resize, kualitas), OCR (Indonesia + Inggris)           |
| PDF           | Gabung, pisah, atur halaman (putar/hapus/urut), PDF ↔ gambar, PDF → teks              |
| Data & Teks   | CSV/TSV/JSON/YAML/XLSX, rapikan JSON, Markdown → HTML/PDF, bandingkan teks, alat teks |
| Audio & Video | Konversi audio, konversi/kompres video, video → GIF, konversi subtitle (SRT ↔ VTT)    |
| Utilitas      | QR generator & reader, Base64, URL encode, hash (MD5/SHA), UUID, warna, satuan        |

## Aplikasi desktop (Linux)

Cangkang [Tauri 2](https://tauri.app) di `src-tauri/` membungkus situs yang sama dan menambah tool yang tidak bisa jalan di browser. Tool khusus desktop menandai dirinya dengan `desktopOnly: true` di registry. Di web ia tampil dengan label "Aplikasi desktop" dan halamannya menjelaskan alasannya, bukan alat yang pura-pura berfungsi.

| Perintah                | Fungsi                                                 |
| ----------------------- | ------------------------------------------------------ |
| `npm run desktop:dev`   | Jalankan aplikasi dengan hot reload                    |
| `npm run desktop:build` | Bangun installer ke `src-tauri/target/release/bundle/` |
| `npm run desktop:test`  | Tes Rust (memakai program sistem yang terpasang)       |

Prasyarat build di Arch: `rust`, `webkit2gtk-4.1`, `gtk3`, `libsoup3`. Di Debian/Ubuntu: `libwebkit2gtk-4.1-dev`, `build-essential`, `libssl-dev`, `librsvg2-dev`.

### Tool desktop memakai program sistem

Tool desktop tidak membawa mesinnya sendiri. Ia memanggil program yang terpasang di komputer pengguna dan memeriksanya dulu, sehingga yang belum terpasang tampil sebagai pesan yang jelas (lengkap dengan nama paketnya), bukan galat samar.

| Tool                          | Program              | Perintah Rust                       |
| ----------------------------- | -------------------- | ----------------------------------- |
| Word, Excel, PPT ke PDF       | LibreOffice          | `document_convert` (tujuan PDF)     |
| Konversi Dokumen              | LibreOffice          | `document_convert`                  |
| PDF ke Word                   | LibreOffice          | `pdf_to_word`                       |
| Kompres PDF                   | Ghostscript          | `pdf_compress`                      |
| Kunci dan buka kunci PDF      | qpdf                 | `pdf_protect`                       |
| PDF ke gambar resolusi tinggi | poppler (`pdftoppm`) | `pdf_to_images`                     |
| Konversi Gambar Lengkap       | ImageMagick          | `image_convert`                     |
| Video dan Audio Cepat         | ffmpeg               | `media_convert` (progres dan batal) |

Proses panjang melaporkan kemajuan lewat event `job-progress` dan bisa dihentikan dengan perintah `cancel_job`.

Paket `.deb` dan `.rpm` mencantumkan program itu sebagai paket yang disarankan (`recommends`). AppImage tidak bisa membawanya, jadi pengguna AppImage memasangnya sendiri.

Menambah tool desktop: tambahkan program di `src-tauri/src/engines.rs`, perintah di `src-tauri/src/tools/` (validasi jalur, jalankan lewat `proc::run` dengan batas waktu, tulis tes), daftarkan di `lib.rs`, lalu buat komponen berbasis `NativeJob.svelte` dan daftarkan di registry dengan `desktopOnly` dan `desktopReason`.

Catatan teknis:

- Jendela memakai `dragDropEnabled: false` supaya seret-lepas HTML tetap bekerja untuk tool web. Tool desktop memilih file lewat dialog sistem karena butuh jalur file, bukan isi file di memori.
- Di AppImage, `LD_LIBRARY_PATH` dibuang saat memanggil program sistem agar tidak memakai pustaka milik aplikasi.
- Hasil tidak boleh menimpa file asal, dan ditulis ke folder sementara dulu sebelum disalin ke tujuan.

## Struktur

```
src/lib/tools/registry.ts     daftar semua tool (metadata + loader komponen)
src/lib/tools/<kategori>/     logika murni (*.ts, ada *.spec.ts) + komponen UI (*.svelte)
src/lib/components/           DropZone, ResultList, FileOrderList, MediaPanel, ...
src/lib/engines/ffmpeg.ts     pemuat FFmpeg WASM (singleton, bisa dibatalkan)
src/routes/tools/[slug]/      satu halaman statis per tool (SEO)
```

### Menambah tool baru

1. Tulis logika murni di `src/lib/tools/<kategori>/foo.ts` beserta tes `foo.spec.ts`.
2. Buat komponen `FooTool.svelte` di folder yang sama. Pakai kelas global di `src/app.css` (`.fields`, `.field`, `.actions`, `.list`, `.seg`, `.btn`) agar tampilannya seragam.
3. Daftarkan di `registry.ts` dengan `load: () => import('./<kategori>/FooTool.svelte')`.

Halaman `/tools/foo` dan entri di beranda terbentuk otomatis.

## Catatan teknis

- **Impor `#lib/...`**, bukan `$lib`: SvelteKit 3 menghapus `$lib`. File TypeScript diimpor dengan ekstensi `.js` (`#lib/utils/file.js`). Modul environment bernama `$app/env`.
- **Library berat (pdf.js, FFmpeg, Tesseract, SheetJS, qrcode, jsQR) selalu di-`import()` dinamis** di dalam handler, supaya tidak ikut proses prerender di Node dan tidak membengkakkan bundle awal.
- **OCR** mengunduh data bahasa (beberapa MB) dari CDN saat pertama dipakai. Gambar tetap diproses lokal.
- **Tidak didukung di browser:** konversi dokumen Office, kunci PDF, HEIC/AVIF dan video besar (butuh program native). Semuanya tersedia di versi desktop. Hapus background masih belum ada di keduanya.
- **Lisensi, penting sebelum dipublikasikan:** `@ffmpeg/core` berlisensi **GPL-2.0-or-later** (menyertakan x264). Menyajikan `static/ffmpeg/ffmpeg-core.wasm` kepada pengunjung dan mengemasnya di installer berarti mendistribusikan biner GPL, jadi sumbernya harus ditawarkan (tautan ke repo `ffmpegwasm/ffmpeg.wasm` dan halaman lisensi di situs). Alternatif: ganti dengan build LGPL tanpa x264 (kehilangan H.264). Library lain permisif: pdf.js, tesseract.js, jsQR, SheetJS (Apache-2.0, dipasang dari CDN resmi SheetJS karena versi npm usang), qrcode, pdf-lib, `@ffmpeg/ffmpeg` (MIT), DOMPurify (MPL-2.0 atau Apache-2.0).
