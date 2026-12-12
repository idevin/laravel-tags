import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, readXsrfToken, request } from './api';
import { jsonResponse } from './test/fixtures';

describe('api client', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('reads the XSRF token cookie', () => {
        expect(readXsrfToken('a=1; XSRF-TOKEN=abc%3D%3D; b=2')).toBe('abc==');
        expect(readXsrfToken('a=1')).toBeNull();
    });

    it('sends JSON with the XSRF header and same-origin credentials', async () => {
        document.cookie = 'XSRF-TOKEN=tok%3D';
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ data: { id: 3 } }, 201));
        vi.stubGlobal('fetch', fetchMock);

        await api.tags.create({ name: { en: 'X' }, type: null, order_column: null });

        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toBe('/api/tags');
        expect(init.method).toBe('POST');
        expect(init.credentials).toBe('same-origin');
        expect(init.headers['X-XSRF-TOKEN']).toBe('tok=');
        expect(init.headers['Content-Type']).toBe('application/json');
        expect(JSON.parse(init.body)).toEqual({ name: { en: 'X' }, type: null, order_column: null });
    });

    it('builds list query strings without empty values', async () => {
        const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ data: [], meta: { total: 0 } }));
        vi.stubGlobal('fetch', fetchMock);

        await api.tags.list({ type: 'color', search: '', per_page: 100 });

        expect(fetchMock.mock.calls[0][0]).toBe('/api/tags?type=color&per_page=100');
    });

    it('turns validation failures into ApiError with field messages', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ message: 'Invalid', errors: { 'name.en': ['Required.'] } }, 422)));

        const error = (await request('POST', '/api/tags', {}).catch((e: unknown) => e)) as ApiError;

        expect(error).toBeInstanceOf(ApiError);
        expect(error.status).toBe(422);
        expect(error.first('name.en')).toBe('Required.');
    });

    it('returns undefined for 204 responses', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

        await expect(api.tags.remove(4)).resolves.toBeUndefined();
    });
});
