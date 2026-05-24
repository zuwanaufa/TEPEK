const fs = require('fs');
let code = fs.readFileSync('js/app.js', 'utf8');

const i18n_code = `
const translations = {
    en: {
        appTitle: 'Tepek - Offline PDF Utility',
        openFile: 'Open File',
        mergeFile: 'Merge File',
        addStamp: 'Add Stamp',
        addText: 'Add Text',
        savePdf: 'Save PDF',
        about: 'About',
        pageArrangement: 'Page Layout',
        gallery: 'Asset Gallery',
        uploadBtn: 'Add',
        emptyGallery: 'No stamps saved.',
        welcomeTitle: 'Tepek PDF Editor',
        welcomeDesc: 'Drag and drop your PDF file here, or click "Open File" to start.',
        secureBadge: '🔒 100% Secure & Offline',
        readyStatus: 'Ready to open PDF file.',
        fileLbl: 'File:',
        pagesLbl: 'Pages:',
        fileNone: 'None',
        pagesZero: '0',
        aboutDesc1: 'A modern offline PDF editing utility.',
        aboutDesc2: 'Designed specifically for local use without any server dependencies.',
        alertPdfOnly: 'Please upload PDF format only.',
        alertOpenFirst: 'Please open a PDF document first.',
        alertMaxFiles: 'Maximum 10 files allowed.',
        statusMerging: 'Merging files...',
        statusMerged: 'Successfully merged!',
        statusExporting: 'Exporting PDF...',
        statusExportSuccess: 'PDF successfully saved!',
        statusExportFail: 'Failed to export PDF.',
        pageIndicator: 'Page: {n} / {t}',
        pagesCount: 'Pages: {n}',
        promptDelete: 'Delete this page?'
    },
    ms: {
        appTitle: 'Tepek - Utiliti PDF Luar Talian',
        openFile: 'Buka Fail',
        mergeFile: 'Gabung Fail',
        addStamp: 'Tepek Cop',
        addText: 'Tulis Teks',
        savePdf: 'Simpan PDF',
        about: 'Tentang',
        pageArrangement: 'Susunan Muka Surat',
        gallery: 'Galeri Aset',
        uploadBtn: 'Tambah',
        emptyGallery: 'Tiada cop disimpan.',
        welcomeTitle: 'Tepek PDF Editor',
        welcomeDesc: 'Seret dan lepas fail PDF anda di sini, atau klik "Buka Fail" untuk bermula.',
        secureBadge: '🔒 100% Selamat & Luar Talian',
        readyStatus: 'Sedia untuk membuka fail PDF.',
        fileLbl: 'Fail:',
        pagesLbl: 'Muka Surat:',
        fileNone: 'Tiada',
        pagesZero: '0',
        aboutDesc1: 'Sebuah utiliti penyuntingan fail PDF luar talian moden.',
        aboutDesc2: 'Direka khas untuk kegunaan lokal tanpa sebarang pergantungan pelayan.',
        alertPdfOnly: 'Sila muat naik format PDF sahaja.',
        alertOpenFirst: 'Sila buka dokumen PDF terlebih dahulu.',
        alertMaxFiles: 'Maksimum 10 fail dibenarkan.',
        statusMerging: 'Sedang menggabungkan fail...',
        statusMerged: 'Berjaya digabungkan!',
        statusExporting: 'Mengeksport PDF...',
        statusExportSuccess: 'Fail berjaya disimpan!',
        statusExportFail: 'Gagal mengeksport fail.',
        pageIndicator: 'Halaman: {n} / {t}',
        pagesCount: 'Muka Surat: {n}',
        promptDelete: 'Padam halaman ini?'
    }
};

let currentLang = localStorage.getItem('tepekLang') || 'ms';

function t(key, replacements = {}) {
    let str = translations[currentLang][key] || key;
    for (const [k, v] of Object.entries(replacements)) {
        str = str.replace('{'+k+'}', v);
    }
    return str;
}

window.toggleLanguage = function() {
    currentLang = currentLang === 'ms' ? 'en' : 'ms';
    localStorage.setItem('tepekLang', currentLang);
    applyTranslations();
    const btnLang = document.getElementById('btn-lang-toggle');
    if (btnLang) btnLang.innerText = currentLang === 'ms' ? '🌐 EN' : '🌐 MS';
    
    // Manual DOM updates for status bar if needed
    const statusMsg = document.getElementById('status-message');
    if (statusMsg && statusMsg.innerText.includes('edia untuk') || statusMsg.innerText.includes('eady to')) {
        statusMsg.innerText = t('readyStatus');
    }
};

function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[currentLang][key]) {
            el.innerHTML = translations[currentLang][key];
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    const btnLang = document.getElementById('btn-lang-toggle');
    if (btnLang) btnLang.innerText = currentLang === 'ms' ? '🌐 EN' : '🌐 MS';
    applyTranslations();
});
`;

// Only inject if not already injected
if (!code.includes('const translations = {')) {
    code = i18n_code + '\n' + code;
}

// Optional chaining for addEventListener
code = code.replace(/([a-zA-Z0-9_]+)\.addEventListener\(/g, 'if ($1) $1.addEventListener(');

// Replace strict template literals that break i18n
code = code.replace(/`Halaman: \$\{currentPageNum\} \/ \$\{pagesState\.length\}`/g, 't("pageIndicator", {n: currentPageNum, t: pagesState.length})');
code = code.replace(/`Muka Surat: \$\{pagesState\.length\}`/g, 't("pagesCount", {n: pagesState.length})');
code = code.replace(/"Sedia untuk membuka fail PDF\."/g, 't("readyStatus")');
code = code.replace(/"Sila muat naik format PDF sahaja\."/g, 't("alertPdfOnly")');
code = code.replace(/"Gagal mengeksport fail\."/g, 't("statusExportFail")');
code = code.replace(/"Fail berjaya disimpan!"/g, 't("statusExportSuccess")');
code = code.replace(/"Sila buka dokumen PDF terlebih dahulu sebelum menambah cop\."/g, 't("alertOpenFirst")');
code = code.replace(/confirm\("Adakah anda pasti untuk memadam halaman ini\?"\)/g, 'confirm(t("promptDelete"))');

fs.writeFileSync('js/app.js', code, 'utf8');
console.log('App.js patched successfully!');
