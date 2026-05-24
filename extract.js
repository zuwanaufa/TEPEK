const fs = require('fs');
const code = fs.readFileSync('js/app.js', 'utf8');

function extractFunc(name) {
    let idx = code.indexOf('function ' + name);
    if (idx === -1) {
        idx = code.indexOf('async function ' + name);
        if (idx === -1) return null;
    }
    let braceCount = 0;
    let started = false;
    for (let i = idx; i < code.length; i++) {
        if (code[i] === '{') { braceCount++; started = true; }
        if (code[i] === '}') { braceCount--; }
        if (started && braceCount === 0) return code.substring(idx, i + 1);
    }
}

// 1. canvasEditor.js
const canvasEditorCode = `
import { state, setActiveElement } from './state.js';
import { dom, updateThumbnails } from './ui.js';

` + 
extractFunc('saveActivePageElements') + '\n\n' +
extractFunc('createHtmlElement') + '\n\n' +
extractFunc('deselectAllElements') + '\n\n' +
extractFunc('setupDragAndResize') + '\n\n' +
extractFunc('addTextElementToPage') + '\n\n' +
extractFunc('addStampElementToPage') + '\n\n' +
`export { saveActivePageElements, createHtmlElement, deselectAllElements, setupDragAndResize, addTextElementToPage, addStampElementToPage };`;

fs.writeFileSync('js/modules/canvasEditor.js', canvasEditorCode);
console.log('canvasEditor.js created');

// 2. pdfEngine.js
const pdfEngineCode = `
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

` +
extractFunc('processPdfUpload') + '\n\n' +
extractFunc('renderPage') + '\n\n' +
extractFunc('deletePage') + '\n\n' +
extractFunc('exportPdfResult') + '\n\n' +
`export { processPdfUpload, renderPage, deletePage, exportPdfResult };`;

fs.writeFileSync('js/modules/pdfEngine.js', pdfEngineCode);
console.log('pdfEngine.js created');
