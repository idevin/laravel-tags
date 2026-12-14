export type Translations = Record<string, string>;

export interface Tag {
    id: number;
    name: string;
    slug: string;
    translations: { name: Translations; slug: Translations };
    type: string | null;
    order_column: number | null;
    taggables_count: number;
    created_at: string | null;
    updated_at: string | null;
}

export interface TagType {
    type: string | null;
    total: number;
}

export interface Stats {
    tags: number;
    types: number;
    tagged_items: number;
    locales: string[];
}

export interface Post {
    id: number;
    title: string;
    body: string | null;
    tags: Array<Pick<Tag, 'id' | 'name' | 'type'>>;
    created_at: string | null;
}

export interface User {
    id: number;
    name: string;
    email: string;
}

export interface Paginated<T> {
    data: T[];
    meta: { current_page: number; last_page: number; total: number; per_page: number };
}

export interface TagInput {
    name: Translations;
    type: string | null;
    order_column: number | null;
}

export interface PostInput {
    title: string;
    body: string | null;
    tags: number[];
}
