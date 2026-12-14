/** Pure fractal maths, kept free of DOM access so it can be unit tested. */

export type Rgb = [number, number, number];

export interface View {
    cx: number;
    cy: number;
    width: number;
}

/** Ruby palette from near-black wine to pale rose. */
export const RUBY: Rgb[] = [
    [8, 1, 6],
    [50, 4, 30],
    [120, 10, 60],
    [230, 40, 90],
    [235, 120, 150],
];

/** Smooth (fractional) escape count for the Mandelbrot set; returns maxIter for points inside the set. */
export function escapeTime(x0: number, y0: number, maxIter: number): number {
    let x = 0;
    let y = 0;
    let i = 0;
    let m = 0;
    for (; i < maxIter; i++) {
        m = x * x + y * y;
        if (m > 256) {
            break;
        }
        const nx = x * x - y * y + x0;
        y = 2 * x * y + y0;
        x = nx;
    }
    if (i >= maxIter) {
        return maxIter;
    }

    return i + 1 - Math.log(Math.log(Math.sqrt(m))) / Math.LN2;
}

export function gradient(stops: Rgb[], t: number): Rgb {
    const clamped = Math.min(0.9999, Math.max(0, t));
    const scaled = clamped * (stops.length - 1);
    const index = Math.floor(scaled);
    const f = scaled - index;
    const a = stops[index];
    const b = stops[index + 1];

    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** Fill rows [fromRow, toRow) of an escape-time buffer for the given view. */
export function computeRows(buffer: Float32Array, w: number, h: number, view: View, maxIter: number, fromRow: number, toRow: number): void {
    const height = (view.width * h) / w;
    for (let py = fromRow; py < toRow; py++) {
        const y0 = view.cy + (py / h - 0.5) * height;
        for (let px = 0; px < w; px++) {
            const x0 = view.cx + (px / w - 0.5) * view.width;
            buffer[py * w + px] = escapeTime(x0, y0, maxIter);
        }
    }
}

/** Colourise an escape-time buffer into RGBA pixels. Phase shifts the palette, glow scales brightness. */
export function colorize(buffer: Float32Array, pixels: Uint8ClampedArray, maxIter: number, phase: number, glow: number, stops: Rgb[] = RUBY): void {
    const inside = stops[0];
    for (let i = 0; i < buffer.length; i++) {
        const mu = buffer[i];
        let c: Rgb;
        if (mu >= maxIter) {
            c = inside;
        } else {
            const t = ((mu / maxIter) * 4 + phase) % 1;
            c = gradient(stops, t < 0 ? t + 1 : t);
        }
        const k = i * 4;
        pixels[k] = c[0] * glow;
        pixels[k + 1] = c[1] * glow;
        pixels[k + 2] = c[2] * glow;
        pixels[k + 3] = 255;
    }
}
