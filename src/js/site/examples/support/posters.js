// Fictional festival catalogue for the horizontal gallery. Each poster is a small inline SVG composition
// on a 300x420 sheet; the top 300px hold the art, the bottom is flat colour for the HTML type.

export const POSTERS = [
    { no: 'NCT-071', title: 'The Salt Hour', director: 'Inês Vardo', country: 'Portugal', year: 1974, minutes: 92, art: 'sun', bg: '#e8dcc4', ink: '#1f1a14', accent: '#d6452b' },
    { no: 'NCT-072', title: 'Concrete Psalm', director: 'Mirek Halas', country: 'Czechoslovakia', year: 1977, minutes: 104, art: 'grid', bg: '#2d3135', ink: '#c9cdd0', accent: '#f2c14e' },
    { no: 'NCT-073', title: 'Vertigo Station', director: 'Hana Orlov', country: 'Yugoslavia', year: 1979, minutes: 88, art: 'rings', bg: '#14325c', ink: '#f1ebe0', accent: '#ef7a4b' },
    { no: 'NCT-074', title: 'A Quiet Engine', director: 'Tomas Reul', country: 'West Germany', year: 1981, minutes: 117, art: 'stripes', bg: '#efe9dc', ink: '#24221e', accent: '#2f6f5e' },
    { no: 'NCT-075', title: 'Moths at Kiosk 9', director: 'Lucía Ferrán', country: 'Argentina', year: 1983, minutes: 96, art: 'rays', bg: '#1a1410', ink: '#f6e7c8', accent: '#f5b83d' },
    { no: 'NCT-076', title: 'Undertow', director: 'Aiko Mareda', country: 'Japan', year: 1984, minutes: 81, art: 'waves', bg: '#0f3d3a', ink: '#e4f1ea', accent: '#9fe0c9' },
    { no: 'NCT-077', title: 'Paper Lanterns, Burning', director: 'Oyelaran Bade', country: 'Nigeria', year: 1986, minutes: 109, art: 'arcs', bg: '#7a1f1c', ink: '#f8e6cf', accent: '#f6b04a' },
    { no: 'NCT-078', title: 'Northbound, Last Train', director: 'Saga Lindqvist', country: 'Sweden', year: 1988, minutes: 99, art: 'rails', bg: '#d8dde0', ink: '#141a1f', accent: '#c2312a' },
    { no: 'NCT-079', title: 'Glasshouse', director: 'Paulo Remedi', country: 'Brazil', year: 1989, minutes: 112, art: 'prism', bg: '#20183a', ink: '#efe6ff', accent: '#5fd3c8' },
];

const r = (n) => Math.round(n * 10) / 10;
const range = (n) => Array.from({ length: n }, (_, i) => i);

