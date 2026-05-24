export const translations = {
    en: {
        appTitle: 'Tepek - Offline PDF Stamper',
        openFile: 'Open File',
        mergeFile: 'Merge File',
        undo: 'Undo',
        redo: 'Redo',
        currentStamp: 'Current Stamp',
        addText: 'Add Text',
        addWhiteout: 'Whiteout',
        addPencil: 'Pencil',
        addEraser: 'Eraser',
        addRectangle: 'Rectangle',
        addStickynote: 'Sticky Note',
        savePdf: 'Save PDF',
        about: 'About',
        pageArrangement: 'Page Layout',
        gallery: 'Asset Gallery',
        shapeProperties: 'Shape Properties',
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
        aboutDesc1: 'A fast and lightweight offline PDF stamper utility.',
        aboutDesc2: 'Tepek is designed specifically to add notes, text, stamps, and drawings onto a PDF, before permanently "baking" them into the graphics layer for compatible viewing on any device.',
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
        promptDelete: 'Delete this page?',
        pagesTab: 'Pages',
        galleryTab: 'Asset Gallery',
        propertiesTab: 'Properties',
        closePanel: 'Close Panel',
        prevPage: 'Previous Page',
        nextPage: 'Next Page',
        zoomOut: 'Zoom Out',
        zoomIn: 'Zoom In'
    },
    ms: {
        appTitle: 'Tepek - Penampal PDF Luar Talian',
        openFile: 'Buka Fail',
        mergeFile: 'Gabung Fail',
        undo: 'Undur (Undo)',
        redo: 'Maju (Redo)',
        currentStamp: 'Cop Semasa',
        addText: 'Teks',
        addWhiteout: 'Padam Lurus',
        addPencil: 'Pensel',
        addEraser: 'Pemadam Tangan',
        addRectangle: 'Kotak (Rectangle)',
        addStickynote: 'Nota Lekat',
        savePdf: 'Simpan PDF',
        about: 'Tentang',
        pageArrangement: 'Susunan Muka Surat',
        gallery: 'Galeri Aset',
        shapeProperties: 'Sifat Bentuk',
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
        aboutDesc1: 'Sebuah utiliti penampal <i>(stamper)</i> fail PDF luar talian yang pantas dan ringan.',
        aboutDesc2: 'Tepek direka khusus untuk menambah nota, teks, cop dan lukisan di atas PDF, sebelum "dibakar" secara kekal ke dalam lapisan grafik untuk paparan serasi di mana-mana peranti.',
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
        promptDelete: 'Padam halaman ini?',
        pagesTab: 'Muka Surat',
        galleryTab: 'Galeri Aset',
        propertiesTab: 'Sifat Bentuk',
        closePanel: 'Tutup Panel',
        prevPage: 'Halaman Sebelumnya',
        nextPage: 'Halaman Seterusnya',
        zoomOut: 'Zum Keluar',
        zoomIn: 'Zum Masuk'
    }
};

export let currentLang = localStorage.getItem('tepekLang') || 'ms';

export function t(key, replacements = {}) {
    let str = translations[currentLang][key] || key;
    for (const [k, v] of Object.entries(replacements)) {
        str = str.replace('{'+k+'}', v);
    }
    return str;
}

export function applyTranslations() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[currentLang][key]) {
            el.innerHTML = translations[currentLang][key];
        }
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
        const key = el.getAttribute('data-i18n-title');
        if (translations[currentLang][key]) {
            el.title = translations[currentLang][key];
        }
    });
}

export function toggleLanguage(btnLangId, statusMsgId) {
    currentLang = currentLang === 'ms' ? 'en' : 'ms';
    localStorage.setItem('tepekLang', currentLang);
    applyTranslations();
    
    const btnLang = document.getElementById(btnLangId);
    if (btnLang) btnLang.innerText = currentLang === 'ms' ? '🌐 EN' : '🌐 MS';
    
    const statusMsg = document.getElementById(statusMsgId);
    if (statusMsg && (statusMsg.innerText.includes('edia untuk') || statusMsg.innerText.includes('eady to'))) {
        statusMsg.innerText = t('readyStatus');
    }
}
