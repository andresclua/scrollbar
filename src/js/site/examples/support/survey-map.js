// Renders a fictional survey sheet: hypsometric fill + contours on a capped canvas, and a crisp SVG overlay
// (neat line, grid references, landmarks, compass, scale bar, cartouche). Deterministic for a given seed.
import { mulberry32, sampleField, contourSegments, canvasScale } from './terrain.js';

export const MAP = { width: 2200, height: 1500, cell: 8, seed: 1907, grid: 200, margin: 28 };
const PIXEL_BUDGET = 8e6; // backing-store pixels (~32 MB): 2200x1500 renders at 1.6x on a 2x screen

const PEAKS = ['Mt. Ossery', 'Calder Peak', 'Brannoch Tor', 'The Harrow', 'Skellan Fell', 'Vey Ridge'];
const TOWNS = ['Port Aske', 'Lowmere', 'Saint Ide', 'Carrow Quay', 'Fennick'];
const WATERS = ['Sound of Vell', 'Mirrin Bay', 'The Narrows'];

const BANDS = [
    [-0.3, [150, 186, 194]],
    [-0.12, [172, 203, 207]],
    [0, [196, 219, 218]],
    [0.1, [233, 228, 205]],
    [0.25, [221, 226, 192]],
    [0.4, [205, 214, 172]],
    [0.55, [217, 202, 160]],
    [0.72, [204, 182, 140]],
    [Infinity, [228, 219, 200]],
];
const bandColor = (v) => BANDS.find(([max]) => v < max)[1];

export const gridRef = (x, y) => `${String.fromCharCode(65 + Math.max(0, Math.floor(x / MAP.grid)))}${Math.max(0, Math.floor(y / MAP.grid)) + 1}`;

// Areas kept free for the map furniture (compass, cartouche, scale bar).
const FURNITURE = [
    { x: MAP.width - 300, y: 40, w: 260, h: 260 },
    { x: MAP.width - 470, y: MAP.height - 230, w: 440, h: 200 },
    { x: 40, y: MAP.height - 130, w: 460, h: 100 },
];
const free = (x, y, pad = 60) =>
    x > 110 && y > 90 && x < MAP.width - 110 && y < MAP.height - 90 &&
    !FURNITURE.some((f) => x > f.x - pad && x < f.x + f.w + pad && y > f.y - pad && y < f.y + f.h + pad);

function pick(cands, spacing, max) {
    const out = [];
    for (const p of cands) {
        if (out.length >= max) break;
        if (free(p.x, p.y) && out.every((o) => Math.hypot(o.x - p.x, o.y - p.y) >= spacing)) out.push(p);
    }
    return out;
}

function features(field) {
    const { cols, rows, cell, values } = field;
    const v = (c, r) => values[r * cols + c];
    const rand = mulberry32(MAP.seed ^ 0x5bd1);
    const peaks = [];
    const coast = [];
    const deep = [];
    for (let r = 2; r < rows - 2; r++) {
        for (let c = 2; c < cols - 2; c++) {
            const h = v(c, r);
            const n = [v(c - 1, r), v(c + 1, r), v(c, r - 1), v(c, r + 1), v(c - 1, r - 1), v(c + 1, r + 1), v(c - 1, r + 1), v(c + 1, r - 1)];
            const p = { x: c * cell, y: r * cell, h };
            if (h > 0.45 && n.every((x) => h >= x)) peaks.push(p);
            if (h > 0.02 && h < 0.08 && n.some((x) => x < -0.01) && rand() < 0.08) coast.push(p);
            if (h < -0.32 && (c + r) % 5 === 0) deep.push(p);
        }
    }
    peaks.sort((a, b) => b.h - a.h);
    deep.sort((a, b) => a.h - b.h);
    return {
        peaks: pick(peaks, 320, PEAKS.length).map((p, i) => ({ ...p, name: PEAKS[i], metres: Math.round((p.h * 1500) / 10) * 10 })),
        towns: pick(coast, 380, TOWNS.length).map((p, i) => ({ ...p, name: TOWNS[i] })),
        waters: pick(deep, 520, WATERS.length).map((p, i) => ({ ...p, name: WATERS[i] })),
    };
}

function drawCanvas(canvas, field) {
    const { width: W, height: H } = MAP;
    const scale = canvasScale(W, H, window.devicePixelRatio, PIXEL_BUDGET);
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    const ctx = canvas.getContext('2d');
    if (!ctx) return scale;
    ctx.scale(scale, scale);

    // Fill: one pixel per sample, smoothed up to full size.
    const { cols, rows, cell, values } = field;
    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    const octx = off.getContext('2d');
    const img = octx.createImageData(cols, rows);
    values.forEach((h, i) => {
        const [r, g, b] = bandColor(h);
        img.data.set([r, g, b, 255], i * 4);
    });
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(off, -cell / 2, -cell / 2, cols * cell, rows * cell);

    const stroke = (level, color, width, dash = []) => {
        ctx.beginPath();
        for (const [x1, y1, x2, y2] of contourSegments(field, level)) {
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
        }
        ctx.setLineDash(dash);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
    };
    ctx.lineCap = 'round';
    [-0.05, -0.11, -0.19, -0.3].forEach((l, i) => stroke(l, `rgb(52 104 122 / ${0.42 - i * 0.07})`, 0.8, i ? [3, 4] : []));
    for (let i = 1, l = 0.08; l < 1.3; i++, l += 0.08) stroke(l, i % 4 === 0 ? 'rgb(122 78 38 / 0.75)' : 'rgb(122 78 38 / 0.38)', i % 4 === 0 ? 1.3 : 0.7);
    stroke(0, '#25343a', 1.6);
    return scale;
}

