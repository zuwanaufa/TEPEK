
import { state, setActiveElement, pushHistory } from './state.js';
import { dom, updateThumbnails } from './ui.js';

function saveActivePageElements() {
        if (state.pagesState.length === 0 || state.currentPageNum > state.pagesState.length) return;
        
        const activePage = state.pagesState[state.currentPageNum - 1];
        activePage.elements = [];

        const overlayWidth = dom.interactiveOverlay.clientWidth;
        const overlayHeight = dom.interactiveOverlay.clientHeight;

        if (overlayWidth === 0 || overlayHeight === 0) return;

        const htmlElements = dom.interactiveOverlay.querySelectorAll('.draggable-element');
        htmlElements.forEach(htmlElem => {
            const leftPx = htmlElem.offsetLeft;
            const topPx = htmlElem.offsetTop;
            const widthPx = htmlElem.offsetWidth;
            const heightPx = htmlElem.offsetHeight;

            const xPct = (leftPx / overlayWidth) * 100;
            const yPct = (topPx / overlayHeight) * 100;
            const widthPct = (widthPx / overlayWidth) * 100;
            const heightPct = (heightPx / overlayHeight) * 100;

            let value = '';
            let fontSize = 16;
            let fontWeight = 'normal';
            let fontStyle = 'normal';
            let textDecoration = 'none';
            let color = '#000000';
            let textAlign = 'left';
            const type = htmlElem.dataset.type;
            const rotation = parseFloat(htmlElem.dataset.rotation || 0);

            if (type === 'text') {
                const input = htmlElem.querySelector('.text-element-input');
                value = input.innerText;
                fontSize = parseInt(input.dataset.fontSize) || 16;
                fontWeight = input.style.fontWeight || 'normal';
                fontStyle = input.style.fontStyle || 'normal';
                textDecoration = input.style.textDecoration || 'none';
                color = input.style.color || '#000000';
                textAlign = input.style.textAlign || 'left';
            } else if (type === 'stamp') {
                value = htmlElem.querySelector('img').src;
            } else if (type === 'stickynote') {
                const input = htmlElem.querySelector('.text-element-input');
                value = input.innerText;
                fontSize = parseInt(input.dataset.fontSize) || 16;
                fontWeight = input.style.fontWeight || 'normal';
                fontStyle = input.style.fontStyle || 'normal';
                textDecoration = input.style.textDecoration || 'none';
                color = input.style.color || '#000000';
                textAlign = input.style.textAlign || 'left';
            } else if (type === 'drawing') {
                // Drawing preserves its points in a data attribute
                try {
                    value = JSON.parse(htmlElem.dataset.drawingData || '{}');
                } catch(e) {
                    value = {};
                }
            } else if (type === 'shape') {
                try {
                    value = JSON.parse(htmlElem.dataset.shapeData || '{}');
                } catch(e) {
                    value = {};
                }
            }

            activePage.elements.push({
                id: htmlElem.id,
                type: type,
                x: xPct,
                y: yPct,
                width: widthPct,
                height: heightPct,
                rotation: rotation,
                value: value,
                fontSize: fontSize,
                fontWeight: fontWeight,
                fontStyle: fontStyle,
                textDecoration: textDecoration,
                color: color,
                textAlign: textAlign
            });
        });
        
        pushHistory();
    }

