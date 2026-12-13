import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import bengali from '@fontsource/noto-sans-bengali/files/noto-sans-bengali-bengali-400-normal.woff2';
import bengaliBold from '@fontsource/noto-sans-bengali/files/noto-sans-bengali-bengali-700-normal.woff2';

let fonts;
function loadFonts() {
  fonts ??= Promise.all([[bengali, '400'], [bengaliBold, '700']].map(async ([url, weight]) => {
    const face = new FontFace('OvaCare Bengali PDF', 'url("' + url + '")', {
      weight, unicodeRange: 'U+0980-09FF',
    });
    document.fonts.add(await face.load());
  }));
  return fonts;
}

export async function renderVisitPdf(sheet) {
  await loadFonts();
  const clone = sheet.cloneNode(true);
  Object.assign(clone.style, {
    position: 'absolute', zIndex: '-1', top: '0', left: '0', width: '730px', maxWidth: 'none',
    boxSizing: 'border-box', padding: '26px', margin: '0', background: '#fff',
    color: '#271c28', fontFamily: '"OvaCare Bengali PDF", system-ui, sans-serif',
  });
  document.body.append(clone);
  try {
    await document.fonts.ready;
    const top = clone.getBoundingClientRect().top;
    const breaks = [...clone.querySelectorAll('section, p, li, tr, footer')]
      .map(node => node.getBoundingClientRect().bottom - top).sort((a, b) => a - b);
    const scale = 1.5;
    const capture = await html2canvas(clone, {
      backgroundColor: '#fff', scale, width: 730, windowWidth: 1000, useCORS: false, logging: false,
    });
    const pdf = new jsPDF({ format: 'a4', unit: 'mm', compress: true });
    pdf.setProperties({ title: 'OvaCare Doctor Visit Summary' });
    const printableWidth = 186;
    const maxSlice = Math.floor(capture.width * (270 / printableWidth));
    let start = 0;
    while (start < capture.height) {
      const limit = Math.min(start + maxSlice, capture.height);
      const preferred = breaks.map(point => Math.round(point * scale))
        .filter(point => point >= start + maxSlice * 0.72 && point < limit).at(-1);
      const end = limit === capture.height ? limit : preferred ?? limit;
      const slice = document.createElement('canvas');
      slice.width = capture.width;
      slice.height = end - start;
      slice.getContext('2d').drawImage(capture, 0, start, slice.width, slice.height, 0, 0, slice.width, slice.height);
      if (start) pdf.addPage();
      pdf.addImage(slice.toDataURL('image/jpeg', 0.94), 'JPEG', 12, 12, printableWidth,
        printableWidth * slice.height / slice.width, undefined, 'FAST');
      start = end;
    }
    return pdf.output('datauristring').split(',')[1];
  } finally {
    clone.remove();
  }
}
