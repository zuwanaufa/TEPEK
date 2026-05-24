import { state, setCurrentPageNum, movePage } from './state.js';
import { t } from './i18n.js';
import { renderPage, deletePage } from './pdfEngine.js';
import { saveActivePageElements, addStampElementToPage } from './canvasEditor.js';

// DOM Elements
export const dom = {
    btnOpenFile: document.getElementById('btn-open-file'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    zoomIndicator: document.getElementById('zoom-indicator'),
    
    tabBtnPages: document.getElementById('tab-btn-pages'),
    tabBtnGallery: document.getElementById('tab-btn-gallery'),
    tabBtnProperties: document.getElementById('tab-btn-properties'),
    btnCollapseSidebar: document.getElementById('btn-collapse-sidebar'),
    sidebar: document.getElementById('sidebar'),
    tabContentPages: document.getElementById('tab-content-pages'),
    tabContentGallery: document.getElementById('tab-content-gallery'),
    btnModeSelect: document.getElementById('btn-mode-select'),
    btnUndo: document.getElementById('btn-undo'),
    btnRedo: document.getElementById('btn-redo'),
    btnAddStamp: document.getElementById('btn-add-stamp'),
    btnAddText: document.getElementById('btn-add-text'),
    btnAddWhiteout: document.getElementById('btn-add-whiteout'),
    btnAddPencil: document.getElementById('btn-add-pencil'),
    btnAddEraser: document.getElementById('btn-add-eraser'),
    btnAddRectangle: document.getElementById('btn-add-rectangle'),
    btnAddStickynote: document.getElementById('btn-add-stickynote'),
    btnMergePdf: document.getElementById('btn-merge-pdf'),
    btnSavePdf: document.getElementById('btn-save-pdf'),
    
    fileInputPdf: document.getElementById('file-input-pdf'),
    fileInputImage: document.getElementById('file-input-image'),
    fileInputMerge: document.getElementById('file-input-merge'),
    fileInputGallery: document.getElementById('file-input-gallery'),
    
    dragDropZone: document.getElementById('drag-drop-zone'),
    workspaceToolbar: document.getElementById('workspace-toolbar'),
    canvasFrame: document.getElementById('canvas-frame'),
    canvasContainer: document.getElementById('canvas-container'),
    pdfRenderCanvas: document.getElementById('pdf-render-canvas'),
    interactiveOverlay: document.getElementById('interactive-overlay'),
    pageIndicator: document.getElementById('page-indicator'),
    btnPrevPage: document.getElementById('btn-prev-page'),
    btnNextPage: document.getElementById('btn-next-page'),
    
    thumbnailContainer: document.getElementById('thumbnail-container'),
    galleryContainer: document.getElementById('gallery-container'),
    btnUploadToGallery: document.getElementById('btn-upload-to-gallery'),
    
    statusMessage: document.getElementById('status-message'),
    statusFilename: document.getElementById('status-filename'),
    statusPages: document.getElementById('status-pages'),
    
    aboutMenu: document.getElementById('menu-about'),
    aboutModal: document.getElementById('about-modal'),
    aboutClose: document.getElementById('about-close'),
    
    footerNavControls: document.getElementById('footer-nav-controls'),
    footerZoomControls: document.getElementById('footer-zoom-controls')
};

export function updateStatus(msg) {
    if (dom.statusMessage) dom.statusMessage.textContent = msg;
    console.log(`[Status] ${msg}`);
}

export function updateStatusBarInfo() {
    if (dom.statusPages) dom.statusPages.textContent = t("pagesCount", {n: state.pagesState.length});
}

export function updateEditingStates(hasPdf) {
    [dom.btnModeSelect, dom.btnUndo, dom.btnRedo, dom.btnAddStamp, dom.btnAddText, dom.btnAddWhiteout, dom.btnAddPencil, dom.btnAddEraser, dom.btnAddRectangle, dom.btnAddStickynote, dom.btnSavePdf].forEach(btn => {
        if (btn) {
            if (hasPdf) {
                btn.classList.remove('btn-disabled');
                btn.disabled = false;
            } else {
                btn.classList.add('btn-disabled');
                btn.disabled = true;
            }
        }
    });
    
    // Toggle footer controls
    if (dom.footerNavControls) dom.footerNavControls.style.display = hasPdf ? 'flex' : 'none';
    if (dom.footerZoomControls) dom.footerZoomControls.style.display = hasPdf ? 'flex' : 'none';
}

export function tutupFail() {
    if (confirm("Adakah anda pasti mahu menutup fail PDF semasa? Semua suntingan yang belum disimpan akan hilang.")) {
        state.sourcePdfs = [];
        state.pagesState = [];
        state.sourcePdfCounter = 0;
        setCurrentPageNum(1);
        state.activeElement = null;

        if (dom.interactiveOverlay) dom.interactiveOverlay.innerHTML = '';
        if (dom.thumbnailContainer) dom.thumbnailContainer.innerHTML = '';
        
        if (dom.pdfRenderCanvas) {
            dom.pdfRenderCanvas.width = 0;
            dom.pdfRenderCanvas.height = 0;
        }
        
        if (dom.canvasContainer) {
            dom.canvasContainer.style.width = '0px';
            dom.canvasContainer.style.height = '0px';
        }

        if (dom.canvasFrame) dom.canvasFrame.style.display = 'none';
        if (dom.workspaceToolbar) dom.workspaceToolbar.style.display = 'none';
        if (dom.dragDropZone) dom.dragDropZone.style.display = 'flex';

        if (dom.statusFilename) dom.statusFilename.textContent = 'Fail: Tiada';
        if (dom.statusPages) dom.statusPages.textContent = 'Muka Surat: 0';
        updateStatus(t('readyStatus'));
        updateEditingStates(false);
    }
}

export function renderGallery() {
    if (!dom.galleryContainer) return;
    
    dom.galleryContainer.innerHTML = '';
    
    if (state.galleryAssets.length === 0) {
        const emptyMsg = document.createElement('p');
        emptyMsg.className = 'empty-gallery-msg';
        emptyMsg.id = 'empty-gallery-msg';
        emptyMsg.textContent = t('emptyGallery');
        dom.galleryContainer.appendChild(emptyMsg);
        return;
    }

    state.galleryAssets.forEach((asset, idx) => {
        const item = document.createElement('div');
        item.className = 'gallery-item';
        
        const img = document.createElement('img');
        img.src = asset;
        img.alt = `Cop ${idx + 1}`;
        item.appendChild(img);

        const delBtn = document.createElement('div');
        delBtn.className = 'gallery-item-delete';
        delBtn.textContent = 'x';
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm("Adakah anda pasti mahu memadam cop ini daripada Galeri Aset?")) {
                state.galleryAssets.splice(idx, 1);
                localStorage.setItem('tepek_gallery', JSON.stringify(state.galleryAssets));
                renderGallery();
                updateStatus("Cop dipadam daripada Galeri Aset.");
            }
        });
        item.appendChild(delBtn);

        item.addEventListener('click', () => {
            if (state.pagesState.length === 0) {
                alert(t("alertOpenFirst"));
                return;
            }
            addStampElementToPage(asset);
        });

        dom.galleryContainer.appendChild(item);
    });
}