function createHtmlElement(elemData) {
        const wrapper = document.createElement('div');
        wrapper.className = 'draggable-element';
        wrapper.id = elemData.id;
        wrapper.dataset.type = elemData.type;

        // Kedudukan awal peratusan
        wrapper.style.left = `${elemData.x}%`;
        wrapper.style.top = `${elemData.y}%`;
        wrapper.style.width = `${elemData.width}%`;
        wrapper.style.height = `${elemData.height}%`;

        // Putaran (Rotation)
        const rotation = elemData.rotation || 0;
        wrapper.dataset.rotation = rotation;
        wrapper.style.transform = `rotate(${rotation}deg)`;

        // Butang padam elemen
        const closeBtn = document.createElement('button');
        closeBtn.className = 'elem-close-btn';
        closeBtn.textContent = 'x';
        if (closeBtn) closeBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            wrapper.remove();
            if (state.activeElement === wrapper) state.activeElement = null;
            saveActivePageElements();
        });
        wrapper.appendChild(closeBtn);

        // Kandungan berasaskan jenis
        if (elemData.type === 'text') {
            const textInput = document.createElement('div');
            textInput.className = 'text-element-input';
            textInput.contentEditable = true;
            textInput.innerText = elemData.value;
            textInput.dataset.fontSize = elemData.fontSize;
            textInput.style.fontSize = `${elemData.fontSize}px`;
            
            // Format lalai jika ada
            textInput.style.fontWeight = elemData.fontWeight || 'normal';
            textInput.style.fontStyle = elemData.fontStyle || 'normal';
            textInput.style.textDecoration = elemData.textDecoration || 'none';
            textInput.style.color = elemData.color || '#000000';
            textInput.style.textAlign = elemData.textAlign || 'left';
            
            // Toolbar saiz teks dan pemformatan
            const sizeToolbar = document.createElement('div');
            sizeToolbar.className = 'text-size-toolbar rich-text-toolbar';
            
            const createBtn = (html, title, onClick) => {
                const btn = document.createElement('button');
                btn.className = 'size-btn format-btn';
                btn.innerHTML = html;
                btn.title = title;
                btn.addEventListener('click', (ev) => {
                    ev.stopPropagation();
                    onClick(ev);
                });
                return btn;
            };

            const boldBtn = createBtn('<b>B</b>', 'Bold', () => {
                const isBold = textInput.style.fontWeight === 'bold' || textInput.style.fontWeight === '700';
                textInput.style.fontWeight = isBold ? 'normal' : 'bold';
                saveActivePageElements();
            });
            const italicBtn = createBtn('<i>I</i>', 'Italic', () => {
                textInput.style.fontStyle = textInput.style.fontStyle === 'italic' ? 'normal' : 'italic';
                saveActivePageElements();
            });
            const uBtn = createBtn('<u>U</u>', 'Underline', () => {
                textInput.style.textDecoration = textInput.style.textDecoration === 'underline' ? 'none' : 'underline';
                saveActivePageElements();
            });
            
            const colorPicker = document.createElement('input');
            colorPicker.type = 'color';
            colorPicker.className = 'format-color';
            colorPicker.title = 'Warna';
            let hexColor = textInput.style.color;
            if (hexColor && hexColor.startsWith('rgb')) {
                const rgb = hexColor.match(/\d+/g);
                if (rgb && rgb.length >= 3) {
                    hexColor = "#" + ((1 << 24) + (parseInt(rgb[0]) << 16) + (parseInt(rgb[1]) << 8) + parseInt(rgb[2])).toString(16).slice(1);
                }
            }
            colorPicker.value = hexColor || '#000000';
            colorPicker.addEventListener('input', (ev) => {
                ev.stopPropagation();
                textInput.style.color = ev.target.value;
                saveActivePageElements();
            });

            const alignLBtn = createBtn('⇤', 'Align Left', () => { textInput.style.textAlign = 'left'; saveActivePageElements(); });
            const alignCBtn = createBtn('⇥⇤', 'Align Center', () => { textInput.style.textAlign = 'center'; saveActivePageElements(); });
            const alignRBtn = createBtn('⇥', 'Align Right', () => { textInput.style.textAlign = 'right'; saveActivePageElements(); });
            
            const sizeDownBtn = createBtn('A-', 'Kecilkan', () => {
                let sz = parseInt(textInput.dataset.fontSize) - 2;
                if (sz < 8) sz = 8;
                textInput.style.fontSize = `${sz}px`;
                textInput.dataset.fontSize = sz;
                saveActivePageElements();
            });
            const sizeUpBtn = createBtn('A+', 'Besarkan', () => {
                let sz = parseInt(textInput.dataset.fontSize) + 2;
                if (sz > 72) sz = 72;
                textInput.style.fontSize = `${sz}px`;
                textInput.dataset.fontSize = sz;
                saveActivePageElements();
            });

            sizeToolbar.appendChild(boldBtn);
            sizeToolbar.appendChild(italicBtn);
            sizeToolbar.appendChild(uBtn);
            sizeToolbar.appendChild(colorPicker);
            sizeToolbar.appendChild(alignLBtn);
            sizeToolbar.appendChild(alignCBtn);
            sizeToolbar.appendChild(alignRBtn);
            sizeToolbar.appendChild(sizeDownBtn);
            sizeToolbar.appendChild(sizeUpBtn);

            wrapper.appendChild(sizeToolbar);
            wrapper.appendChild(textInput);

            // Simpan teks bila ditaip
            if (textInput) textInput.addEventListener('input', () => {
                saveActivePageElements();
            });

        } else if (elemData.type === 'stamp') {
            const img = document.createElement('img');
            img.src = elemData.value;
            wrapper.appendChild(img);
        } else if (elemData.type === 'whiteout') {
            const box = document.createElement('div');
            box.className = 'whiteout-box';
            wrapper.appendChild(box);
        } else if (elemData.type === 'shape') {
            wrapper.dataset.shapeData = JSON.stringify(elemData.value);
            renderShapeSVG(wrapper, elemData);
            // Re-render when wrapper size changes during resize
            const ro = new ResizeObserver(() => renderShapeSVG(wrapper, elemData));
            ro.observe(wrapper);

        } else if (elemData.type === 'stickynote') {
            const box = document.createElement('div');
            box.className = 'stickynote-box';
            
            const textInput = document.createElement('div');
            textInput.className = 'text-element-input';
            textInput.contentEditable = true;
            textInput.innerText = elemData.value;
            textInput.dataset.fontSize = elemData.fontSize || 16;
            textInput.style.fontSize = `${textInput.dataset.fontSize}px`;
            textInput.style.fontWeight = elemData.fontWeight || 'normal';
            textInput.style.fontStyle = elemData.fontStyle || 'normal';
            textInput.style.textDecoration = elemData.textDecoration || 'none';
            textInput.style.color = elemData.color || '#000000';
            textInput.style.textAlign = elemData.textAlign || 'left';
            
            box.appendChild(textInput);
            wrapper.appendChild(box);

            if (textInput) textInput.addEventListener('input', () => {
                saveActivePageElements();
            });
        } else if (elemData.type === 'drawing') {
            wrapper.dataset.drawingData = JSON.stringify(elemData.value);
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'drawing-svg');
            svg.setAttribute('viewBox', `0 0 ${elemData.value.width} ${elemData.value.height}`);
            svg.setAttribute('preserveAspectRatio', 'none');
            
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', elemData.value.pathData);
            path.setAttribute('stroke', elemData.value.color);
            path.setAttribute('stroke-width', elemData.value.thickness);
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke-linecap', 'round');
            path.setAttribute('stroke-linejoin', 'round');
            
            svg.appendChild(path);
            wrapper.appendChild(svg);
        }

        // Handle Resize
        const resizeHandle = document.createElement('div');
        resizeHandle.className = 'resize-handle';
        wrapper.appendChild(resizeHandle);

        // Handle Rotate
        const rotateHandle = document.createElement('div');
        rotateHandle.className = 'rotate-handle';
        wrapper.appendChild(rotateHandle);

        // Pilih elemen
        if (wrapper) wrapper.addEventListener('click', (e) => {
            e.stopPropagation();
            deselectAllElements();
            state.activeElement = wrapper;
            wrapper.classList.add('selected');
        });

        // Setup Drag & Resize Behavior
        setupDragAndResize(wrapper, resizeHandle, rotateHandle);

        dom.interactiveOverlay.appendChild(wrapper);
    }

