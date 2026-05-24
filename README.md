# Tepek (Offline PDF Stamper)

Tepek adalah utiliti PDF moden yang dibina khas bagi menguruskan tugas-tugas menyunting, menampal teks, cop, lukisan, dan menggabungkan fail PDF. Ia dicipta untuk beroperasi secara **100% Offline (Luar Talian)** bagi memenuhi piawaian *security firewall* tanpa bersandar pada sebarang pelayan awan luaran (CDN).

## ✨ Ciri-Ciri Utama
- 🚫 **100% Offline & Privasi Terjamin:** Semua fail diproses sepenuhnya pada komputer anda tanpa memuat naik walau 1 bait data ke internet.
- 🗂️ **Susun Atur & Gabung:** Membolehkan gabungan berbilang fail PDF dan penyusunan muka surat *(drag & drop)* yang efisien.
- 🖌️ **Peralatan "Stamper" Pelbagai Guna:** Sokongan Teks, Bentuk *(Shapes/Whiteout)*, Nota Lekat, Pensel, Pemadam Tangan, berserta fungsi menampal Cop/Logo secara pantas.
- ↩️ **Undo & Redo:** Keupayaan menjejak ralat dengan keupayaan 50 memori langkah *undo/redo* menggunakan `Ctrl+Z` / `Ctrl+Y`.
- 🌐 **Sokongan Dwibahasa:** Pilihan antara Bahasa Melayu dan Bahasa Inggeris di mana-mana waktu.

## 📥 Pemasangan (Bagi Pengguna Akhir)

Sila ke tab **[Releases](../../releases)** dan muat turun installer rasmi `Tepek Setup.exe` untuk sistem pengendalian Windows 64-bit anda.

1. Muat turun `Tepek Setup.exe`
2. Pasang (Install) aplikasi pada PC.
3. Buka ikon "Tepek" pada Desktop anda untuk mula digunakan!

## 💻 Panduan Pembangunan (Bagi Pembangun)

Aplikasi ini menggunakan teknologi web (HTML/JS/CSS) yang dihubungkan melalui platform **Electron** bagi menyokong kompilasi kepada fail Windows asal (.exe).

### Prasyarat
- [Node.js](https://nodejs.org/en/) (Versi LTS terbaru)
- `npm` terpasang

### Arahan Build Tempatan
1. *Clone* repositori ini:
```bash
git clone https://github.com/username/tepek.git
cd tepek
```
2. Pasang semua tanggungan (*dependencies*):
```bash
npm install
```
3. Uji perisian secara setempat *(Development Mode)*:
```bash
npm start
```
4. **Bina (*Build*) Installer Windows 64-bit:**
```bash
npm run build
```
Selepas berjaya, installer akan dijana di dalam folder `dist/` sebagai `Tepek Setup X.Y.Z.exe`.

## 📜 Lesen
Projek ini dibangunkan dan direka cipta di bawah lesen ISC. Sila rujuk fail polisi sebelum membatalkan keaslian kod.
