import type { Tag } from '../types';

export function makeTag(overrides: Partial<Tag> = {}): Tag {
    return {
        id: 1,
        name: 'Laravel',
        slug: 'laravel',
        translations: { name: { en: 'Laravel', de: 'Laravel' }, slug: { en: 'laravel', de: 'laravel' } },
        type: 'topic',
        order_column: 1,
        taggables_count: 128,
        created_at: '2026-12-01T10:00:00+00:00',
        updated_at: '2026-12-01T10:00:00+00:00',
        ...overrides,
    };
}

export function jsonResponse(body: unknown, status = 200): Response {
    return new Response(status === 204 ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}