function deselectAllElements() {
        document.querySelectorAll('.draggable-element').forEach(el => {
            el.classList.remove('selected');
        });
        state.activeElement = null;
    }

function setupDragAndResize(element, resizeHandle, rotateHandle) {
        let isDragging = false;
        let isResizing = false;
        let isRotating = false;
        let startX, startY, startLeft, startTop, startWidth, startHeight, startAngle;
        let centerX, centerY;

        // Tukar kedudukan dan dimensi dari peratusan ke pixel
        function convertToPx() {
            element.style.left = `${element.offsetLeft}px`;
            element.style.top = `${element.offsetTop}px`;
            element.style.width = `${element.offsetWidth}px`;
            element.style.height = `${element.offsetHeight}px`;
        }

        // Mousedown Elemen (Drag)
        if (element) element.addEventListener('mousedown', (e) => {
            if (e.target === resizeHandle || e.target === rotateHandle || e.target.closest('.size-btn') || e.target.closest('.format-btn') || e.target.closest('.format-color') || e.target.contentEditable === 'true') return;
            
            e.preventDefault();
            convertToPx();
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = element.offsetLeft;
            startTop = element.offsetTop;

            if (document) document.addEventListener('mousemove', handleMouseMove);
            if (document) document.addEventListener('mouseup', handleMouseUp);
        });

        // Mousedown Handle (Resize)
        if (resizeHandle) resizeHandle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            convertToPx();

            isResizing = true;
            startX = e.clientX;
            startY = e.clientY;
            startWidth = element.offsetWidth;
            startHeight = element.offsetHeight;

            if (document) document.addEventListener('mousemove', handleMouseMove);
            if (document) document.addEventListener('mouseup', handleMouseUp);
        });

        // Mousedown Handle (Rotate)
        if (rotateHandle) rotateHandle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            convertToPx();

            isRotating = true;
            const rect = element.getBoundingClientRect();
            centerX = rect.left + rect.width / 2;
            centerY = rect.top + rect.height / 2;
            
            startAngle = parseFloat(element.dataset.rotation || 0);

            if (document) document.addEventListener('mousemove', handleMouseMove);
            if (document) document.addEventListener('mouseup', handleMouseUp);
        });

        function handleMouseMove(e) {
            const overlayWidth = dom.interactiveOverlay.clientWidth;
            const overlayHeight = dom.interactiveOverlay.clientHeight;
            
            if (isDragging) {
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;
                
                let newLeft = startLeft + dx;
                let newTop = startTop + dy;

                element.style.left = `${newLeft}px`;
                element.style.top = `${newTop}px`;
            }
            
            if (isResizing) {
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;

                let newWidth = startWidth + dx;
                let newHeight = startHeight + dy;

                newWidth = Math.max(30, newWidth);
                newHeight = Math.max(20, newHeight);

                element.style.width = `${newWidth}px`;
                element.style.height = `${newHeight}px`;
            }
            
            if (isRotating) {
                const dx = e.clientX - centerX;
                const dy = e.clientY - centerY;
                // angle in radians, -90 degrees because atan2(y,x) is 0 at right (3 o'clock) 
                // and we want 0 to be top (12 o'clock)
                let angle = Math.atan2(dy, dx) * (180 / Math.PI) + 90; 
                
                // snap to 45 deg intervals if shift pressed
                if (e.shiftKey) {
                    angle = Math.round(angle / 45) * 45;
                }
                
                element.dataset.rotation = angle;
                element.style.transform = `rotate(${angle}deg)`;
            }
        }

        function handleMouseUp() {
            if (!isDragging && !isResizing && !isRotating) return;

            const overlayWidth = dom.interactiveOverlay.clientWidth;
            const overlayHeight = dom.interactiveOverlay.clientHeight;
            
            // Tukar kedudukan kembali ke peratusan bagi kefungsian responsif
            const leftPx = element.offsetLeft;
            const topPx = element.offsetTop;
            const widthPx = element.offsetWidth;
            const heightPx = element.offsetHeight;

            element.style.left = `${(leftPx / overlayWidth) * 100}%`;
            element.style.top = `${(topPx / overlayHeight) * 100}%`;
            element.style.width = `${(widthPx / overlayWidth) * 100}%`;
            element.style.height = `${(heightPx / overlayHeight) * 100}%`;

            isDragging = false;
            isResizing = false;
            isRotating = false;
            
            document.removeEventListener('mousemove', handleMouseMove);
            document.removeEventListener('mouseup', handleMouseUp);
            saveActivePageElements();
        }
    }

