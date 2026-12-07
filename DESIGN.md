# Desain FKStudio Tools

Arah visual dan alasannya. Token asli ada di [src/app.css](src/app.css).

## Identitas

Situs ini tentang mengubah satu format file menjadi format lain. Motif utamanya adalah **chip format** (`.png` menjadi `.webp`): kotak berisi nama format yang berganti isi saat disentuh. Chip muncul di hero, di setiap tile, dan di judul halaman tool, lalu berpindah dari tile ke judul lewat View Transitions saat halaman dibuka.

Warna dasar: langit cerah dan matahari. Pengguna meminta warna yang lebih ceria, jadi latar memakai biru langit, bukan krem atau putih steril.

## Palet

| Peran         | Terang    | Gelap     | Dipakai untuk                                          |
| ------------- | --------- | --------- | ------------------------------------------------------ |
| Latar         | `#e2f3ff` | `#0a1a2e` | Dasar halaman                                          |
| Permukaan     | `#ffffff` | `#11263f` | Panel dan kartu                                        |
| Teks / ink    | `#0c2038` | `#eaf4ff` | Teks, chip gambar dan data                             |
| Teks sekunder | `#456179` | `#a4bbd3` | Keterangan                                             |
| Azure         | `#1b5cf2` | `#1b5cf2` | Chip PDF, fokus, tautan (`--link` lebih gelap/terang)  |
| Matahari      | `#ffc61a` | `#ffc61a` | Tombol utama, cakram hero, logo, nomor langkah privasi |
| Pita privasi  | `#0c2038` | `#061424` | Satu bagian gelap di bawah beranda                     |

Kuning hanya muncul di aksi utama dan satu momen hero. Setiap pasangan teks/latar sudah dihitung dengan pemeriksa kontras (semua lulus AA, terendah 5,44:1 untuk teks, 4,79:1 untuk cincin fokus, 4,05:1 untuk garis tepi kontrol).

## Huruf

Satu keluarga: **Plus Jakarta Sans** (variabel, OFL), dipasang lokal lewat `@fontsource-variable`. Alasannya: karakter geometris yang ramah untuk judul besar dengan jarak huruf rapat, tetap terbaca di ukuran kecil, dan mendukung diakritik bahasa Indonesia dengan baik. Tidak ada huruf kedua. Mono hanya untuk keluaran teknis (hash, JSON).

## Bentuk

Radius mengikuti hierarki, bukan satu nilai untuk semua: kolom isian 10px, tombol 12px, panel 18px, bidang besar 28px. Tombol utama "menekan": dasar kuning dengan tepi bawah lebih gelap yang turun saat ditekan. Bayangan hanya untuk tile yang terangkat saat disentuh.

## Tata letak

Susunan tile berbeda per kategori karena isinya berbeda:

- Gambar (2 tool): dua tile besar berlatar matahari.
- PDF (6): grid tiga kolom.
- Data dan Teks (5): baris panjang dengan chip di kiri.
- Audio dan Video (4): blok dua kolom berlatar biru langit.
- Utilitas (8): grid rapat tanpa deskripsi terlihat.

Rel kategori di kiri (di bawah 1000px menjadi baris yang bisa digeser) menandai bagian yang sedang dibaca.

## Gerak

- Satu urutan orkestrasi saat beranda dimuat: kata judul naik dari balik topeng, cakram matahari terbit, chip mendarat satu per satu.
- Gerak yang menjawab aksi pengguna: chip berganti saat disentuh, tile terangkat, daftar file bergeser dan muncul dengan pegas, hasil konversi muncul bergiliran, ikon tema berubah dari matahari menjadi bulan.
- Tile direktori muncul bergiliran sekali saat masuk layar. Tidak ada gerak berulang tanpa akhir kecuali peragaan chip di hero, yang berhenti setelah 6 putaran dan saat tab tersembunyi.
- `prefers-reduced-motion`: semua animasi dan transisi dipadatkan jadi nyaris nol di CSS, dan JS (`prefersReducedMotion()`) melewati View Transition dan peragaan hero.

## Dial

ENERGY 4 (cerah, bergerak, tetap fungsional), RHYTHM 4 (bagian beranda berbeda susunan), MOTION 3 (satu urutan hero, sisanya jawaban atas aksi).

## Hal yang sengaja tidak dipakai

Gradien biru-ungu, bayangan lembut di semua kartu, glow, lencana "AI", badge di atas judul, ikon pustaka generik, testimoni atau logo pelanggan (belum ada), grid latar, emoji di UI.
