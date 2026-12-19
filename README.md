<p align="center">
  <a href="https://knxxy205.github.io/hermes-home-website/"><img src="docs/cover.png" width="100%" alt="Hermes Home website — Kedip and friends on the night shift" /></a>
</p>

<p align="center">
  <strong>Gimana rasanya punya homeserver di saku?</strong><br />
  Coba terminal, buka berkas, dan ngobrol dengan Hermes lewat simulasi di browser.
</p>

<p align="center">
  <a href="https://knxxy205.github.io/hermes-home-website/"><strong>Buka website</strong></a>　·　<a href="https://knxxy205.github.io/hermes-home-website/en/">English</a>　·　<a href="https://knxxy205.github.io/hermes-home-website/#demo"><strong>Coba demo</strong></a>　·　<a href="https://github.com/knxxy205/Hermes-Home">Aplikasi Android</a>
</p>

## Kenalan sama tim malam

<table>
<tr align="center">
  <td width="25%"><img src="public/image/kedip/server.svg" width="86" alt="" /><br /><strong>Kedip</strong><br /><sub>Seret aku ke mana saja. Ketuk dua kali biar aku pulang.</sub></td>
  <td width="25%"><img src="public/image/kedip/shell.svg" width="86" alt="" /><br /><strong>Terminal</strong><br /><sub>Ketik <code>help</code> buat lihat perintah yang bisa dicoba.</sub></td>
  <td width="25%"><img src="public/image/kedip/folder.svg" width="86" alt="" /><br /><strong>Folder</strong><br /><sub>Buka <code>logs/web.log</code>. Ketemu angka 200?</sub></td>
  <td width="25%"><img src="public/image/kedip/hermes.svg" width="86" alt="" /><br /><strong>Hermes</strong><br /><sub>Tanya sisa ruang disk. Aku siapin perintahnya.</sub></td>
</tr>
</table>

### Satu menit di server demo

1. Buka [demo Hermes](https://knxxy205.github.io/hermes-home-website/#demo) dan pilih **Hermes**. Tanyakan sisa ruang penyimpanan.
2. Pindahkan saran `df -h /` ke terminal. Perintah masuk sebagai draf, jadi kamu bisa memeriksanya dulu.
3. Tekan **Enter**. Di server contoh, 43 GB dari 50 GB masih kosong. Coba `docker ps` untuk melihat dua container contoh.

Semua data dan balasan sudah disiapkan di browser. Demo tidak menghubungi server atau layanan AI, meminta kredensial, maupun menjalankan perintah di perangkat.

Bagian **Yang baru di beta 4** menjelaskan login ChatGPT tanpa API key, server kustom dan 9Router, tes model, serta kontrol Docker dalam dua bahasa. Fitur di sana tersedia di APK, bukan bagian dari simulasi browser.

<p align="center"><a href="https://github.com/knxxy205/Hermes-Home/releases/tag/v1.5.0-beta.4"><strong>Unduh Hermes Home v1.5.0-beta.4 untuk Android 7.0+</strong></a><br /><sub>Sudah memakai beta GitHub sebelumnya? Buka Setelan → Pembaruan aplikasi.</sub></p>

## Jalankan di komputer sendiri

Gunakan npm dan Node.js 22.23.4. Proyek menyertakan Node lokal untuk menyamakan versi saat pengembangan dan build di GitHub Actions.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Buka [Bahasa Indonesia](http://127.0.0.1:4321/hermes-home-website/) atau [English](http://127.0.0.1:4321/hermes-home-website/en/). Kalau port 4321 sedang dipakai, ikuti alamat yang ditampilkan Astro.

### Penghitung unduhan APK

Saat build, [penghitung](src/lib/downloads.mjs) menjumlahkan `download_count` untuk setiap ID aset `.apk` yang selesai diunggah di seluruh rilis publik aplikasi, termasuk beta. Unduhan ulang dan pembaruan bisa ikut terhitung. Ini bukan jumlah pengguna unik atau instalasi.

Kedua bahasa memakai satu hasil yang dimasukkan ke HTML. Browser pengunjung tidak menghubungi API GitHub. [Workflow Pages](.github/workflows/deploy.yml) menjadwalkan build ulang setiap jam pada menit ke-17. Jika GitHub gagal memberi data saat pembaruan terjadwal, halaman terakhir tetap tayang. Build lokal, manual, dan push tetap bisa selesai tanpa menampilkan angka. Jalankan `npm test` untuk menguji penghitung tanpa jaringan.

<details>
<summary><strong>Peta source dan interaksi</strong></summary>

| Bagian | Tempat mengedit |
| --- | --- |
| Bahasa, metadata, dan tautan APK | [Landing.astro](src/components/Landing.astro) dipakai bersama oleh [dua halaman statis](src/pages/). |
| Mockup HP dan galeri | [Phone.astro](src/components/Phone.astro) dan [Features.astro](src/components/Features.astro) menampilkan lima layar Android dengan data contoh dalam bahasa aslinya. |
| Stiker dan scroll | [site.js](src/scripts/site.js) mengatur gerakan, tema, galeri, dan Lenis. Gunakan panah untuk memindahkan stiker dan **Home** untuk mengembalikannya. **Esc** menutup gambar atau menu. |
| Simulasi | [Demo.astro](src/components/Demo.astro) dan [demo.js](src/scripts/demo.js) memuat direktori, perintah, serta jawaban contoh. |
| Ilustrasi dan huruf | [Karakter asli aplikasi](public/image/kedip/) dan [Plus Jakarta Sans](asset/fonts/) dimuat lokal. [Lisensi OFL](public/OFL.txt) ikut dalam build. |

Preferensi gerakan sistem dan tombol di footer bisa menonaktifkan animasi sekaligus Lenis. Scroll sentuh tetap bawaan perangkat. Pilihan tema disimpan di `sessionStorage` selama tab terbuka. Tanpa JavaScript, bahasa, galeri, gambar ukuran penuh, FAQ, dan unduhan tetap tersedia.

</details>

<details>
<summary><strong>Periksa build dan publikasi ke GitHub Pages</strong></summary>

Hentikan server pengembangan dahulu, lalu jalankan pemeriksaan berikut.

```sh
npm audit
npm run build
npm run preview -- --host 127.0.0.1
```

Periksa kedua bahasa, tautan APK, dan seluruh isi `dist/`. CSP produksi memblokir koneksi keluar dari skrip, pengiriman formulir, dan objek tertanam. Simpan hanya aset publik di `public/`. Jauhkan file asli pribadi dari build dan Git.

Minta persetujuan sebelum menerbitkan. Push ke `main` memicu [workflow GitHub Pages](.github/workflows/deploy.yml) yang mengunggah hanya `dist/`.

</details>

<p align="center"><img src="public/image/kedip/house.svg" width="70" alt="" /><br /><sub><a href="https://knxxy205.github.io/hermes-home-website/#fitur">Lihat kelima layar</a>　·　<a href="https://github.com/knxxy205/hermes-home-website/issues">Laporkan masalah website</a></sub></p>
