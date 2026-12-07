# Perubahan

Catatan perubahan FKStudio Tools. Berkas ini dibuat otomatis dari `src/lib/changelog.json`; ubah sumbernya, lalu jalankan `npm run changelog`.

## 0.3.0 (2026-12-07)

**Hapus latar gambar.** Tool baru untuk membuang latar belakang foto langsung di perangkat, tanpa mengunggah gambar.

### Baru

- Web dan desktop: Hapus Latar Gambar: ubah foto jadi PNG transparan atau ganti latarnya dengan putih, merah, biru (latar pas foto), atau warna pilihan sendiri. Ada dua pilihan ketelitian, Cepat (unduhan 4,6 MB) dan Teliti (46 MB, tepi rambut dan bulu lebih rapi).
- Web dan desktop: Berkas model diunduh sekali saat tool pertama dipakai, lalu tersimpan di perangkat dan bisa dipakai tanpa internet. Setiap berkas diperiksa keasliannya dengan SHA-256 sebelum dijalankan. Gambarmu tidak pernah diunggah.

### Diubah

- Desktop: Aplikasi desktop kini boleh mengunduh model dari huggingface.co. Hanya alamat itu yang ditambahkan ke daftar situs yang diizinkan.

## 0.2.2 (2026-12-07)

**Rilis otomatis di GitHub.** Perbaikan pada proses pembuatan installer otomatis, tanpa perubahan fitur di web maupun aplikasi dibanding 0.2.1.

### Diperbaiki

- Web dan desktop: Installer Linux (AppImage, deb, rpm) kini bisa dibangun dan diterbitkan otomatis di GitHub dari checkout bersih. Sebelumnya proses itu gagal di tahap pengecekan karena berkas FFmpeg belum tersalin.

## 0.2.1 (2026-12-07)

**Menu berikon dan hak cipta.** Setiap menu kini punya ikon di samping namanya, dan hak cipta FKStudio IT Solution tampil di web dan aplikasi.

### Baru

- Web dan desktop: Hak cipta FKStudio IT Solution dengan tautan ke fkstudio.id, di kaki halaman web dan di bawah panel kiri aplikasi.
- Desktop: Tautan ke situs luar dibuka di browser bawaan sistem, bukan di dalam jendela aplikasi.

### Diubah

- Web dan desktop: Menu memakai ikon di samping nama: daftar tool dan kategori di panel kiri aplikasi, pintasan di beranda aplikasi, serta menu atas, kaki halaman, dan daftar kategori di beranda web. Nama menu tetap tertulis supaya jelas dan terbaca pembaca layar.

## 0.2.0 (2026-12-07)

**Lebih banyak tool gambar dan PDF, tampilan aplikasi sendiri.** Sembilan tool web baru untuk gambar dan PDF, tiga tool desktop baru, dan aplikasi desktop dengan tata letak ruang kerja yang terpisah dari web.

### Baru

- Web dan desktop: Halaman Perubahan dan nomor versi. Web menampilkannya di header dan kaki halaman, aplikasi desktop di panel kiri, bilah status, dan beranda.
- Web: Enam tool gambar: Ubah Ukuran (piksel, persen, atau kotak, dengan batas ukuran file), Kompres Gambar (target ukuran dalam KB), Potong Gambar (termasuk rasio pas foto 2x3, 3x4, dan 4x6), Putar dan Balik, Watermark Gambar, dan Metadata EXIF (lihat lokasi GPS lalu hapus tanpa mengubah piksel).
- Web: Tiga tool PDF: Nomor Halaman (beberapa format, halaman terputar ikut benar), Watermark PDF, dan Tanda Tangan PDF (gambar, ketik, atau unggah, lalu geser ke posisi yang diinginkan).
- Desktop: Tiga tool desktop: Ubah Ukuran Massal (ImageMagick), Ekstrak Gambar dari PDF (poppler), dan Perbaiki dan Optimalkan PDF (qpdf).

### Diubah

- Desktop: Word, Excel, PPT ke PDF kini bisa banyak file sekaligus dan hasilnya disimpan ke satu folder. Sebelumnya hanya satu file dengan dialog simpan.
- Desktop: Tampilan aplikasi punya tata letak sendiri: panel kiri berisi pencarian (Ctrl K) dan daftar tool per kategori, beranda berisi file, tool terakhir dipakai, status program, dan perubahan terbaru, serta bilah status di bawah. Di layar sempit panel kiri menjadi menu.
- Web dan desktop: Kategori PDF dan Dokumen dipecah menjadi PDF dan Dokumen Office. Kategori gambar ditata ulang untuk tool yang bertambah.

### Dihapus

- Desktop: Hero promosi dan bagian penjelasan privasi tidak lagi tampil di aplikasi desktop. Keduanya tetap ada di web.

### Diperbaiki

- Desktop: Aplikasi tidak lagi menutup sendiri saat berpindah halaman lewat tautan di dalam aplikasi, misalnya dari hasil pencarian atau dari pilihan tool setelah memilih file.

## 0.1.0 (2026-12-07)

**Rilis pertama: situs web dan aplikasi desktop Linux.** Versi pertama yang diberi nomor. Situs web dengan tool yang berjalan di browser, dan aplikasi desktop Linux dengan tool yang memakai program di komputer.

### Baru

- Web: 25 tool yang berjalan sepenuhnya di browser: konversi gambar dan OCR, gabung, pisah, dan atur halaman PDF, konversi data, Markdown, audio, video, subtitle, QR code, hash, dan utilitas lain. File tidak diunggah ke server.
- Desktop: Aplikasi desktop Linux dalam bentuk AppImage, deb, dan rpm.
- Desktop: Delapan tool desktop yang memakai program sistem: Word, Excel, PPT ke PDF, Konversi Dokumen, PDF ke Word, Kompres PDF, Kunci dan Buka Kunci PDF, PDF ke Gambar Resolusi Tinggi, Konversi Gambar Lengkap, serta Video dan Audio Cepat.
- Desktop: Proses panjang menampilkan progres dan bisa dibatalkan. Program yang belum terpasang dijelaskan lengkap dengan nama paketnya.
- Web dan desktop: Tema terang dan gelap, serta pencarian tool di beranda.
