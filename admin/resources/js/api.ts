import type { Paginated, Post, PostInput, Stats, Tag, TagInput, TagType, User } from './types';

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly errors: Record<string, string[]> = {},
    ) {
        super(message);
        this.name = 'ApiError';
    }

    first(field: string): string | undefined {
        return this.errors[field]?.[0];
    }
}

export function readXsrfToken(cookie: string = document.cookie): string | null {
    const match = cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);

    return match ? decodeURIComponent(match[1]) : null;
}

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export async function request<T>(method: Method, url: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };

    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const token = readXsrfToken();
    if (token) {
        headers['X-XSRF-TOKEN'] = token;
    }

    const response = await fetch(url, {
        method,
        headers,
        credentials: 'same-origin',
        body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) {
        return undefined as T;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new ApiError(response.status, data.message ?? response.statusText ?? 'Request failed', data.errors ?? {});
    }

    return data as T;
}

function query(params: Record<string, string | number | undefined | null>): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null && value !== '') {
            search.set(key, String(value));
        }
    }
    const result = search.toString();

    return result ? '?' + result : '';
}

export interface TagQuery {
    type?: string | null;
    search?: string;
    sort?: string;
    direction?: 'asc' | 'desc';
    per_page?: number;
    page?: number;
}

export const api = {
    csrf: () => fetch('/sanctum/csrf-cookie', { credentials: 'same-origin', headers: { Accept: 'application/json' } }),
    async login(email: string, password: string, remember = false): Promise<User> {
        await api.csrf();

        return (await request<{ data: User }>('POST', '/login', { email, password, remember })).data;
    },
    logout: () => request<void>('POST', '/logout'),
    async me(): Promise<User> {
        return (await request<{ data: User }>('GET', '/api/user')).data;
    },
    tags: {
        list: (params: TagQuery = {}) => request<Paginated<Tag>>('GET', '/api/tags' + query({ ...params })),
        async create(input: TagInput): Promise<Tag> {
            return (await request<{ data: Tag }>('POST', '/api/tags', input)).data;
        },
        async update(id: number, input: Partial<TagInput>): Promise<Tag> {
            return (await request<{ data: Tag }>('PUT', '/api/tags/' + id, input)).data;
        },
        remove: (id: number) => request<void>('DELETE', '/api/tags/' + id),
        reorder: (ids: number[]) => request<void>('POST', '/api/tags/reorder', { ids }),
        async types(): Promise<TagType[]> {
            return (await request<{ data: TagType[] }>('GET', '/api/tag-types')).data;
        },
        async stats(): Promise<Stats> {
            return (await request<{ data: Stats }>('GET', '/api/tags/stats')).data;
        },
    },
    posts: {
        list: (tag?: number) => request<Paginated<Post>>('GET', '/api/posts' + query({ tag, per_page: 50 })),
        async create(input: PostInput): Promise<Post> {
            return (await request<{ data: Post }>('POST', '/api/posts', input)).data;
        },
        async update(id: number, input: Partial<PostInput>): Promise<Post> {
            return (await request<{ data: Post }>('PUT', '/api/posts/' + id, input)).data;
        },
        remove: (id: number) => request<void>('DELETE', '/api/posts/' + id),
    },
};
