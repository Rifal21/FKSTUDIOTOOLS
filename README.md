# FKStudio Tools

Kumpulan konverter dan utilitas file yang berjalan **sepenuhnya di browser**. File pengguna tidak diunggah ke server mana pun.

Dibangun dengan SvelteKit 3 + TypeScript, dirilis sebagai situs statis (`adapter-static`), dan dibungkus Tauri 2 sebagai aplikasi desktop Linux. Versi saat ini 0.2.0, riwayat perubahannya ada di [CHANGELOG.md](CHANGELOG.md) dan di halaman `/rilis` (web maupun aplikasi).

## Menjalankan

```bash
npm install
npm run dev          # http://localhost:5173
```

| Perintah            | Fungsi                                                  |
| ------------------- | ------------------------------------------------------- |
| `npm run dev`       | Server development                                      |
| `npm run build`     | Build produksi ke `build/` (situs statis)               |
| `npm run preview`   | Jalankan hasil build di http://localhost:4173           |
| `npm run check`     | Type-check (svelte-check)                               |
| `npm run lint`      | Prettier + ESLint (type-aware)                          |
| `npm test`          | Unit test (Vitest)                                      |
| `npm run changelog` | Buat ulang `CHANGELOG.md` dari `src/lib/changelog.json` |

`predev` dan `prebuild` otomatis menyalin core FFmpeg (~32 MB) ke `static/ffmpeg/` dan mesin ONNX (~15 MB) ke `static/ort/` dari `node_modules` lewat [scripts/copy-assets.mjs](scripts/copy-assets.mjs). Kedua folder itu di-gitignore.

## Daftar tool

| Kategori      | Tool di web                                                                                                                                                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gambar        | Konversi (PNG/JPG/WebP), ubah ukuran, kompres (atur kualitas atau target KB), potong (rasio pas foto), putar dan balik, watermark, metadata EXIF (lihat dan hapus lokasi GPS), hapus latar (PNG transparan atau latar merah, biru, warna lain), OCR (Indonesia + Inggris) |
| PDF           | Gabung, pisah, atur halaman, PDF ↔ gambar, PDF → teks, nomor halaman, watermark, tanda tangan (gambar, ketik, atau unggah)                                                                                                                                                |
| Data & Teks   | CSV/TSV/JSON/YAML/XLSX, rapikan JSON, Markdown → HTML/PDF, bandingkan teks, alat teks                                                                                                                                                                                     |
| Audio & Video | Konversi audio, konversi/kompres video, video → GIF, konversi subtitle (SRT ↔ VTT)                                                                                                                                                                                        |
| Utilitas      | QR generator & reader, Base64, URL encode, hash (MD5/SHA), UUID, warna, satuan                                                                                                                                                                                            |

Kategori Dokumen Office (Word, Excel, PPT ke PDF, konversi dokumen, PDF ke Word) hanya ada di aplikasi desktop. Total 46 tool: 35 di web, ditambah 11 yang khusus desktop.

### Hapus latar gambar

