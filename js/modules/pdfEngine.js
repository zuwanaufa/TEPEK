
import { state, setCurrentPageNum, incrementSourcePdfCounter } from './state.js';
import { dom, updateStatus, updateEditingStates, updateStatusBarInfo, updateThumbnails } from './ui.js';
import { saveActivePageElements, createHtmlElement } from './canvasEditor.js';
import { t } from './i18n.js';

// Utiliti dataURLtoUint8Array (helper local)
function dataURLtoUint8Array(dataurl) {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return { bytes: u8arr, mime: mime };
}

async function processPdfUpload(file, isMerge) {
        if (file.type !== "application/pdf") {
            alert("Ralat: Sila muat naik fail berformat PDF sahaja.");
            return;
        }

        // Auto-simpan elemen halaman aktif sedia ada (jika ada) sebelum bertukar
        if (state.pagesState.length > 0) {
            saveActivePageElements();
        }

        updateStatus(`Memproses fail PDF: ${file.name}...`);
        
        try {
            const arrayBuffer = await file.arrayBuffer();
            const bytes = new Uint8Array(arrayBuffer);
            
            // Sediakan salinan bytes untuk PDF.js kerana pemilikan ArrayBuffer akan dipindahkan ke worker thread
            const bytesCopyForPdfjs = new Uint8Array(bytes.buffer.slice(0));
            
            // Muatkan dengan PDF.js
            const pdfDoc = await pdfjsLib.getDocument({ data: bytesCopyForPdfjs }).promise;
            
            if (!isMerge) {
                // Mod Buka Fail Baru: Bersihkan state dokumen sebelumnya
                state.sourcePdfs = [];
                state.pagesState = [];
                state.sourcePdfCounter = 0;
            }
            
            const index = state.sourcePdfCounter++;
            
            state.sourcePdfs.push({
                index: index,
                name: file.name,
                bytes: bytes,
                pdfDoc: pdfDoc
            });

            const startPageIndex = state.pagesState.length;

            // Masukkan setiap halaman ke state.pagesState beserta putaran asal dari PDF.js
            for (let i = 0; i < pdfDoc.numPages; i++) {
                const page = await pdfDoc.getPage(i + 1);
                state.pagesState.push({
                    id: `p-${index}-${i}-${Math.random().toString(36).substr(2, 9)}`,
                    sourcePdfIndex: index,
                    pageIndex: i,
                    rotation: page.rotate || 0,
                    elements: []
                });
            }

            if (!isMerge) {
                // Mod Buka Fail Baru
                state.currentPageNum = 1;
                dom.statusFilename.textContent = `Fail: ${file.name}`;
            } else {
                // Mod Tambah / Gabung Fail
                state.currentPageNum = startPageIndex + 1;
                updateStatus(`Berjaya menggabungkan halaman dari ${file.name}`);
            }

            // Aktifkan butang suntingan
            updateEditingStates(true);
            
            // Sembunyikan Drag Drop, paparkan Canvas
            dom.dragDropZone.style.display = 'none';
            dom.canvasFrame.style.display = 'flex';

            renderPage(state.currentPageNum);
            updateThumbnails();
            updateStatusBarInfo();

        } catch (error) {
            console.error("Ralat pemprosesan PDF:", error);
            alert("Gagal memproses fail PDF. Pastikan fail tidak rosak.");
            updateStatus("Ralat memproses fail PDF.");
        }
    }

