import { describe, expect, it } from 'vitest';
import { gemColor, relativeTime, slugify } from './gems';

describe('gems helpers', () => {
    it('maps known and unknown types to stable colours', () => {
        expect(gemColor('category')).toBe('#ff3b5c');
        expect(gemColor('whatever')).toBe(gemColor('whatever'));
        expect(gemColor(null)).toMatch(/^#/);
    });

    it('slugifies like Str::slug for common input', () => {
        expect(slugify('  Release Notes ')).toBe('release-notes');
        expect(slugify('Écarlate')).toBe('ecarlate');
        expect(slugify('<script>alert(1)</script>')).toBe('script-alert-1-script');
    });

    it('formats relative time', () => {
        const now = new Date('2026-12-13T12:00:00Z');
        expect(relativeTime('2026-12-13T11:59:30Z', now)).toBe('just now');
        expect(relativeTime('2026-12-13T09:00:00Z', now)).toBe('3 hours ago');
        expect(relativeTime('2026-12-12T12:00:00Z', now)).toBe('1 day ago');
        expect(relativeTime(null, now)).toBe('');
    });
});