export async function updateThumbnails() {
    if (!dom.thumbnailContainer) return;
    dom.thumbnailContainer.innerHTML = '';
    
    for (let i = 0; i < state.pagesState.length; i++) {
        const pageStateObj = state.pagesState[i];
        const sourcePdf = state.sourcePdfs.find(p => p.index === pageStateObj.sourcePdfIndex);
        
        const thumbCard = document.createElement('div');
        thumbCard.className = `thumb-card ${i === state.currentPageNum - 1 ? 'active' : ''}`;
        thumbCard.id = `thumb-card-${i}`;
        
        const canvasWrapper = document.createElement('div');
        canvasWrapper.className = 'thumb-canvas-wrapper';
        
        const thumbCanvas = document.createElement('canvas');
        canvasWrapper.appendChild(thumbCanvas);
        
        const thumbInfo = document.createElement('div');
        thumbInfo.className = 'thumb-info';
        
        const thumbNum = document.createElement('span');
        thumbNum.className = 'thumb-num';
        thumbNum.textContent = `Muka Surat ${i + 1}`;
        
        const fileSource = document.createElement('span');
        fileSource.className = 'thumb-filename';
        fileSource.textContent = sourcePdf.name;
        
        thumbInfo.appendChild(thumbNum);
        thumbInfo.appendChild(fileSource);
        
        const thumbActions = document.createElement('div');
        thumbActions.className = 'thumb-actions';

        const btnRotate = document.createElement('button');
        btnRotate.className = 'btn-rotate-page';
        btnRotate.textContent = '↻';
        btnRotate.title = 'Putar Halaman';
        btnRotate.addEventListener('click', (e) => {
            e.stopPropagation();
            // We will add the state rotation logic here
            const currentRotation = state.pagesState[i].rotation || 0;
            state.pagesState[i].rotation = (currentRotation + 90) % 360;
            updateThumbnails();
            if (state.currentPageNum === i + 1) {
                renderPage(state.currentPageNum);
            }
        });

        const btnDelete = document.createElement('button');
        btnDelete.className = 'btn-delete-page';
        btnDelete.textContent = '✕';
        btnDelete.title = 'Padam Halaman';
        btnDelete.addEventListener('click', (e) => {
            e.stopPropagation();
            deletePage(i);
        });

        thumbActions.appendChild(btnRotate);
        thumbActions.appendChild(btnDelete);

        thumbCard.appendChild(canvasWrapper);
        thumbCard.appendChild(thumbInfo);
        thumbCard.appendChild(thumbActions);
        
        thumbCard.addEventListener('click', () => {
            saveActivePageElements();
            setCurrentPageNum(i + 1);
            renderPage(state.currentPageNum);
        });
        
        // Drag and Drop Events
        thumbCard.draggable = true;
        
        thumbCard.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', i); // Pass original index
            setTimeout(() => thumbCard.classList.add('dragging'), 0);
        });

        thumbCard.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            
            const rect = thumbCard.getBoundingClientRect();
            const relY = e.clientY - rect.top;
            if (relY < rect.height / 2) {
                thumbCard.classList.add('drag-over-top');
                thumbCard.classList.remove('drag-over-bottom');
            } else {
                thumbCard.classList.add('drag-over-bottom');
                thumbCard.classList.remove('drag-over-top');
            }
        });

        thumbCard.addEventListener('dragenter', (e) => {
            e.preventDefault();
        });

        thumbCard.addEventListener('dragleave', () => {
            thumbCard.classList.remove('drag-over-top', 'drag-over-bottom');
        });

        thumbCard.addEventListener('drop', (e) => {
            e.preventDefault();
            thumbCard.classList.remove('drag-over-top', 'drag-over-bottom');
            const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
            if (isNaN(fromIndex)) return;
            
            let toIndex = i;
            // Adjust based on where dropped (top or bottom half)
            const rect = thumbCard.getBoundingClientRect();
            const relY = e.clientY - rect.top;
            if (relY >= rect.height / 2) {
                toIndex++; // Drop after this item
            }
            
            // Adjust toIndex if dropping below the moved item (since array shrinks by 1)
            if (fromIndex < toIndex) {
                toIndex--; 
            }

            if (fromIndex !== toIndex) {
                if (movePage(fromIndex, toIndex)) {
                    updateThumbnails();
                    renderPage(state.currentPageNum); // Ensure canvas shows correct active page
                }
            }
        });

        thumbCard.addEventListener('dragend', () => {
            thumbCard.classList.remove('dragging');
            // Clean up all drag classes just in case
            document.querySelectorAll('.thumb-card').forEach(card => {
                card.classList.remove('drag-over-top', 'drag-over-bottom');
            });
        });

        dom.thumbnailContainer.appendChild(thumbCard);
        
        renderThumbnailCanvas(sourcePdf.pdfDoc, pageStateObj.pageIndex, thumbCanvas, pageStateObj.rotation || 0);
    }
}