const ART = {
    // Sun sinking into a striped sea, with its reflection breaking into bars.
    sun: ({ ink, accent, bg }) =>
        `<circle cx="150" cy="190" r="104" fill="${accent}"/>` +
        `<rect y="190" width="300" height="110" fill="${bg}"/>` +
        range(8).map((i) => {
            const w = 200 - i * 22;
            return `<rect x="${150 - w / 2}" y="${200 + i * 12}" width="${w}" height="${6 - i * 0.4}" fill="${accent}"/>`;
        }).join('') +
        `<line x1="0" y1="190" x2="300" y2="190" stroke="${ink}" stroke-width="2"/>` +
        `<circle cx="236" cy="58" r="3" fill="${ink}"/>`,
    // A brutalist façade: one lit window in a grid of dark ones.
    grid: ({ ink, accent }) =>
        range(7).map((row) => range(6).map((col) => {
            const lit = row === 4 && col === 2;
            return `<rect x="${24 + col * 43}" y="${22 + row * 38}" width="34" height="28" fill="${lit ? accent : 'none'}" stroke="${ink}" stroke-opacity="${lit ? 1 : 0.55}" stroke-width="1.5"/>`;
        }).join('')).join('') +
        `<rect x="${24 + 2 * 43}" y="${22 + 4 * 38 + 28}" width="34" height="120" fill="${accent}" opacity="0.18"/>`,
    // Off-centre concentric rings, alternating weight.
    rings: ({ ink, accent }) =>
        range(15).map((i) => `<circle cx="112" cy="150" r="${12 + i * 15}" fill="none" stroke="${i % 3 === 0 ? accent : ink}" stroke-width="${i % 3 === 0 ? 5 : 1.2}" opacity="${r(1 - i * 0.045)}"/>`).join('') +
        `<circle cx="112" cy="150" r="6" fill="${accent}"/>`,
    // Diagonal machine stripes cut by a disc.
    stripes: ({ ink, accent, bg }) =>
        range(22).map((i) => `<line x1="${-300 + i * 30}" y1="300" x2="${i * 30}" y2="0" stroke="${ink}" stroke-width="9"/>`).join('') +
        `<circle cx="168" cy="146" r="78" fill="${accent}" stroke="${bg}" stroke-width="10"/>` +
        `<circle cx="168" cy="146" r="18" fill="${bg}"/>`,
    // A streetlight's cone of rays and the moths in it.
    rays: ({ ink, accent }) =>
        range(19).map((i) => {
            const a = (-60 + i * (120 / 18)) * (Math.PI / 180);
            return `<line x1="150" y1="34" x2="${r(150 + Math.sin(a) * 330)}" y2="${r(34 + Math.cos(a) * 330)}" stroke="${accent}" stroke-width="${i % 2 ? 1 : 2.5}" opacity="${i % 2 ? 0.45 : 0.9}"/>`;
        }).join('') +
        `<circle cx="150" cy="34" r="14" fill="${accent}"/>` +
        [[96, 120], [188, 96], [132, 188], [214, 170], [70, 220], [176, 238], [118, 262]]
            .map(([x, y], i) => `<path d="M${x} ${y}l-7 -5l7 2l7 -2z" fill="${ink}" opacity="${0.6 + (i % 3) * 0.15}"/>`).join(''),
    // Stacked sine swells, deepening in tone.
    waves: ({ ink, accent }) =>
        range(13).map((i) => {
            const y = 40 + i * 20;
            const amp = 6 + i * 1.6;
            const d = range(31).map((k) => `${k ? 'L' : 'M'}${k * 10} ${r(y + Math.sin(k * 0.55 + i * 0.7) * amp)}`).join('');
            return `<path d="${d}" fill="none" stroke="${i % 4 === 2 ? accent : ink}" stroke-width="${i % 4 === 2 ? 3 : 1.4}" opacity="${r(0.35 + i * 0.05)}"/>`;
        }).join(''),
    // Rows of lantern arcs, one row burning.
    arcs: ({ ink, accent }) =>
        range(5).map((row) => range(4).map((col) => {
            const x = 22 + col * 70 + (row % 2) * 35;
            const y = 70 + row * 50;
            const hot = row === 2;
            return `<path d="M${x} ${y}a32 32 0 0 1 64 0z" fill="${hot ? accent : 'none'}" stroke="${hot ? accent : ink}" stroke-width="1.6" opacity="${hot ? 1 : 0.7}"/>`;
        }).join('')).join(''),
    // Rails converging on a red signal.
    rails: ({ ink, accent }) =>
        [-150, -40, 40, 150].map((dx) => `<line x1="${150 + dx * 1.6}" y1="300" x2="${150 + dx * 0.06}" y2="70" stroke="${ink}" stroke-width="${Math.abs(dx) < 100 ? 3 : 1}"/>`).join('') +
        range(12).map((i) => {
            const t = (i / 11) ** 2;
            const y = 76 + t * 224;
            const half = 10 + t * 110;
            return `<line x1="${r(150 - half)}" y1="${r(y)}" x2="${r(150 + half)}" y2="${r(y)}" stroke="${ink}" stroke-width="${r(0.8 + t * 3)}"/>`;
        }).join('') +
        `<line x1="0" y1="70" x2="300" y2="70" stroke="${ink}" stroke-width="1"/>` +
        `<circle cx="150" cy="54" r="9" fill="${accent}"/>`,
    // A glasshouse roof as interlocking prisms.
    prism: ({ ink, accent }) =>
        range(5).map((i) => {
            const x = 20 + i * 52;
            return `<path d="M${x} 270L${x + 26} ${120 - (i % 2) * 40}L${x + 52} 270z" fill="${i === 2 ? accent : 'none'}" stroke="${i === 2 ? accent : ink}" stroke-width="1.4" opacity="${i === 2 ? 0.9 : 0.75}"/>`;
        }).join('') +
        `<path d="M20 270L150 40L280 270z" fill="none" stroke="${accent}" stroke-width="2.5"/>` +
        `<line x1="0" y1="270" x2="300" y2="270" stroke="${ink}" stroke-width="1.5"/>`,
};

/** The poster artwork as an SVG string (decorative: aria-hidden). */
export function posterSvg(p, i) {
    const clip = `nct-art-${i}`;
    return (
        `<svg class="c--gallery-x__art" viewBox="0 0 300 420" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">` +
        `<defs><clipPath id="${clip}"><rect width="300" height="300"/></clipPath></defs>` +
        `<rect width="300" height="420" fill="${p.bg}"/>` +
        `<g clip-path="url(#${clip})">${ART[p.art](p)}</g>` +
        `</svg>`
    );
}
