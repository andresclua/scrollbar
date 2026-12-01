// Deterministic terrain for the large-canvas example: seeded PRNG, value-noise elevation field,
// marching-squares contours and a capped canvas scale. Pure: no DOM.

export function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function valueNoise(rand) {
    const N = 256;
    const table = Float32Array.from({ length: N * N }, () => rand() * 2 - 1);
    const at = (x, y) => table[((y & (N - 1)) * N) + (x & (N - 1))];
    const smooth = (t) => t * t * (3 - 2 * t);
    return (x, y) => {
        const x0 = Math.floor(x);
        const y0 = Math.floor(y);
        const sx = smooth(x - x0);
        const sy = smooth(y - y0);
        const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
        const bottom = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
        return top + (bottom - top) * sy;
    };
}

/**
 * Elevation sampled every `cell` px over width x height: an archipelago of seeded island masses
 * roughened with fractal noise. Values are roughly in [-1, 1]; land is > 0.
 */
export function sampleField({ seed, width, height, cell }) {
    const rand = mulberry32(seed);
    const noise = valueNoise(rand);
    const islands = Array.from({ length: 6 }, () => ({
        x: width * (0.12 + rand() * 0.76),
        y: height * (0.15 + rand() * 0.7),
        r: Math.min(width, height) * (0.16 + rand() * 0.2),
        h: 0.55 + rand() * 0.5,
    }));
    const fbm = (x, y) => {
        let sum = 0;
        let amp = 0.5;
        let f = 1;
        for (let o = 0; o < 5; o++) {
            sum += amp * noise(x * f, y * f);
            amp *= 0.5;
            f *= 2.03;
        }
        return sum;
    };
    const cols = Math.floor(width / cell) + 1;
    const rows = Math.floor(height / cell) + 1;
    const values = new Float32Array(cols * rows);
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const x = c * cell;
            const y = r * cell;
            let mass = 0;
            for (const i of islands) {
                const d2 = ((x - i.x) ** 2 + (y - i.y) ** 2) / (i.r * i.r);
                mass = Math.max(mass, i.h * Math.exp(-d2));
            }
            values[r * cols + c] = mass * 1.3 + fbm(x / 380, y / 380) * 0.5 - 0.36;
        }
    }
    return { cols, rows, cell, values };
}

/** Marching squares: line segments [x1, y1, x2, y2] (px) where the field crosses `level`. */
export function contourSegments({ cols, rows, cell, values }, level) {
    const segs = [];
    const v = (c, r) => values[r * cols + c];
    const cross = (a, b) => (a < level) !== (b < level);
    const t = (a, b) => (level - a) / (b - a);
    for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
            const tl = v(c, r);
            const tr = v(c + 1, r);
            const br = v(c + 1, r + 1);
            const bl = v(c, r + 1);
            const x = c * cell;
            const y = r * cell;
            // Crossing points in edge order: top, right, bottom, left.
            const pts = [];
            if (cross(tl, tr)) pts.push([x + t(tl, tr) * cell, y]);
            if (cross(tr, br)) pts.push([x + cell, y + t(tr, br) * cell]);
            if (cross(bl, br)) pts.push([x + t(bl, br) * cell, y + cell]);
            if (cross(tl, bl)) pts.push([x, y + t(tl, bl) * cell]);
            if (pts.length === 2) segs.push([...pts[0], ...pts[1]]);
            else if (pts.length === 4) {
                // Saddle: decide by the centre value which corners connect.
                const centre = (tl + tr + br + bl) / 4;
                if ((centre < level) === (tl < level)) segs.push([...pts[0], ...pts[1]], [...pts[2], ...pts[3]]);
                else segs.push([...pts[0], ...pts[3]], [...pts[1], ...pts[2]]);
            }
        }
    }
    return segs;
}

/** Backing-store scale: the device pixel ratio, at most 2, and within a total pixel budget. */
export function canvasScale(width, height, dpr, budget) {
    const wanted = Math.min(2, Math.max(1, dpr || 1));
    return Math.min(wanted, Math.sqrt(budget / (width * height)));
}