async function renderThumbnailCanvas(pdfDoc, pageIndex, canvas, rotation = 0) {
    try {
        const page = await pdfDoc.getPage(pageIndex + 1);
        const viewport = page.getViewport({ scale: 0.2, rotation: rotation });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        const renderContext = {
            canvasContext: canvas.getContext('2d'),
            viewport: viewport
        };
        await page.render(renderContext).promise;
    } catch (e) {
        console.error("Gagal menjana thumbnail canvas:", e);
    }
}

export function initSidebarTabs() {
    if(dom.tabBtnPages) {
        dom.tabBtnPages.addEventListener('click', () => {
            dom.tabBtnPages.classList.add('active');
            dom.tabBtnGallery.classList.remove('active');
            if(dom.tabBtnProperties) dom.tabBtnProperties.classList.remove('active');
            dom.tabContentPages.classList.add('active');
            dom.tabContentGallery.classList.remove('active');
            if(dom.tabContentProperties) dom.tabContentProperties.classList.remove('active');
            
            // Auto expand if collapsed
            if (dom.sidebar.classList.contains('collapsed')) {
                toggleSidebar();
            }
        });
    }
    
    if(dom.tabBtnGallery) {
        dom.tabBtnGallery.addEventListener('click', () => {
            dom.tabBtnGallery.classList.add('active');
            dom.tabBtnPages.classList.remove('active');
            if(dom.tabBtnProperties) dom.tabBtnProperties.classList.remove('active');
            dom.tabContentGallery.classList.add('active');
            dom.tabContentPages.classList.remove('active');
            if(dom.tabContentProperties) dom.tabContentProperties.classList.remove('active');
            
            if (dom.sidebar.classList.contains('collapsed')) {
                toggleSidebar();
            }
        });
    }

    if(dom.tabBtnProperties) {
        dom.tabBtnProperties.addEventListener('click', () => {
            dom.tabBtnProperties.classList.add('active');
            dom.tabBtnPages.classList.remove('active');
            dom.tabBtnGallery.classList.remove('active');
            dom.tabContentProperties.classList.add('active');
            dom.tabContentPages.classList.remove('active');
            dom.tabContentGallery.classList.remove('active');
            
            if (dom.sidebar.classList.contains('collapsed')) {
                toggleSidebar();
            }
        });
    }
    
    if(dom.btnCollapseSidebar) {
        dom.btnCollapseSidebar.addEventListener('click', () => {
            toggleSidebar();
        });
    }
}