function svgOverlay(f) {
    const { width: W, height: H, grid: G, margin: M } = MAP;
    const parts = [];
    // Margin band with the neat line.
    parts.push(`<path d="M0 0H${W}V${H}H0Z M${M} ${M}V${H - M}H${W - M}V${M}Z" fill-rule="evenodd" class="m-paper"/>`);
    parts.push(`<rect x="${M}" y="${M}" width="${W - 2 * M}" height="${H - 2 * M}" class="m-neat"/>`);
    for (let x = G; x < W; x += G) parts.push(`<line x1="${x}" y1="${M}" x2="${x}" y2="${H - M}" class="m-grid"/>`);
    for (let y = G; y < H; y += G) parts.push(`<line x1="${M}" y1="${y}" x2="${W - M}" y2="${y}" class="m-grid"/>`);
    for (let i = 0; i * G < W; i++) {
        const x = Math.min(i * G + G / 2, W - M - 12);
        const ch = String.fromCharCode(65 + i);
        parts.push(`<text x="${x}" y="19" class="m-ref">${ch}</text><text x="${x}" y="${H - 9}" class="m-ref">${ch}</text>`);
    }
    for (let j = 0; j * G < H; j++) {
        const y = Math.min(j * G + G / 2, H - M - 8) + 4;
        parts.push(`<text x="14" y="${y}" class="m-ref">${j + 1}</text><text x="${W - 14}" y="${y}" class="m-ref">${j + 1}</text>`);
    }
    for (const w of f.waters) parts.push(`<text x="${w.x}" y="${w.y}" class="m-water">${w.name}</text>`);
    for (const p of f.peaks) {
        parts.push(`<path d="M${p.x} ${p.y - 8}l7 12h-14z" class="m-peak"/>`);
        parts.push(`<text x="${p.x}" y="${p.y + 22}" class="m-peak-name">${p.name}</text>`);
        parts.push(`<text x="${p.x}" y="${p.y + 37}" class="m-peak-h">${p.metres} m</text>`);
    }
    for (const t of f.towns) {
        parts.push(`<rect x="${t.x - 4}" y="${t.y - 4}" width="8" height="8" class="m-town"/>`);
        parts.push(`<text x="${t.x + 10}" y="${t.y + 4}" class="m-town-name">${t.name}</text>`);
    }
    // Compass rose.
    const [cx, cy] = [W - 170, 170];
    parts.push(
        `<g transform="translate(${cx} ${cy})" class="m-compass">` +
        `<circle r="74" class="m-c-ring"/><circle r="62" class="m-c-ring m-c-thin"/>` +
        [0, 90, 180, 270].map((a) => `<path d="M0 -70L9 -9L0 0Z" transform="rotate(${a})" class="m-c-dark"/><path d="M0 -70L-9 -9L0 0Z" transform="rotate(${a})" class="m-c-light"/>`).join('') +
        [45, 135, 225, 315].map((a) => `<path d="M0 -44L6 -6L-6 -6Z" transform="rotate(${a})" class="m-c-light"/>`).join('') +
        `<text y="-84" class="m-c-n">N</text></g>`
    );
    // Scale bar: 200 px = 1 km.
    const [sx, sy] = [70, H - 70];
    parts.push(
        `<g transform="translate(${sx} ${sy})" class="m-scale">` +
        [0, 1, 2, 3].map((i) => `<rect x="${i * 100}" y="0" width="100" height="8" class="${i % 2 ? 'm-s-light' : 'm-s-dark'}"/>`).join('') +
        [0, 1, 2, 3, 4].map((i) => `<text x="${i * 100}" y="26" class="m-s-label">${i * 0.5}</text>`).join('') +
        `<text x="400" y="-8" class="m-s-unit">km</text></g>`
    );
    // Cartouche.
    const [kx, ky] = [W - 440, H - 210];
    parts.push(
        `<g transform="translate(${kx} ${ky})" class="m-cartouche">` +
        `<rect width="390" height="160" class="m-k-box"/><rect x="6" y="6" width="378" height="148" class="m-k-inner"/>` +
        `<text x="195" y="52" class="m-k-title">ISLES OF VELL</text>` +
        `<text x="195" y="82" class="m-k-sub">Survey sheet 7 · grid squares of 1 km</text>` +
        `<text x="195" y="110" class="m-k-meta">Contours every 40 m · soundings in fathoms</text>` +
        `<text x="195" y="132" class="m-k-meta">Hydrographic Office of Vell · revised 1962</text></g>`
    );
    return `<svg class="c--canvas-x__overlay" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" focusable="false">${parts.join('')}</svg>`;
}

/** Builds the sheet inside `sheet` and returns { scale, features } for reporting. */
export function renderSurvey(sheet) {
    const field = sampleField({ seed: MAP.seed, width: MAP.width, height: MAP.height, cell: MAP.cell });
    const f = features(field);
    const canvas = document.createElement('canvas');
    canvas.className = 'c--canvas-x__terrain';
    const scale = drawCanvas(canvas, field);
    sheet.style.width = `${MAP.width}px`;
    sheet.style.height = `${MAP.height}px`;
    sheet.append(canvas);
    sheet.insertAdjacentHTML('beforeend', svgOverlay(f));
    return { scale, features: f };
}