function addTextElementToPage(text) {
        if (state.pagesState.length === 0) return;
        deselectAllElements();
        const id = `text-${Date.now()}`;
        const newTextElem = {
            id: id,
            type: 'text',
            x: 35,
            y: 40,
            width: 30,
            height: 8,
            value: text,
            fontSize: 20
        };
        createHtmlElement(newTextElem);
        saveActivePageElements();
        
        // Pilih terus teks baru
        setTimeout(() => {
            const newlyCreated = document.getElementById(id);
            if (newlyCreated) {
                newlyCreated.classList.add('selected');
                state.activeElement = newlyCreated;
                newlyCreated.querySelector('.text-element-input').focus();
            }
        }, 50);
    }

function addStampElementToPage(imgBase64) {
        if (state.pagesState.length === 0) return;
        deselectAllElements();
        const id = `stamp-${Date.now()}`;
        const newStampElem = {
            id: id,
            type: 'stamp',
            x: 40,
            y: 40,
            width: 20,
            height: 15,
            value: imgBase64,
            fontSize: 16
        };
        createHtmlElement(newStampElem);
        saveActivePageElements();

        setTimeout(() => {
            const newlyCreated = document.getElementById(id);
            if (newlyCreated) {
                newlyCreated.classList.add('selected');
                state.activeElement = newlyCreated;
            }
        }, 50);
    }