Berjalan di browser dengan [ONNX Runtime Web](https://onnxruntime.ai) (MIT), mesin WASM-nya (~15 MB) di-host sendiri di `static/ort/`. Modelnya tidak ikut paket: diunduh dari Hugging Face saat pertama dipakai, disimpan di Cache API perangkat, dan diperiksa SHA-256-nya sebelum dijalankan. Alamat model dikunci ke revisi commit dan hash-nya ada di [bgremove.ts](src/lib/tools/image/bgremove.ts). Dua pilihan: Cepat (U2-Netp, 4,6 MB, 320 px) dan Teliti (IS-Net general use int8, 46 MB, 1024 px), keduanya Apache-2.0. Model RMBG dan paket yang berlisensi AGPL atau nonkomersial sengaja tidak dipakai karena proyek ini GPL-2.0-or-later. Inferensi jalan di Web Worker (`bgremove.worker.ts`), pra dan pasca pemrosesan murni ada di `bgremove.ts` supaya bisa diuji. CSP aplikasi desktop mengizinkan `huggingface.co` dan `*.hf.co` untuk unduhan model.

## Versi dan changelog

Satu sumber: [src/lib/changelog.json](src/lib/changelog.json). Tiap rilis punya tanggal, judul, ringkasan, dan daftar perubahan bertipe `baru`, `diubah`, `dihapus`, atau `diperbaiki`, dengan lingkup `web`, `desktop`, atau `semua`. Dari sana dibuat halaman `/rilis` (ada di web dan di aplikasi) dan `CHANGELOG.md` (`npm run changelog`). Spec `changelog.spec.ts` memastikan nomor versi di `package.json`, `Cargo.toml`, dan `tauri.conf.json` sama dengan rilis terbaru dan `CHANGELOG.md` tidak basi. Nomor versi tampil di header dan kaki web, serta di panel kiri, bilah status, dan beranda aplikasi (`__APP_VERSION__` diisi Vite dari `package.json`).

Rilis baru: tambahkan entri di paling atas `changelog.json`, naikkan versi di tiga berkas di atas, jalankan `npm run changelog`.

### Rilis otomatis (GitHub Actions)

- `.github/workflows/ci.yml`: pada setiap push ke `main` dan pull request, menjalankan lint, type-check, tes, dan build web.
- `.github/workflows/release.yml`: saat tag `vX.Y.Z` didorong, memeriksa tag sama dengan versi di `package.json`, menjalankan lint dan tes, membangun installer Linux (AppImage, deb, rpm) di Ubuntu 22.04, lalu membuat Release GitHub berisi ketiga file, `SHA256SUMS.txt`, dan catatan rilis yang diambil dari `changelog.json` (`node scripts/changelog-md.mjs --notes vX.Y.Z`) ditambah petunjuk pemasangan dari `.github/release-footer.md`. Bila Release untuk tag itu sudah ada, isinya diperbarui dan file diganti. Bisa juga dijalankan ulang tanpa tag baru lewat tab Actions (Run workflow, isi nama tag).

Alur rilis: tambahkan entri changelog, naikkan versi, `npm run changelog`, commit dan push, lalu `git tag -a vX.Y.Z -m "FKStudio Tools X.Y.Z" && git push origin vX.Y.Z`.

## Aplikasi desktop (Linux)

Cangkang [Tauri 2](https://tauri.app) di `src-tauri/` membungkus situs yang sama dan menambah tool yang tidak bisa jalan di browser. Tata letaknya berbeda dari web: ruang kerja dengan panel kiri (pencarian Ctrl K dan daftar tool per kategori), beranda berisi mulai dari file, tool terakhir dipakai, pintasan, status program, dan perubahan terbaru, serta bilah status di bawah. Tanpa hero promosi dan tanpa bagian privasi. Di bawah 900px panel kiri menjadi menu. Kodenya di `src/lib/desktop/`; `+layout.svelte` memilih antara `AppShell` dan tampilan web berdasarkan `platform.desktop`. Tool khusus desktop menandai dirinya dengan `desktopOnly: true` di registry. Di web ia tampil dengan label "Aplikasi desktop" dan halamannya menjelaskan alasannya, bukan alat yang pura-pura berfungsi.

| Perintah                | Fungsi                                                 |
| ----------------------- | ------------------------------------------------------ |
| `npm run desktop:dev`   | Jalankan aplikasi dengan hot reload                    |
| `npm run desktop:build` | Bangun installer ke `src-tauri/target/release/bundle/` |
| `npm run desktop:test`  | Tes Rust (memakai program sistem yang terpasang)       |

Prasyarat build di Arch: `rust`, `webkit2gtk-4.1`, `gtk3`, `libsoup3`. Di Debian/Ubuntu: `libwebkit2gtk-4.1-dev`, `build-essential`, `libssl-dev`, `librsvg2-dev`.

### Tool desktop memakai program sistem

Tool desktop tidak membawa mesinnya sendiri. Ia memanggil program yang terpasang di komputer pengguna dan memeriksanya dulu, sehingga yang belum terpasang tampil sebagai pesan yang jelas (lengkap dengan nama paketnya), bukan galat samar.

| Tool                          | Program               | Perintah Rust                       |
| ----------------------------- | --------------------- | ----------------------------------- |
| Word, Excel, PPT ke PDF       | LibreOffice           | `documents_to_pdf` (banyak file)    |
| Konversi Dokumen              | LibreOffice           | `document_convert`                  |
| PDF ke Word                   | LibreOffice           | `pdf_to_word`                       |
| Kompres PDF                   | Ghostscript           | `pdf_compress`                      |
| Kunci dan buka kunci PDF      | qpdf                  | `pdf_protect`                       |
| Perbaiki dan optimalkan PDF   | qpdf                  | `pdf_repair`                        |
| PDF ke gambar resolusi tinggi | poppler (`pdftoppm`)  | `pdf_to_images`                     |
| Ekstrak gambar dari PDF       | poppler (`pdfimages`) | `pdf_extract_images`                |
| Konversi Gambar Lengkap       | ImageMagick           | `image_convert`                     |
| Ubah Ukuran Massal            | ImageMagick           | `image_resize`                      |
| Video dan Audio Cepat         | ffmpeg                | `media_convert` (progres dan batal) |

Program yang dipakai tiap tool dicatat di registry (`engines`), sehingga beranda aplikasi bisa menjelaskan tool mana yang terdampak bila sebuah program belum terpasang.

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
src/lib/desktop/              tata letak aplikasi: AppShell, Sidebar, DesktopHome, status program
src/lib/home/WebHome.svelte   beranda web (hero, direktori, privasi)
src/lib/changelog.json        sumber catatan perubahan; halaman src/routes/rilis/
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
