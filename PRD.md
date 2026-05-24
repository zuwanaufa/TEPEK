# Product Requirements Document (PRD)
**Project Name:** Tepek (Offline PDF Stamper)
**Version:** 1.0.0
**Target Platform:** Windows 64-bit Desktop

## 1. Visi & Objektif
**Tepek** ialah utiliti penyuntingan dan penampalan PDF luar talian sepenuhnya (*100% offline*). Ia direka khas untuk organisasi atau syarikat yang memerlukan persekitaran kerja yang mesra firewall tanpa sandaran CDN luaran, menjamin privasi dokumen yang tinggi.

## 2. Senarai Ciri-Ciri Utama
### 2.1 Pengurusan PDF Berprestasi Tinggi
- **Pemuatan Berbilang Fail (Merge):** Boleh memilih dan menggabungkan lebih daripada 1 fail PDF secara berurutan.
- **Navigasi Tersusun:** Paparan panel sisi (*sidebar*) berserta "thumbnail" untuk menavigasi, dan menyusun semula muka surat menggunakan ciri "Drag & Drop".
- **Hapus Halaman:** Memadam muka surat spesifik terus daripada dokumen.

### 2.2 Alat Penampalan (Stamper) & Lukisan Bebas
- **Teks Bersifat Kaya:** Memasukkan teks dengan pilihan ketebalan (*bold*), condong (*italic*), saiz font, jajaran (*alignment*), dan warna.
- **Bentuk (Shapes):** Menyediakan bentuk asas seperti Kotak (*Rectangle*), Garis Lurus (*Whiteout*). Keupayaan mengubah saiz garisan luar (*stroke*), warna latar, warna *stroke* dan tahap kelegapan (*opacity*).
- **Lukisan Bebas:** Sokongan lukisan tangan melalui mod "Pensel" (*Pencil*) dan mod "Pemadam" (*Eraser*).
- **Nota Lekat:** Mod menambah nota kuning yang mudah dikenal pasti.
- **Galeri Cop (Stamp):** Boleh memuat naik gambar/cop dalam format PNG/JPG, menyimpannya secara automatik di storan pelayar, dan menampalnya pada dokumen berulang kali.

### 2.3 Sistem *Undo* & *Redo* (Langkah Jejak Memori)
- Sistem pemulihan kesilapan yang berkesan (sehingga 50 langkah memori serentak) tanpa memberi beban kepada penggunaan RAM secara mendadak.
- Disertakan dengan *shortcuts*: `Ctrl+Z` (Undur) & `Ctrl+Y` / `Ctrl+Shift+Z` (Maju).

### 2.4 Antaramuka Mesra Pengguna
- **Dwibahasa Penuh:** Pilihan penukaran bahasa antara Bahasa Melayu (Lalai) dan Bahasa Inggeris pada bila-bila masa.
- **Responsif:** Antaramuka dinamik dengan keupayaan *Zoom In/Out* bagi memaparkan dokumen besar/kecil tanpa merosakkan kualiti susunan.
- **Kitaran Hayat "Drag, Resize, Rotate":** Elemen bebas diubah orientasi sehingga 360 darjah.

## 3. Keperluan Teknikal & Seni Bina
- **Sistem *Offline*:** Fail inter muka dibungkus sepenuhnya secara lokal. Fon web Google (`Inter`) diturunkan menjadi fail lokal supaya melepasi *firewall* syarikat.
- **Pembungkus (Wrapper):** Menggunakan `Electron` untuk menjalankan aplikasi HTML/JS tulen dalam kotak tetingkap asli Windows (*Native Windows App*).
- **Pustaka (*Libraries*):** 
  - `pdf.js` untuk merender paparan muka surat (visual).
  - `pdf-lib` untuk "membakar" elemen baharu ke dalam kanvas PDF baharu.

## 4. Polisi Privasi & Keselamatan
- **Sifar Rangkaian (Zero Network):** Tiada pemprosesan atau pemindahan data (*telemetry*) dihantar ke internet.
- **Kebergantungan Domestik:** Kesemua modul pihak ketiga dibawa bersama (*bundled*) di dalam saiz pengedaran asal.