async function renderPage(pageNum) {
        if (state.pagesState.length === 0) return;
        
        const pageStateObj = state.pagesState[pageNum - 1];
        const sourcePdf = state.sourcePdfs.find(p => p.index === pageStateObj.sourcePdfIndex);
        
        try {
            updateStatus(`Melukis halaman ${pageNum}...`);
            const page = await sourcePdf.pdfDoc.getPage(pageStateObj.pageIndex + 1);
            
            // Tetapkan saiz render
            const currentRotation = pageStateObj.rotation || 0;
            const viewport = page.getViewport({ scale: state.zoomScale, rotation: currentRotation });
            dom.pdfRenderCanvas.width = viewport.width;
            dom.pdfRenderCanvas.height = viewport.height;
            
            dom.canvasContainer.style.width = `${viewport.width}px`;
            dom.canvasContainer.style.height = `${viewport.height}px`;

            const renderContext = {
                canvasContext: dom.pdfRenderCanvas.getContext('2d'),
                viewport: viewport
            };
            
            await page.render(renderContext).promise;
            
            // Bersihkan dan render overlay elements
            dom.interactiveOverlay.innerHTML = '';
            pageStateObj.elements.forEach(elem => {
                createHtmlElement(elem);
            });

            // Kemaskini status navigasi
            dom.pageIndicator.textContent = `Halaman: ${pageNum} / ${state.pagesState.length}`;
            updateStatus(`Halaman ${pageNum} dimuatkan.`);
            
            // Tandakan thumbnail aktif
            document.querySelectorAll('.thumb-card').forEach(card => card.classList.remove('active'));
            const activeCard = document.getElementById(`thumb-card-${pageNum - 1}`);
            if (activeCard) activeCard.classList.add('active');

        } catch (error) {
            console.error("Ralat melukis halaman PDF:", error);
            updateStatus("Ralat melukis halaman.");
        }
    }

function deletePage(index) {
        if (state.pagesState.length <= 1) {
            alert("Ralat: Dokumen mestilah mempunyai sekurang-kurangnya satu muka surat.");
            return;
        }
        
        if (confirm(`Adakah anda pasti mahu memadam Halaman ${index + 1}?`)) {
            saveActivePageElements();
            state.pagesState.splice(index, 1);
            
            // Adjust current page pointer
            if (state.currentPageNum > state.pagesState.length) {
                state.currentPageNum = state.pagesState.length;
            }
            
            renderPage(state.currentPageNum);
            updateThumbnails();
            updateStatusBarInfo();
            updateStatus(`Halaman ${index + 1} dipadam.`);
        }
    }

