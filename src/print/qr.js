/**
 * QR codes for printed sheets, drawn in the browser: no network, so printing
 * works offline. A phone camera pointed at the code opens the page it names.
 */

import qrcode from 'qrcode-generator';

/** The QR modules for `text`: a square grid of booleans (true = dark). Type 0 picks the smallest size that fits. */
export function qrMatrix(text, level = 'M') {
  const qr = qrcode(0, level);
  qr.addData(text, 'Byte');
  qr.make();
  const size = qr.getModuleCount();
  return Array.from({ length: size }, (_, row) => Array.from({ length: size }, (_, col) => qr.isDark(row, col)));
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * An SVG of the code, with the 4-module quiet zone scanners need. Dark modules
 * are drawn as one path, so the code stays crisp at any print size.
 */
export function qrSvg(text, { label = 'QR code' } = {}) {
  const matrix = qrMatrix(text);
  const quiet = 4;
  const size = matrix.length + quiet * 2;
  let d = '';
  matrix.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) d += `M${x + quiet} ${y + quiet}h1v1h-1z`;
    })
  );
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${size} ${size}`);
  svg.setAttribute('class', 'qr');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  svg.setAttribute('shape-rendering', 'crispEdges');
  const background = document.createElementNS(SVG_NS, 'rect');
  background.setAttribute('width', String(size));
  background.setAttribute('height', String(size));
  background.setAttribute('fill', '#fff');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('fill', '#000');
  svg.append(background, path);
  return svg;
}
