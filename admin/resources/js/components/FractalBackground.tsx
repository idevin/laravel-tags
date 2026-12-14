import { useEffect, useRef } from 'react';
import { colorize, computeRows, type View } from '../lib/fractal';

const BASE: View = { cx: -0.7436, cy: 0.1318, width: 0.035 };
const MAX_ITER = 140;
const SCALE = 4; // render at 1/4 resolution and let the browser upscale
const FRAME_BUDGET_MS = 6;

/**
 * A barely visible Mandelbrot background. It drifts toward the pointer, glows when hovering
 * interactive elements and pulses and zooms slightly on click. With prefers-reduced-motion it is
 * drawn once and stays still.
 */
export default function FractalBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) {
            return;
        }

        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
        const offscreen = document.createElement('canvas');
        const off = offscreen.getContext('2d');
        if (!off) {
            return;
        }

        let w = 0;
        let h = 0;
        let buffer = new Float32Array(0);
        let image: ImageData | null = null;
        let row = 0;
        const view: View = { ...BASE };
        const target: View = { ...BASE };
        let phase = 0;
        let glow = 1;
        let glowTarget = 1;
        let raf = 0;
        let lastRender = 0;
        let dirty = true;

        const resize = () => {
            w = Math.max(1, Math.ceil(window.innerWidth / SCALE));
            h = Math.max(1, Math.ceil(window.innerHeight / SCALE));
            offscreen.width = w;
            offscreen.height = h;
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            buffer = new Float32Array(w * h);
            image = off.createImageData(w, h);
            row = 0;
            dirty = true;
        };

        const paint = () => {
            if (!image) {
                return;
            }
            colorize(buffer, image.data, MAX_ITER, phase, glow);
            off.putImageData(image, 0, 0);
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(offscreen, 0, 0, canvas.width, canvas.height);
        };

        const step = (now: number) => {
            raf = requestAnimationFrame(step);
            if (document.hidden) {
                return;
            }

            // Ease the view toward its target; restart the progressive render when it moved enough.
            const dx = target.cx - view.cx;
            const dy = target.cy - view.cy;
            const dw = target.width - view.width;
            if (Math.abs(dx) + Math.abs(dy) > view.width * 0.004 || Math.abs(dw) > view.width * 0.004) {
                if (now - lastRender > 220) {
                    view.cx += dx * 0.5;
                    view.cy += dy * 0.5;
                    view.width += dw * 0.5;
                    row = 0;
                    lastRender = now;
                }
            }

            const started = performance.now();
            while (row < h && performance.now() - started < FRAME_BUDGET_MS) {
                const next = Math.min(h, row + 8);
                computeRows(buffer, w, h, view, MAX_ITER, row, next);
                row = next;
                dirty = true;
            }

            glow += (glowTarget - glow) * 0.08;
            target.width += (BASE.width - target.width) * 0.002;
            phase = (phase + 0.0009) % 1;

            if (dirty || Math.abs(glowTarget - glow) > 0.002) {
                paint();
                dirty = row < h;
            } else if (Math.floor(now / 50) !== Math.floor((now - 16) / 50)) {
                paint(); // slow palette drift at ~20 fps
            }
        };

        const onMove = (event: PointerEvent) => {
            target.cx = BASE.cx + (event.clientX / window.innerWidth - 0.5) * BASE.width * 0.12;
            target.cy = BASE.cy + (event.clientY / window.innerHeight - 0.5) * BASE.width * 0.08;
            const interactive = (event.target as Element | null)?.closest?.('button, a, .tag-card, input, select');
            glowTarget = interactive ? 1.2 : 1;
        };

        const onDown = () => {
            glow = 1.4;
            phase = (phase + 0.08) % 1;
            target.width = Math.max(BASE.width * 0.35, target.width * 0.94);
        };

        resize();

        if (reduceMotion) {
            computeRows(buffer, w, h, view, MAX_ITER, 0, h);
            paint();

            return;
        }

        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', onMove, { passive: true });
        window.addEventListener('pointerdown', onDown, { passive: true });
        raf = requestAnimationFrame(step);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
        };
    }, []);

    return <canvas ref={canvasRef} className="fractal" aria-hidden="true" data-testid="fractal" />;
}
