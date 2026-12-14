import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { jsonResponse, makeTag } from './test/fixtures';

const tags = [
    makeTag(),
    makeTag({ id: 2, name: 'Crimson', slug: 'crimson', type: 'color', order_column: 2, taggables_count: 31 }),
];

function backend(loggedIn: boolean) {
    return vi.fn(async (url: string, init?: RequestInit) => {
        const method = init?.method ?? 'GET';
        if (url === '/api/user') {
            return loggedIn ? jsonResponse({ data: { id: 1, name: 'Ilya', email: 'ilya@example.com' } }) : jsonResponse({ message: 'Unauthenticated.' }, 401);
        }
        if (url === '/sanctum/csrf-cookie') {
            return new Response(null, { status: 204 });
        }
        if (url === '/login' && method === 'POST') {
            return jsonResponse({ data: { id: 1, name: 'Ilya', email: 'ilya@example.com' } });
        }
        if (url.startsWith('/api/tags?')) {
            const type = new URL(url, 'http://x').searchParams.get('type');
            const data = type ? tags.filter((t) => t.type === type) : tags;

            return jsonResponse({ data, meta: { total: data.length, current_page: 1, last_page: 1, per_page: 100 } });
        }
        if (url === '/api/tag-types') {
            return jsonResponse({ data: [{ type: 'color', total: 1 }, { type: 'topic', total: 1 }] });
        }
        if (url === '/api/tags/stats') {
            return jsonResponse({ data: { tags: 2, types: 2, tagged_items: 159, locales: ['en', 'de', 'fr'] } });
        }
        if (url === '/api/tags' && method === 'POST') {
            return jsonResponse({ data: makeTag({ id: 3, name: 'New' }) }, 201);
        }

        return jsonResponse({ message: 'Not found' }, 404);
    });
}

describe('App', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('shows the login form to guests and signs in', async () => {
        const fetchMock = backend(false);
        vi.stubGlobal('fetch', fetchMock);
        render(<App />);

        await userEvent.type(await screen.findByLabelText('Email'), 'ilya@example.com');
        await userEvent.type(screen.getByLabelText('Password'), 'secret');
        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(await screen.findByRole('heading', { name: 'All tags' })).toBeInTheDocument();
        expect(fetchMock.mock.calls.map((c) => c[0])).toContain('/sanctum/csrf-cookie');
    });

    it('lists tags as cards, filters by type and switches to the list view', async () => {
        vi.stubGlobal('fetch', backend(true));
        render(<App />);

        expect(await screen.findByRole('heading', { name: 'Laravel' })).toBeInTheDocument();
        expect(screen.getByText('2 tags across 2 types · 159 tagged items · drag cards to change order')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'color · 1' }));
        await waitFor(() => expect(screen.queryByRole('heading', { name: 'Laravel' })).not.toBeInTheDocument());
        expect(screen.getByRole('heading', { name: 'Crimson' })).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: /List/ }));
        const table = await screen.findByRole('table');
        expect(within(table).getByText('Crimson')).toBeInTheDocument();
        expect(localStorage.getItem('tagwell.layout')).toBe('list');
    });

    it('creates a tag from the New tag modal', async () => {
        const fetchMock = backend(true);
        vi.stubGlobal('fetch', fetchMock);
        render(<App />);

        await screen.findByRole('heading', { name: 'Laravel' });
        await userEvent.click(screen.getByRole('button', { name: /New tag/ }));
        const dialog = screen.getByRole('dialog');
        await userEvent.type(within(dialog).getByLabelText('Name'), 'New');
        await userEvent.click(within(dialog).getByRole('button', { name: 'Create tag' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByRole('status')).toHaveTextContent('Tag created.');
        const post = fetchMock.mock.calls.find((c) => c[0] === '/api/tags' && c[1]?.method === 'POST');
        expect(JSON.parse(String(post?.[1]?.body))).toMatchObject({ name: { en: 'New' } });
    });
});