export function toggleSidebar() {
    console.log("Tepek: Butang collapse ditekan. dom.sidebar wujud?", !!dom.sidebar);
    if (dom.sidebar) {
        dom.sidebar.classList.toggle('collapsed');
        console.log("Tepek: Status classList sidebar sekarang:", dom.sidebar.className);
    }
}
window.tepekToggleSidebar = toggleSidebar;

export function initShapeProperties() {
    const colors = [
        '#000000', '#ffffff', '#ef4444', '#f97316', '#f59e0b', 
        '#84cc16', '#22c55e', '#06b6d4', '#3b82f6', '#6366f1', 
        '#a855f7', '#ec4899'
    ];

    const borderGrid = document.getElementById('border-color-grid');
    const fillGrid = document.getElementById('fill-color-grid');

    if (!borderGrid || !fillGrid) return;

    // Generate Border Colors
    colors.forEach(color => {
        const btn = document.createElement('button');
        btn.className = 'color-btn';
        btn.style.backgroundColor = color;
        btn.dataset.color = color;
        btn.onclick = () => {
            borderGrid.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            // TODO: dispatch event or update active shape
            document.dispatchEvent(new CustomEvent('shape-prop-change', { detail: { prop: 'borderColor', value: color } }));
        };
        borderGrid.appendChild(btn);
    });

    // Generate Fill Colors (with transparent option first)
    const transparentBtn = document.createElement('button');
    transparentBtn.className = 'color-btn transparent active';
    transparentBtn.dataset.color = 'transparent';
    transparentBtn.onclick = () => {
        fillGrid.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
        transparentBtn.classList.add('active');
        document.dispatchEvent(new CustomEvent('shape-prop-change', { detail: { prop: 'fillColor', value: 'transparent' } }));
    };
    fillGrid.appendChild(transparentBtn);

    colors.forEach(color => {
        const btn = document.createElement('button');
        btn.className = 'color-btn';
        btn.style.backgroundColor = color;
        btn.dataset.color = color;
        btn.onclick = () => {
            fillGrid.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.dispatchEvent(new CustomEvent('shape-prop-change', { detail: { prop: 'fillColor', value: color } }));
        };
        fillGrid.appendChild(btn);
    });

    // Handle Shape Type Selection
    const typeBtns = document.querySelectorAll('.btn-shape-type');
    typeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            typeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.dispatchEvent(new CustomEvent('shape-prop-change', { detail: { prop: 'shapeType', value: btn.dataset.shape } }));
        });
    });

    // Sliders
    const thickSlider = document.getElementById('shape-thickness');
    const thickVal = document.getElementById('shape-thickness-val');
    if (thickSlider) {
        thickSlider.addEventListener('input', (e) => {
            thickVal.textContent = e.target.value + 'pt';
            document.dispatchEvent(new CustomEvent('shape-prop-change', { detail: { prop: 'borderWidth', value: parseInt(e.target.value) } }));
        });
    }

    const opacitySlider = document.getElementById('shape-opacity');
    const opacityVal = document.getElementById('shape-opacity-val');
    if (opacitySlider) {
        opacitySlider.addEventListener('input', (e) => {
            opacityVal.textContent = e.target.value + '%';
            document.dispatchEvent(new CustomEvent('shape-prop-change', { detail: { prop: 'opacity', value: parseInt(e.target.value) / 100 } }));
        });
    }
}