async function exportPdfResult() {
        if (state.pagesState.length === 0) return;
        
        saveActivePageElements(); // Pastikan suntingan halaman aktif terkini disimpan
        updateStatus("Menyusun fail PDF baharu...");

        function getNativeCoords(elem, cropBox, pageRotation) {
            const cropX = cropBox.x;
            const cropY = cropBox.y;
            const cropW = cropBox.width;
            const cropH = cropBox.height;

            // Dimensi visual halaman yang dipaparkan pada skrin
            let W_vis, H_vis;
            if (pageRotation === 90 || pageRotation === 270) {
                W_vis = cropH;
                H_vis = cropW;
            } else {
                W_vis = cropW;
                H_vis = cropH;
            }

            // Koordinat visual dalam unit poin (PDF points)
            let vx = (elem.x / 100) * W_vis;
            let vy = (elem.y / 100) * H_vis;
            let vw = (elem.width / 100) * W_vis;
            let vh = (elem.height / 100) * H_vis;

            // Kompensasi offset visual untuk cop (1px sempadan + 2px padding = 3px visual)
            const stampVisualOffset = 3.0; 
            const stampNativeOffset = stampVisualOffset / state.zoomScale;
            if (elem.type === 'stamp') {
                vx += stampNativeOffset;
                vy += stampNativeOffset;
                vw -= (stampNativeOffset * 2);
                vh -= (stampNativeOffset * 2);
            }

            let pdfX, pdfY;

            if (pageRotation === 0) {
                pdfX = cropX + vx;
                pdfY = cropY + cropH - vy - vh;
            } else if (pageRotation === 90) {
                pdfX = cropX + vy + vh;
                pdfY = cropY + vx;
            } else if (pageRotation === 180) {
                pdfX = cropX + cropW - vx;
                pdfY = cropY + vy + vh; 
            } else if (pageRotation === 270) {
                pdfX = cropX + cropW - vy - vh;
                pdfY = cropY + cropH - vx;
            }

            // Element rotation calculation
            let elemRotation = elem.rotation || 0;
            // PDF rotation is counter-clockwise, CSS is clockwise.
            let totalRotDeg = pageRotation - elemRotation;
            
            let finalX = pdfX;
            let finalY = pdfY;

            if (elemRotation !== 0) {
                // Determine absolute center of the object (if it wasn't rotated by elemRotation)
                const a0 = pageRotation * (Math.PI / 180);
                const Cx = pdfX + (vw / 2) * Math.cos(a0) - (vh / 2) * Math.sin(a0);
                const Cy = pdfY + (vw / 2) * Math.sin(a0) + (vh / 2) * Math.cos(a0);

                // Find the new bottom-left coordinate so that rotating it by totalRotDeg keeps the center at Cx, Cy
                const a = totalRotDeg * (Math.PI / 180);
                finalX = Cx - ((vw / 2) * Math.cos(a) - (vh / 2) * Math.sin(a));
                finalY = Cy - ((vw / 2) * Math.sin(a) + (vh / 2) * Math.cos(a));
            }

            return {
                x: finalX,
                y: finalY,
                width: vw,
                height: vh,
                rotation: totalRotDeg
            };
        }

        try {
            // Cipta dokumen PDF kosong menggunakan pdf-lib
            const mergedPdf = await PDFLib.PDFDocument.create();
            
            // Embed font standard Helvetica
            const fontHelvetica = await mergedPdf.embedFont(PDFLib.StandardFonts.Helvetica);
            const fontHelveticaBold = await mergedPdf.embedFont(PDFLib.StandardFonts.HelveticaBold);
            const fontHelveticaOblique = await mergedPdf.embedFont(PDFLib.StandardFonts.HelveticaOblique);
            const fontHelveticaBoldOblique = await mergedPdf.embedFont(PDFLib.StandardFonts.HelveticaBoldOblique);

            // Muatkan semua dokumen sumber sekali sahaja untuk mengoptimumkan memori dan kelajuan
            const loadedDocs = {};
            for (const src of state.sourcePdfs) {
                try {
                    // Gunakan salinan buffer bagi mengelakkan sebarang isu manipulasi berkembar
                    const bytesCopy = new Uint8Array(src.bytes.buffer.slice(0));
                    loadedDocs[src.index] = await PDFLib.PDFDocument.load(bytesCopy);
                } catch (loadErr) {
                    console.error(`Gagal memuatkan dokumen sumber indeks ${src.index}:`, loadErr);
                }
            }

            // Proses setiap halaman secara berturut-turut
            for (let i = 0; i < state.pagesState.length; i++) {
                const pageState = state.pagesState[i];
                const srcDoc = loadedDocs[pageState.sourcePdfIndex];
                
                if (!srcDoc) {
                    console.error(`Gagal mencari dokumen sumber untuk halaman ${i + 1}`);
                    continue;
                }
                
                // Salin halaman mengikut indeks
                const [copiedPage] = await mergedPdf.copyPages(srcDoc, [pageState.pageIndex]);
                mergedPdf.addPage(copiedPage);

                // Dapatkan CropBox dan Putaran Halaman Asal
                const cropBox = copiedPage.getCropBox();
                const originalRotation = copiedPage.getRotation().angle || 0;
                const userRotation = pageState.rotation || 0;
                
                // Jumlah putaran akhir (0, 90, 180, 270)
                const totalRotation = (originalRotation + userRotation) % 360;
                
                // Gunakan putaran baharu pada PDF
                copiedPage.setRotation(PDFLib.degrees(totalRotation));
                
                const cropW = cropBox.width;
                const cropH = cropBox.height;

                // getNativeCoords menggunakan userRotation kerana ia memetakan piksel visual ke kotak asal (selepas originalRotation)
                // Oleh sebab pdf.js viewport.width/height sudah pun mengambil kira originalRotation, userRotation adalah offset tambahan.
                // Bagi memastikan koordinat tepat, kita hantar totalRotation ke getNativeCoords
                for (const elem of pageState.elements) {
                    const coords = getNativeCoords(elem, cropBox, totalRotation);

                    if (elem.type === 'text') {
                        try {
                            // Lukis teks
                            const fontSizeVal = parseInt(elem.fontSize) || 16;
                            const finalFontSize = fontSizeVal / state.zoomScale; // Skala piksel skrin kepada poin native
                            
                            // Offset padding visual dalam unit poin
                            const textVisualOffset = 4.0;
                            const dx = textVisualOffset / state.zoomScale;
                            const dy = dx + 0.825 * finalFontSize; // Tambah ascent Helvetica & half-leading untuk baseline
                            
                            const textVal = (elem.value !== undefined && elem.value !== null) ? String(elem.value) : "";
                            
                            // Had lebar teks untuk auto-wrap
                            const maxWidth = Math.max(10, coords.width - (8 / state.zoomScale));
                            
                            let currentFont = fontHelvetica;
                            if (elem.fontWeight === 'bold' && elem.fontStyle === 'italic') {
                                currentFont = fontHelveticaBoldOblique;
                            } else if (elem.fontWeight === 'bold' || elem.fontWeight === '700') {
                                currentFont = fontHelveticaBold;
                            } else if (elem.fontStyle === 'italic') {
                                currentFont = fontHelveticaOblique;
                            }

                            let r = 0, g = 0, b = 0;
                            if (elem.color && elem.color.startsWith('#')) {
                                const hex = elem.color.replace('#', '');
                                r = parseInt(hex.substring(0, 2), 16) / 255;
                                g = parseInt(hex.substring(2, 4), 16) / 255;
                                b = parseInt(hex.substring(4, 6), 16) / 255;
                            }
                            
                            // Fungsi pembungkusan teks (auto-wrap) menggunakan metrik fon sebenar
                            const lines = [];
                            const paragraphs = textVal.split('\n');
                            for (const paragraph of paragraphs) {
                                if (paragraph.trim() === '') {
                                    lines.push('');
                                    continue;
                                }
                                const words = paragraph.split(' ');
                                let currentLine = '';
                                for (const word of words) {
                                    if (word === '') {
                                        currentLine += ' ';
                                        continue;
                                    }
                                    const testLine = currentLine ? currentLine + ' ' + word : word;
                                    const testWidth = currentFont.widthOfTextAtSize(testLine, finalFontSize);
                                    if (testWidth > maxWidth && currentLine) {
                                        lines.push(currentLine);
                                        currentLine = word;
                                    } else {
                                        currentLine = testLine;
                                    }
                                }
                                if (currentLine) {
                                    lines.push(currentLine);
                                }
                            }

                            for (let j = 0; j < lines.length; j++) {
                                const lineText = lines[j];
                                const lineOffsetY = dy + j * (1.2 * finalFontSize); // Jarak baris (line-height: 1.2)
                                
                                let alignOffset = 0;
                                const lineWidth = currentFont.widthOfTextAtSize(lineText, finalFontSize);
                                if (elem.textAlign === 'center') {
                                    alignOffset = (maxWidth - lineWidth) / 2;
                                    if (alignOffset < 0) alignOffset = 0;
                                } else if (elem.textAlign === 'right') {
                                    alignOffset = maxWidth - lineWidth;
                                    if (alignOffset < 0) alignOffset = 0;
                                }

                                let textX = coords.x;
                                let textY = coords.y;

                                if (pageRotation === 0) {
                                    textX = coords.x + dx + alignOffset;
                                    textY = coords.y + coords.height - lineOffsetY;
                                } else if (pageRotation === 90) {
                                    textX = coords.x - coords.height + lineOffsetY;
                                    textY = coords.y + dx + alignOffset;
                                } else if (pageRotation === 180) {
                                    textX = coords.x - dx - alignOffset;
                                    textY = coords.y - coords.height + lineOffsetY;
                                } else if (pageRotation === 270) {
                                    textX = coords.x + coords.height - lineOffsetY;
                                    textY = coords.y - dx - alignOffset;
                                }

                                const drawOptions = {
                                    x: textX,
                                    y: textY,
                                    size: finalFontSize,
                                    font: currentFont,
                                    color: PDFLib.rgb(r, g, b),
                                    rotate: PDFLib.degrees(coords.rotation)
                                };

                                try {
                                    copiedPage.drawText(lineText, drawOptions);
                                } catch (utf8Error) {
                                    console.warn("Teks mengandungi aksara tidak disokong, menggunakan fallback ASCII:", utf8Error);
                                    const cleanText = lineText.replace(/[^\x20-\x7E\s]/g, "?");
                                    copiedPage.drawText(cleanText, drawOptions);
                                }
                                
                                if (elem.textDecoration === 'underline') {
                                    const yOffset = finalFontSize * -0.2;
                                    const thickness = Math.max(1, finalFontSize * 0.05);
                                    let startX = textX, startY = textY, endX = textX, endY = textY;
                                    if (pageRotation === 0) {
                                        startY += yOffset; endY += yOffset;
                                        endX += lineWidth;
                                    } else if (pageRotation === 90) {
                                        startX -= yOffset; endX -= yOffset;
                                        endY += lineWidth;
                                    } else if (pageRotation === 180) {
                                        startY -= yOffset; endY -= yOffset;
                                        endX -= lineWidth;
                                    } else if (pageRotation === 270) {
                                        startX += yOffset; endX += yOffset;
                                        endY -= lineWidth;
                                    }
                                    copiedPage.drawLine({
                                        start: { x: startX, y: startY },
                                        end: { x: endX, y: endY },
                                        thickness: thickness,
                                        color: PDFLib.rgb(r, g, b)
                                    });
                                }
                            }
                        } catch (errTxt) {
                            console.error("Gagal melukis elemen teks:", errTxt);
                        }

                    } else if (elem.type === 'stamp') {
                        // Lukis imej
                        try {
                            const { bytes, mime } = dataURLtoUint8Array(elem.value);
                            let embeddedImg;
                            
                            if (mime === 'image/png') {
                                embeddedImg = await mergedPdf.embedPng(bytes);
                            } else {
                                embeddedImg = await mergedPdf.embedJpg(bytes);
                            }

                            copiedPage.drawImage(embeddedImg, {
                                x: coords.x,
                                y: coords.y,
                                width: coords.width,
                                height: coords.height,
                                rotate: PDFLib.degrees(coords.rotation)
                            });
                        } catch (errImg) {
                            console.error("Gagal melukis imej cop:", errImg);
                        }
                    } else if (elem.type === 'whiteout') {
                        try {
                            copiedPage.drawRectangle({
                                x: coords.x,
                                y: coords.y,
                                width: coords.width,
                                height: coords.height,
                                color: PDFLib.rgb(1, 1, 1),
                                rotate: PDFLib.degrees(coords.rotation)
                            });
                        } catch (errWhiteout) {
                            console.error("Gagal melukis pemadam putih:", errWhiteout);
                        }
                    } else if (elem.type === 'shape') {
                        try {
                            const val = elem.value || {};
                            
                            const parseColor = (hex) => {
                                if (!hex || hex === 'transparent') return undefined;
                                const h = hex.replace('#', '');
                                return PDFLib.rgb(
                                    parseInt(h.substring(0, 2), 16) / 255,
                                    parseInt(h.substring(2, 4), 16) / 255,
                                    parseInt(h.substring(4, 6), 16) / 255
                                );
                            };
                            
                            const bColor = parseColor(val.borderColor);
                            const fColor = parseColor(val.fillColor);
                            const bWidth = val.borderWidth || 2;
                            const opacity = val.opacity !== undefined ? val.opacity : 1;

                            if (val.shapeType === 'rectangle') {
                                copiedPage.drawRectangle({
                                    x: coords.x, y: coords.y, width: coords.width, height: coords.height,
                                    borderColor: bColor, color: fColor, borderWidth: bWidth,
                                    opacity: opacity, borderOpacity: opacity,
                                    rotate: PDFLib.degrees(coords.rotation)
                                });
                            } else if (val.shapeType === 'ellipse') {
                                copiedPage.drawEllipse({
                                    x: coords.x + coords.width / 2, y: coords.y + coords.height / 2,
                                    xScale: coords.width / 2, yScale: coords.height / 2,
                                    borderColor: bColor, color: fColor, borderWidth: bWidth,
                                    opacity: opacity, borderOpacity: opacity,
                                    rotate: PDFLib.degrees(coords.rotation)
                                });
                            } else if (val.shapeType === 'line' || val.shapeType === 'arrow') {
                                // Calculate start and end based on rotation
                                // If 0 deg, line goes from top-left to bottom-right of the bounding box
                                // Wait, the UI draws a line from top-left (0,0) to bottom-right (100%,100%)
                                // So start = (x, y + height), end = (x + width, y)
                                copiedPage.drawLine({
                                    start: { x: coords.x, y: coords.y + coords.height },
                                    end: { x: coords.x + coords.width, y: coords.y },
                                    color: bColor || PDFLib.rgb(0,0,0), thickness: bWidth,
                                    opacity: opacity
                                });
                                // Arrow head is omitted for simplicity in PDF export for now
                            }
                        } catch (errShape) {
                            console.error("Gagal melukis bentuk:", errShape);
                        }
                    } else if (elem.type === 'stickynote') {
                        try {
                            // Lukis latar belakang kuning
                            let r = 255/255, g = 250/255, b = 205/255; // #fffacd
                            copiedPage.drawRectangle({
                                x: coords.x,
                                y: coords.y,
                                width: coords.width,
                                height: coords.height,
                                color: PDFLib.rgb(r, g, b),
                                borderColor: PDFLib.rgb(230/255, 211/255, 133/255), // #e6d385
                                borderWidth: 1,
                                rotate: PDFLib.degrees(coords.rotation)
                            });
                            
                            // Lukis teks stickynote
                            const fontSizeVal = parseInt(elem.fontSize) || 16;
                            const finalFontSize = fontSizeVal / state.zoomScale;
                            const textVisualOffset = 4.0;
                            const dx = textVisualOffset / state.zoomScale;
                            const dy = dx + 0.825 * finalFontSize;
                            
                            const textVal = (elem.value !== undefined && elem.value !== null) ? String(elem.value) : "";
                            const maxWidth = Math.max(10, coords.width - (8 / state.zoomScale));
                            
                            let currentFont = fontHelvetica;
                            if (elem.fontWeight === 'bold' && elem.fontStyle === 'italic') currentFont = fontHelveticaBoldOblique;
                            else if (elem.fontWeight === 'bold' || elem.fontWeight === '700') currentFont = fontHelveticaBold;
                            else if (elem.fontStyle === 'italic') currentFont = fontHelveticaOblique;

                            let tr = 0, tg = 0, tb = 0;
                            if (elem.color && elem.color.startsWith('#')) {
                                const hex = elem.color.replace('#', '');
                                tr = parseInt(hex.substring(0, 2), 16) / 255;
                                tg = parseInt(hex.substring(2, 4), 16) / 255;
                                tb = parseInt(hex.substring(4, 6), 16) / 255;
                            }
                            
                            const lines = [];
                            for (const paragraph of textVal.split('\n')) {
                                if (paragraph.trim() === '') { lines.push(''); continue; }
                                let currentLine = '';
                                for (const word of paragraph.split(' ')) {
                                    if (word === '') { currentLine += ' '; continue; }
                                    const testLine = currentLine ? currentLine + ' ' + word : word;
                                    if (currentFont.widthOfTextAtSize(testLine, finalFontSize) > maxWidth && currentLine) {
                                        lines.push(currentLine); currentLine = word;
                                    } else { currentLine = testLine; }
                                }
                                if (currentLine) lines.push(currentLine);
                            }

                            for (let j = 0; j < lines.length; j++) {
                                const lineText = lines[j];
                                const lineOffsetY = dy + j * (1.2 * finalFontSize);
                                
                                let alignOffset = 0;
                                const lineWidth = currentFont.widthOfTextAtSize(lineText, finalFontSize);
                                if (elem.textAlign === 'center') alignOffset = Math.max(0, (maxWidth - lineWidth) / 2);
                                else if (elem.textAlign === 'right') alignOffset = Math.max(0, maxWidth - lineWidth);

                                let textX = coords.x, textY = coords.y;
                                if (pageRotation === 0) { textX = coords.x + dx + alignOffset; textY = coords.y + coords.height - lineOffsetY; }
                                else if (pageRotation === 90) { textX = coords.x - coords.height + lineOffsetY; textY = coords.y + dx + alignOffset; }
                                else if (pageRotation === 180) { textX = coords.x - dx - alignOffset; textY = coords.y - coords.height + lineOffsetY; }
                                else if (pageRotation === 270) { textX = coords.x + coords.height - lineOffsetY; textY = coords.y - dx - alignOffset; }

                                const drawOptions = { x: textX, y: textY, size: finalFontSize, font: currentFont, color: PDFLib.rgb(tr, tg, tb), rotate: PDFLib.degrees(coords.rotation) };
                                try { copiedPage.drawText(lineText, drawOptions); } 
                                catch (err) { copiedPage.drawText(lineText.replace(/[^\x20-\x7E\s]/g, "?"), drawOptions); }
                            }
                        } catch (errSticky) {
                            console.error("Gagal melukis stickynote:", errSticky);
                        }
                    } else if (elem.type === 'drawing') {
                        try {
                            const scaleX = coords.width / elem.value.width;
                            const scaleY = coords.height / elem.value.height;
                            let hex = elem.value.color || '#000000';
                            let dr = parseInt(hex.substring(1, 3), 16) / 255;
                            let dg = parseInt(hex.substring(3, 5), 16) / 255;
                            let db = parseInt(hex.substring(5, 7), 16) / 255;
                            
                            copiedPage.drawSvgPath(elem.value.pathData, {
                                x: coords.x,
                                y: coords.y + coords.height, // drawSvgPath is top-left based relative to given y
                                scale: scaleX, // Assuming uniform scaling or at least scaling to fit
                                borderColor: PDFLib.rgb(dr, dg, db),
                                borderWidth: (elem.value.thickness * scaleX) / state.zoomScale
                            });
                        } catch (errDrawing) {
                            console.error("Gagal melukis SVG drawing:", errDrawing);
                        }
                    }
                }
            }

            // Simpan dokumen PDF baharu
            updateStatus("Mengeksport data PDF...");
            const finalPdfBytes = await mergedPdf.save();

            // Sediakan muat turun
            const blob = new Blob([finalPdfBytes], { type: 'application/pdf' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            
            // Namakan fail output dengan tambahan suffix '_tepek'
            const originalName = state.sourcePdfs[0]?.name || "surat";
            const newName = originalName.replace(/\.[^/.]+$/, "") + "_tepek.pdf";
            
            link.download = newName;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            updateStatus(`Berjaya disimpan sebagai: ${newName}`);
            alert(`Fail PDF anda berjaya disimpan sebagai "${newName}".`);

        } catch (error) {
            console.error("Ralat mengeksport PDF:", error);
            alert("Ralat: Gagal menyimpan fail PDF. Pastikan kandungan tidak rosak.");
            updateStatus(t("statusExportFail"));
        }
    }

export { processPdfUpload, renderPage, deletePage, exportPdfResult };