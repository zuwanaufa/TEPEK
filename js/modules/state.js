// State Management untuk aplikasi TEPEK

export const state = {
    sourcePdfs: [], // { index: int, name: string, bytes: Uint8Array, pdfDoc: pdfjsObj }
    pagesState: [], // { id: string, sourcePdfIndex: int, pageIndex: int, elements: [] }
    sourcePdfCounter: 0,
    currentPageNum: 1, // 1-based index in pagesState
    activeElement: null,
    galleryAssets: [],
    zoomScale: 1.5,
    drawingMode: null, // 'pencil', 'eraser', or null
    history: [], // Stack of pagesState snapshots
    historyIndex: -1 // Current position in history stack
};

export function resetState() {
    state.sourcePdfs = [];
    state.pagesState = [];
    state.sourcePdfCounter = 0;
    state.currentPageNum = 1;
    state.activeElement = null;
    state.history = [];
    state.historyIndex = -1;
}

export function setActiveElement(el) {
    state.activeElement = el;
}

// === HISTORY MANAGEMENT (UNDO / REDO) ===

export function pushHistory() {
    // Dipanggil SELEPAS state.pagesState dikemaskini
    if (state.pagesState.length === 0) return;

    // Padam semua rekod hadapan jika kita berada di tengah-tengah history
    if (state.historyIndex < state.history.length - 1) {
        state.history = state.history.slice(0, state.historyIndex + 1);
    }

    // Deep copy pagesState
    const snapshot = JSON.stringify(state.pagesState);
    
    // Elakkan simpan snapshot yang sama berturut-turut
    if (state.history.length > 0 && state.history[state.history.length - 1] === snapshot) {
        return;
    }

    state.history.push(snapshot);
    state.historyIndex = state.history.length - 1;

    // Hadkan memori: simpan max 50 langkah
    if (state.history.length > 50) {
        state.history.shift();
        state.historyIndex--;
    }
}

export function undo() {
    if (state.historyIndex > 0) {
        state.historyIndex--;
        state.pagesState = JSON.parse(state.history[state.historyIndex]);
        return true; // Berjaya undo
    }
    return false; // Tiada undo tersedia
}

export function redo() {
    if (state.historyIndex < state.history.length - 1) {
        state.historyIndex++;
        state.pagesState = JSON.parse(state.history[state.historyIndex]);
        return true; // Berjaya redo
    }
    return false; // Tiada redo tersedia
}

export function setCurrentPageNum(num) {
    state.currentPageNum = num;
}

export function incrementSourcePdfCounter() {
    return state.sourcePdfCounter++;
}

export function saveGallery(assets) {
    state.galleryAssets = assets;
    localStorage.setItem('tepek_gallery', JSON.stringify(assets));
}

export function loadGallery() {
    const stored = localStorage.getItem('tepek_gallery');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
                state.galleryAssets = parsed;
            }
        } catch (e) {
            console.error("Gagal memuat galeri:", e);
        }
    }
}

export function setZoomScale(scale) {
    // Limit zoom between 50% and 300%
    state.zoomScale = Math.max(0.5, Math.min(scale, 3.0));
}

export function movePage(fromIndex, toIndex) {
    if (fromIndex < 0 || fromIndex >= state.pagesState.length || toIndex < 0 || toIndex >= state.pagesState.length) {
        return false;
    }
    
    // Remember the ID of the currently active page so we can keep it active
    let activePageId = null;
    if (state.currentPageNum > 0 && state.currentPageNum <= state.pagesState.length) {
        activePageId = state.pagesState[state.currentPageNum - 1].id;
    }

    // Perform the move
    const element = state.pagesState.splice(fromIndex, 1)[0];
    state.pagesState.splice(toIndex, 0, element);

    // Update currentPageNum to point to the same page ID
    if (activePageId) {
        const newActiveIndex = state.pagesState.findIndex(p => p.id === activePageId);
        if (newActiveIndex !== -1) {
            state.currentPageNum = newActiveIndex + 1;
        }
    }
    
    return true;
}