function addWhiteoutElementToPage() {
    if (state.pagesState.length === 0) return;
    deselectAllElements();
    const id = `whiteout-${Date.now()}`;
    const newWhiteoutElem = {
        id: id,
        type: 'whiteout',
        x: 35,
        y: 40,
        width: 30,
        height: 5,
        value: '',
        fontSize: 16
    };
    createHtmlElement(newWhiteoutElem);
    saveActivePageElements();

    setTimeout(() => {
        const newlyCreated = document.getElementById(id);
        if (newlyCreated) {
            newlyCreated.classList.add('selected');
            state.activeElement = newlyCreated;
        }
    }, 50);
}


function addShapeElementToPage(type = 'rectangle') {
    if (state.pagesState.length === 0) return;
    deselectAllElements();
    const id = `shape-${Date.now()}`;
    const newShapeElem = {
        id: id,
        type: 'shape',
        x: 35, y: 40, width: 30, height: 20,
        value: {
            shapeType: type,
            borderColor: '#ff0000',
            fillColor: 'transparent',
            borderWidth: 2,
            opacity: 1
        },
        fontSize: 16
    };
    createHtmlElement(newShapeElem);
    saveActivePageElements();
    setTimeout(() => { const el = document.getElementById(id); if(el) { el.classList.add('selected'); state.activeElement = el; showShapeProperties(); } }, 50);
}

function showShapeProperties() {
    const tabBtn = document.getElementById('tab-btn-properties');
    if (tabBtn) tabBtn.click();
}

