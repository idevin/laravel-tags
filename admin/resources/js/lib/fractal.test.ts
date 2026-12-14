import { describe, expect, it } from 'vitest';
import { colorize, computeRows, escapeTime, gradient, RUBY } from './fractal';

describe('fractal maths', () => {
    it('keeps points inside the Mandelbrot set at max iterations', () => {
        expect(escapeTime(0, 0, 100)).toBe(100);
        expect(escapeTime(-1, 0, 100)).toBe(100);
    });

    it('lets points outside the set escape quickly', () => {
        const mu = escapeTime(2, 2, 100);
        expect(mu).toBeLessThan(5);
    });

    it('interpolates the ruby gradient within its stops', () => {
        expect(gradient(RUBY, 0)).toEqual(RUBY[0]);
        const mid = gradient(RUBY, 0.5);
        expect(mid[0]).toBeGreaterThan(RUBY[1][0]);
        expect(gradient(RUBY, 5)).toHaveLength(3);
    });

    it('fills a buffer and colourises it into opaque pixels', () => {
        const w = 8;
        const h = 4;
        const buffer = new Float32Array(w * h);
        computeRows(buffer, w, h, { cx: -0.5, cy: 0, width: 3 }, 50, 0, h);
        expect(buffer.some((v) => v === 50)).toBe(true);
        expect(buffer.some((v) => v < 50)).toBe(true);

        const pixels = new Uint8ClampedArray(w * h * 4);
        colorize(buffer, pixels, 50, 0.3, 1.2);
        for (let i = 3; i < pixels.length; i += 4) {
            expect(pixels[i]).toBe(255);
        }
    });
});
