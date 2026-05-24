import { state, loadGallery, setZoomScale, undo, redo } from './modules/state.js';
import { applyTranslations, toggleLanguage } from './modules/i18n.js';
import { dom, updateStatus, updateEditingStates, updateStatusBarInfo, updateThumbnails, renderGallery, tutupFail, initSidebarTabs, initShapeProperties } from './modules/ui.js';
import { processPdfUpload, exportPdfResult, renderPage, deletePage } from './modules/pdfEngine.js';
import { saveActivePageElements, addStampElementToPage, addTextElementToPage, addWhiteoutElementToPage, addShapeElementToPage, addStickynoteElementToPage, toggleDrawingMode, initDrawingModeListeners, deselectAllElements } from './modules/canvasEditor.js';

document.addEventListener('DOMContentLoaded', () => {
    console.log("Tepek sedia digunakan. Mod: ES6 Modules (Offline)");

    if (typeof pdfjsLib !== 'undefined') {
        pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/libs/pdf.worker.min.js';
        console.log("PDF.worker sedia dihubungkan:", pdfjsLib.GlobalWorkerOptions.workerSrc);
    } else {
        console.error("Ralat: pdfjsLib tidak dijumpai!");
    }

    // Initialize drawing listeners
    initDrawingModeListeners();

    // --- Inisialisasi Galeri dan Bahasa ---
    loadGallery();
    renderGallery();
    
    // Initialize Sidebar Tabs & Properties
    initSidebarTabs();
    initShapeProperties();
    
    const btnLang = document.getElementById('btn-lang-toggle');
    if (btnLang) {
        btnLang.innerText = localStorage.getItem('tepekLang') === 'en' ? '🌐 EN' : '🌐 MS';
        btnLang.addEventListener('click', () => toggleLanguage('btn-lang-toggle', 'status-message'));
    }
    applyTranslations();

    // --- Pengurusan Menu Lungsur Retro ---
    const menuFile = document.getElementById('menu-file');
    const menuEdit = document.getElementById('menu-edit');
    const menuGallery = document.getElementById('menu-gallery');

    const dropdownFile = document.getElementById('dropdown-file');
    const dropdownEdit = document.getElementById('dropdown-edit');
    const dropdownGallery = document.getElementById('dropdown-gallery');

    const mFileOpen = document.getElementById('m-file-open');
    const mFileMerge = document.getElementById('m-file-merge');
    const mFileSave = document.getElementById('m-file-save');
    const mFileClose = document.getElementById('m-file-close');

    const mEditStamp = document.getElementById('m-edit-stamp');
    const mEditText = document.getElementById('m-edit-text');
    const mEditDelete = document.getElementById('m-edit-delete');

    const mGalleryUpload = document.getElementById('m-gallery-upload');
    const mGalleryClear = document.getElementById('m-gallery-clear');

    const menuHeaders = [menuFile, menuEdit, menuGallery];
    const dropdowns = [dropdownFile, dropdownEdit, dropdownGallery];

    function closeAllDropdowns() {
        dropdowns.forEach(dd => { if(dd) dd.classList.remove('show'); });
        menuHeaders.forEach(mh => { if(mh) mh.classList.remove('active'); });
    }

    function toggleDropdown(header, dropdown) {
        const isOpen = dropdown.classList.contains('show');
        closeAllDropdowns();
        if (!isOpen) {
            dropdown.classList.add('show');
            header.classList.add('active');
        }
    }

    if (menuFile) menuFile.addEventListener('click', (e) => { e.stopPropagation(); toggleDropdown(menuFile, dropdownFile); });
    if (menuEdit) menuEdit.addEventListener('click', (e) => { e.stopPropagation(); toggleDropdown(menuEdit, dropdownEdit); });
    if (menuGallery) menuGallery.addEventListener('click', (e) => { e.stopPropagation(); toggleDropdown(menuGallery, dropdownGallery); });
    document.addEventListener('click', () => closeAllDropdowns());

    // --- Logik Tindakan Menu ---
    if (mFileOpen) mFileOpen.addEventListener('click', () => { closeAllDropdowns(); dom.fileInputPdf.click(); });
    if (mFileMerge) mFileMerge.addEventListener('click', () => { closeAllDropdowns(); dom.fileInputMerge.click(); });
    if (mFileSave) mFileSave.addEventListener('click', () => {
        if (mFileSave.disabled) return;
        closeAllDropdowns();
        exportPdfResult();
    });
    if (mFileClose) mFileClose.addEventListener('click', () => {
        if (mFileClose.disabled) return;
        closeAllDropdowns();
        tutupFail();
    });

    if (mEditStamp) mEditStamp.addEventListener('click', () => {
        if (mEditStamp.disabled) return;
        closeAllDropdowns();
        dom.fileInputImage.click();
    });
    if (mEditText) mEditText.addEventListener('click', () => {
        if (mEditText.disabled) return;
        closeAllDropdowns();
        addTextElementToPage("Klik dan taip teks...");
    });
    if (mEditDelete) mEditDelete.addEventListener('click', () => {
        if (mEditDelete.disabled) return;
        closeAllDropdowns();
        deletePage(state.currentPageNum - 1);
    });

    if (mGalleryUpload) mGalleryUpload.addEventListener('click', () => { closeAllDropdowns(); dom.fileInputGallery.click(); });
    if (mGalleryClear) mGalleryClear.addEventListener('click', () => {
        closeAllDropdowns();
        if (state.galleryAssets.length === 0) {
            alert("Galeri aset anda memang sudah sedia kosong.");
            return;
        }
        if (confirm("Adakah anda pasti mahu mengosongkan semua cop/tandatangan dari galeri?")) {
            state.galleryAssets = [];
            localStorage.removeItem('tepek_gallery');
            renderGallery();
            updateStatus("Galeri aset dikosongkan.");
        }
    });

    // --- UI Tabs ---
    initSidebarTabs();

    if (dom.btnUndo) dom.btnUndo.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        if (undo()) renderPage(state.currentPageNum);
    });

    if (dom.btnRedo) dom.btnRedo.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        if (redo()) renderPage(state.currentPageNum);
    });

    // Keyboard shortcuts for Undo and Redo
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
            e.preventDefault();
            if (dom.btnUndo && !dom.btnUndo.classList.contains('btn-disabled')) {
                dom.btnUndo.click();
            }
        }
        if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && (e.key === 'z' || e.key === 'Z'))) {
            e.preventDefault();
            if (dom.btnRedo && !dom.btnRedo.classList.contains('btn-disabled')) {
                dom.btnRedo.click();
            }
        }
    });

    // --- Zoom Controls ---
    if (dom.btnZoomIn) dom.btnZoomIn.addEventListener('click', () => {
        setZoomScale(state.zoomScale + 0.25);
        if (dom.zoomIndicator) dom.zoomIndicator.textContent = Math.round(state.zoomScale * 100) + '%';
        if (state.pagesState.length > 0) renderPage(state.currentPageNum);
    });

    if (dom.btnZoomOut) dom.btnZoomOut.addEventListener('click', () => {
        setZoomScale(state.zoomScale - 0.25);
        if (dom.zoomIndicator) dom.zoomIndicator.textContent = Math.round(state.zoomScale * 100) + '%';
        if (state.pagesState.length > 0) renderPage(state.currentPageNum);
    });

    if (dom.zoomIndicator) dom.zoomIndicator.textContent = Math.round(state.zoomScale * 100) + '%';

    // --- Event Listeners Fail & Alatan ---
    if (dom.btnOpenFile) dom.btnOpenFile.addEventListener('click', () => dom.fileInputPdf.click());
    if (dom.btnMergePdf) dom.btnMergePdf.addEventListener('click', () => dom.fileInputMerge.click());
    
    function setToolActive(activeBtnId) {
        const tools = [dom.btnModeSelect, dom.btnAddStamp, dom.btnAddText, dom.btnAddWhiteout, dom.btnAddHighlight, dom.btnAddRectangle, dom.btnAddStickynote, dom.btnAddPencil, dom.btnAddEraser];
        tools.forEach(btn => {
            if (btn) btn.classList.remove('active');
        });
        const activeBtn = document.getElementById(activeBtnId);
        if (activeBtn) activeBtn.classList.add('active');
    }

    if (dom.btnModeSelect) dom.btnModeSelect.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        if (state.drawingMode) toggleDrawingMode(state.drawingMode); // turns it off
        deselectAllElements();
        setToolActive('btn-mode-select');
    });

    if (dom.btnAddStamp) dom.btnAddStamp.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        dom.fileInputImage.click();
    });

    if (dom.btnAddText) dom.btnAddText.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        addTextElementToPage("Klik dan taip teks...");
        setToolActive('btn-add-text');
        setTimeout(() => setToolActive('btn-mode-select'), 500); // Revert to select mode since it's an instant action
    });

    if (dom.btnAddWhiteout) dom.btnAddWhiteout.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        addWhiteoutElementToPage();
        setToolActive('btn-add-whiteout');
        setTimeout(() => setToolActive('btn-mode-select'), 500);
    });

    if (dom.btnAddRectangle) dom.btnAddRectangle.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        addShapeElementToPage('rectangle');
        setToolActive('btn-add-rectangle');
        setTimeout(() => setToolActive('btn-mode-select'), 500);
        // Buka tab Sifat Bentuk supaya pengguna tahu cara menukarnya
        if(dom.tabBtnProperties) dom.tabBtnProperties.click();
        if(dom.sidebar && dom.sidebar.classList.contains('collapsed')) window.tepekToggleSidebar();
    });

    if (dom.btnAddStickynote) dom.btnAddStickynote.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        addStickynoteElementToPage();
        setToolActive('btn-add-stickynote');
        setTimeout(() => setToolActive('btn-mode-select'), 500);
    });

    if (dom.btnAddPencil) dom.btnAddPencil.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        toggleDrawingMode('pencil');
        if (state.drawingMode === 'pencil') {
            setToolActive('btn-add-pencil');
        } else {
            setToolActive('btn-mode-select');
        }
    });

    if (dom.btnAddEraser) dom.btnAddEraser.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        toggleDrawingMode('eraser');
        if (state.drawingMode === 'eraser') {
            setToolActive('btn-add-eraser');
        } else {
            setToolActive('btn-mode-select');
        }
    });

    if (dom.btnUploadToGallery) dom.btnUploadToGallery.addEventListener('click', () => dom.fileInputGallery.click());
    
    if (dom.btnSavePdf) dom.btnSavePdf.addEventListener('click', () => {
        if (state.pagesState.length === 0) return;
        exportPdfResult();
    });

    // --- Trigger File Input ---
    if (dom.fileInputPdf) dom.fileInputPdf.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            processPdfUpload(e.target.files[0], false);
            dom.fileInputPdf.value = '';
        }
    });

    if (dom.fileInputMerge) dom.fileInputMerge.addEventListener('change', async (e) => {
        if (e.target.files.length > 0) {
            // Memproses setiap fail yang dipilih secara berurutan
            for (let i = 0; i < e.target.files.length; i++) {
                await processPdfUpload(e.target.files[i], true);
            }
            dom.fileInputMerge.value = '';
        }
    });

    if (dom.fileInputImage) dom.fileInputImage.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            if (file.type !== "image/png" && file.type !== "image/jpeg" && file.type !== "image/jpg") {
                alert("Ralat: Sila pilih fail imej PNG atau JPEG sahaja.");
                dom.fileInputImage.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = (event) => {
                addStampElementToPage(event.target.result);
                dom.fileInputImage.value = '';
            };
            reader.readAsDataURL(file);
        }
    });

    if (dom.fileInputGallery) dom.fileInputGallery.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            const file = e.target.files[0];
            if (file.type !== "image/png" && file.type !== "image/jpeg" && file.type !== "image/jpg") {
                alert("Ralat: Sila pilih fail imej PNG atau JPEG sahaja untuk galeri.");
                dom.fileInputGallery.value = '';
                return;
            }
            const reader = new FileReader();
            reader.onload = (event) => {
                state.galleryAssets.push(event.target.result);
                localStorage.setItem('tepek_gallery', JSON.stringify(state.galleryAssets));
                renderGallery();
                updateStatus("Imej berjaya disimpan dalam Galeri Aset.");
                dom.fileInputGallery.value = '';
            };
            reader.readAsDataURL(file);
        }
    });

    // --- Drag & Drop Zone ---
    if (dom.dragDropZone) dom.dragDropZone.addEventListener('click', () => dom.fileInputPdf.click());

    if (dom.dragDropZone) dom.dragDropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dom.dragDropZone.style.borderColor = "#ffffff";
        dom.dragDropZone.style.backgroundColor = "#252525";
    });

    if (dom.dragDropZone) dom.dragDropZone.addEventListener('dragleave', () => {
        dom.dragDropZone.style.borderColor = "var(--accent-color)";
        dom.dragDropZone.style.backgroundColor = "#1a1a1a";
    });

    if (dom.dragDropZone) dom.dragDropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dom.dragDropZone.style.borderColor = "var(--accent-color)";
        dom.dragDropZone.style.backgroundColor = "#1a1a1a";
        if (e.dataTransfer.files.length > 0) {
            processPdfUpload(e.dataTransfer.files[0], false);
        }
    });

    // --- Halaman Navigasi ---
    if (dom.btnPrevPage) dom.btnPrevPage.addEventListener('click', () => {
        if (state.currentPageNum > 1) {
            saveActivePageElements();
            state.currentPageNum--;
            renderPage(state.currentPageNum);
        }
    });

    if (dom.btnNextPage) dom.btnNextPage.addEventListener('click', () => {
        if (state.currentPageNum < state.pagesState.length) {
            saveActivePageElements();
            state.currentPageNum++;
            renderPage(state.currentPageNum);
        }
    });

    // Nyahpilih elemen bila klik di kawasan kosong overlay
    if (dom.interactiveOverlay) dom.interactiveOverlay.addEventListener('click', (e) => {
        if (e.target === dom.interactiveOverlay) {
            deselectAllElements();
        }
    });
    
    // --- Modal Tentang ---
    if (dom.aboutMenu) dom.aboutMenu.addEventListener('click', () => {
        closeAllDropdowns();
        dom.aboutModal.style.display = 'flex';
    });
    if (dom.aboutClose) dom.aboutClose.addEventListener('click', () => dom.aboutModal.style.display = 'none');
    if (dom.aboutModal) dom.aboutModal.addEventListener('click', (e) => {
        if (e.target === dom.aboutModal) dom.aboutModal.style.display = 'none';
    });
});