function renderShapeSVG(wrapper, elemData) {
    // Cari dan buang svg lama jika ada
    const oldSvg = wrapper.querySelector('svg');
    if (oldSvg) {
        wrapper.removeChild(oldSvg);
    }
    
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.width = '100%';
    svg.style.height = '100%';
    svg.style.opacity = elemData.value.opacity;
    
    // Create elements based on shapeType
    let shapeNode;
    const w = wrapper.clientWidth || 100; // fallback if not in dom
    const h = wrapper.clientHeight || 100;
    
    if (elemData.value.shapeType === 'rectangle') {
        shapeNode = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        shapeNode.setAttribute('x', '0');
        shapeNode.setAttribute('y', '0');
        shapeNode.setAttribute('width', '100%');
        shapeNode.setAttribute('height', '100%');
    } else if (elemData.value.shapeType === 'ellipse') {
        shapeNode = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
        shapeNode.setAttribute('cx', '50%');
        shapeNode.setAttribute('cy', '50%');
        shapeNode.setAttribute('rx', '50%');
        shapeNode.setAttribute('ry', '50%');
    } else if (elemData.value.shapeType === 'line') {
        shapeNode = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        shapeNode.setAttribute('x1', '0');
        shapeNode.setAttribute('y1', '0');
        shapeNode.setAttribute('x2', '100%');
        shapeNode.setAttribute('y2', '100%');
    } else if (elemData.value.shapeType === 'arrow') {
        // Define arrow marker
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', `arrowhead-${elemData.id}`);
        marker.setAttribute('markerWidth', '10');
        marker.setAttribute('markerHeight', '7');
        marker.setAttribute('refX', '9');
        marker.setAttribute('refY', '3.5');
        marker.setAttribute('orient', 'auto');
        
        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', '0 0, 10 3.5, 0 7');
        polygon.setAttribute('fill', elemData.value.borderColor);
        
        marker.appendChild(polygon);
        defs.appendChild(marker);
        svg.appendChild(defs);
        
        shapeNode = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        shapeNode.setAttribute('x1', '0');
        shapeNode.setAttribute('y1', '0');
        shapeNode.setAttribute('x2', '100%');
        shapeNode.setAttribute('y2', '100%');
        shapeNode.setAttribute('marker-end', `url(#arrowhead-${elemData.id})`);
    }

    if (shapeNode) {
        shapeNode.setAttribute('stroke', elemData.value.borderColor);
        shapeNode.setAttribute('stroke-width', elemData.value.borderWidth);
        shapeNode.setAttribute('fill', elemData.value.fillColor);
        // Force vector-effect so border doesn't scale weirdly if container is stretched, 
        // but for SVG rects without viewBox, stroke-width is absolute.
        shapeNode.style.vectorEffect = 'non-scaling-stroke';
        svg.appendChild(shapeNode);
    }
    
    wrapper.appendChild(svg);
}

document.addEventListener('shape-prop-change', (e) => {
    if (state.activeElement && state.activeElement.dataset.type === 'shape') {
        const id = state.activeElement.id;
        const pageObj = state.pagesState[state.currentPageNum - 1];
        if (pageObj) {
            const elData = pageObj.elements.find(el => el.id === id);
            if (elData && elData.type === 'shape') {
                elData.value[e.detail.prop] = e.detail.value;
                state.activeElement.dataset.shapeData = JSON.stringify(elData.value);
                renderShapeSVG(state.activeElement, elData);
                saveActivePageElements(); // ensure it saves to state correctly
            }
        }
    }
});

function addStickynoteElementToPage() {
    if (state.pagesState.length === 0) return;
    deselectAllElements();
    const id = `stickynote-${Date.now()}`;
    const newStickynoteElem = {
        id: id,
        type: 'stickynote',
        x: 35, y: 40, width: 25, height: 15,
        value: 'Nota baru...', fontSize: 16
    };
    createHtmlElement(newStickynoteElem);
    saveActivePageElements();
    setTimeout(() => { 
        const el = document.getElementById(id); 
        if(el) { 
            el.classList.add('selected'); 
            state.activeElement = el; 
            el.querySelector('.text-element-input').focus();
        } 
    }, 50);
}

// --- Mod Lukisan (Drawing Mode) ---
let isDrawing = false;
let currentPath = [];
let tempSvg = null;
let tempPath = null;

function toggleDrawingMode(mode) {
    if (state.drawingMode === mode) {
        state.drawingMode = null;
        dom.interactiveOverlay.classList.remove(`drawing-mode-${mode}`);
    } else {
        if (state.drawingMode) {
            dom.interactiveOverlay.classList.remove(`drawing-mode-${state.drawingMode}`);
        }
        state.drawingMode = mode;
        dom.interactiveOverlay.classList.add(`drawing-mode-${mode}`);
        deselectAllElements();
    }
}

function getPointerPos(e) {
    const rect = dom.interactiveOverlay.getBoundingClientRect();
    return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
    };
}

