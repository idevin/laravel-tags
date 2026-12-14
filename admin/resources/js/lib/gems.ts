/** Gem-coloured accents for tag types; unknown types get a stable colour from the hash of their name. */
const KNOWN: Record<string, string> = {
    category: '#ff3b5c',
    topic: '#ff9a5c',
    color: '#c04bd0',
    label: '#ff7aa8',
};

const PALETTE = ['#ff3b5c', '#ff9a5c', '#c04bd0', '#ff7aa8', '#e8455f', '#f0b35a', '#d2557e', '#a855f7'];

export function gemColor(type: string | null | undefined): string {
    if (!type) {
        return '#e9a3b0';
    }
    if (KNOWN[type]) {
        return KNOWN[type];
    }
    let hash = 0;
    for (const char of type) {
        hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    }

    return PALETTE[hash % PALETTE.length];
}

export function slugify(value: string): string {
    return value
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export function relativeTime(iso: string | null, now: Date = new Date()): string {
    if (!iso) {
        return '';
    }
    const seconds = Math.round((now.getTime() - new Date(iso).getTime()) / 1000);
    const units: Array<[number, string]> = [
        [60, 'second'],
        [60, 'minute'],
        [24, 'hour'],
        [7, 'day'],
        [4.35, 'week'],
        [12, 'month'],
        [Number.POSITIVE_INFINITY, 'year'],
    ];
    let value = Math.max(seconds, 0);
    for (const [size, unit] of units) {
        if (value < size) {
            const rounded = Math.floor(value);
            if (unit === 'second') {
                return 'just now';
            }

            return rounded + ' ' + unit + (rounded === 1 ? '' : 's') + ' ago';
        }
        value /= size;
    }

    return '';
}