function initDrawingModeListeners() {
    dom.interactiveOverlay.addEventListener('mousedown', (e) => {
        if (!state.drawingMode) return;
    if (e.target !== dom.interactiveOverlay && !e.target.classList.contains('drawing-svg')) return; // Hanya lukis jika klik atas kanvas kosong
    
    isDrawing = true;
    const pos = getPointerPos(e);
    currentPath = [pos];
    
    // Create temporary SVG overlay for real-time drawing
    tempSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    tempSvg.style.position = 'absolute';
    tempSvg.style.top = '0';
    tempSvg.style.left = '0';
    tempSvg.style.width = '100%';
    tempSvg.style.height = '100%';
    tempSvg.style.pointerEvents = 'none';
    tempSvg.style.zIndex = '9999';
    
    tempPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    tempPath.setAttribute('stroke', state.drawingMode === 'eraser' ? '#ffffff' : '#000000');
    tempPath.setAttribute('stroke-width', state.drawingMode === 'eraser' ? '20' : '3');
    tempPath.setAttribute('fill', 'none');
    tempPath.setAttribute('stroke-linecap', 'round');
    tempPath.setAttribute('stroke-linejoin', 'round');
    
    tempPath.setAttribute('d', `M ${pos.x} ${pos.y}`);
    
    tempSvg.appendChild(tempPath);
    dom.interactiveOverlay.appendChild(tempSvg);
    });

    dom.interactiveOverlay.addEventListener('mousemove', (e) => {
        if (!isDrawing || !state.drawingMode) return;
        const pos = getPointerPos(e);
        currentPath.push(pos);
        
        const d = tempPath.getAttribute('d') + ` L ${pos.x} ${pos.y}`;
        tempPath.setAttribute('d', d);
    });

    dom.interactiveOverlay.addEventListener('mouseup', () => {
        if (!isDrawing) return;
        isDrawing = false;
        
        if (tempSvg) {
            tempSvg.remove();
            tempSvg = null;
        }
        
        if (currentPath.length < 2) return; // Too short to be a line
        
        // Calculate bounding box
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        currentPath.forEach(p => {
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
        });
        
        // Pad bounding box for stroke thickness
        const thickness = state.drawingMode === 'eraser' ? 20 : 3;
        const padding = thickness;
        minX -= padding; minY -= padding;
        maxX += padding; maxY += padding;
        
        const boxW = maxX - minX;
        const boxH = maxY - minY;
        
        // Generate normalized SVG path relative to the bounding box
        let pathData = '';
        currentPath.forEach((p, idx) => {
            const nx = p.x - minX;
            const ny = p.y - minY;
            if (idx === 0) pathData += `M ${nx} ${ny}`;
            else pathData += ` L ${nx} ${ny}`;
        });
        
        const overlayW = dom.interactiveOverlay.clientWidth;
        const overlayH = dom.interactiveOverlay.clientHeight;
        
        const id = `drawing-${Date.now()}`;
        const newDrawingElem = {
            id: id,
            type: 'drawing',
            x: (minX / overlayW) * 100,
            y: (minY / overlayH) * 100,
            width: (boxW / overlayW) * 100,
            height: (boxH / overlayH) * 100,
            value: {
                pathData: pathData,
                color: state.drawingMode === 'eraser' ? '#ffffff' : '#000000',
                thickness: thickness,
                width: boxW,
                height: boxH
            },
            fontSize: 16
        };
        
        createHtmlElement(newDrawingElem);
        saveActivePageElements();
    });

    dom.interactiveOverlay.addEventListener('mouseleave', () => {
        if (isDrawing) {
            // trigger mouseup manually if they leave canvas
            dom.interactiveOverlay.dispatchEvent(new Event('mouseup'));
        }
    });
}

export {
    saveActivePageElements,
    createHtmlElement,
    addStampElementToPage,
    addTextElementToPage,
    addWhiteoutElementToPage,
    addShapeElementToPage,
    addStickynoteElementToPage,
    toggleDrawingMode,
    initDrawingModeListeners,
    deselectAllElements
};