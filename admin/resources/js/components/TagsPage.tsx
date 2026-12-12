import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { api } from '../api';
import type { Stats, Tag, TagInput, TagType } from '../types';
import Button from './Button';
import Icon from './Icon';
import TagCard from './TagCard';
import TagModal from './TagModal';
import TagTable from './TagTable';
import Toast, { type ToastMessage } from './Toast';

type Layout = 'cards' | 'list';

const LAYOUT_KEY = 'tagwell.layout';

export default function TagsPage() {
    const [tags, setTags] = useState<Tag[]>([]);
    const [total, setTotal] = useState(0);
    const [types, setTypes] = useState<TagType[]>([]);
    const [stats, setStats] = useState<Stats | null>(null);
    const [type, setType] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [debounced, setDebounced] = useState('');
    const [layout, setLayout] = useState<Layout>(() => (localStorage.getItem(LAYOUT_KEY) === 'list' ? 'list' : 'cards'));
    const [editing, setEditing] = useState<Tag | null | 'new'>(null);
    const [loading, setLoading] = useState(true);
    const [toast, setToast] = useState<ToastMessage | null>(null);
    const dragged = useRef<Tag | null>(null);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebounced(search.trim()), 250);

        return () => window.clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        localStorage.setItem(LAYOUT_KEY, layout);
    }, [layout]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const [page, typeList, statData] = await Promise.all([
                api.tags.list({ type, search: debounced, per_page: 100 }),
                api.tags.types(),
                api.tags.stats(),
            ]);
            setTags(page.data);
            setTotal(page.meta.total);
            setTypes(typeList);
            setStats(statData);
        } catch (error) {
            setToast({ kind: 'error', text: error instanceof Error ? error.message : 'Could not load tags.' });
        } finally {
            setLoading(false);
        }
    }, [type, debounced]);

    useEffect(() => {
        void load();
    }, [load]);

    const typeNames = useMemo(() => types.map((t) => t.type).filter((t): t is string => !!t), [types]);
    const canReorder = !type && !debounced && tags.length === total;
    const nextOrder = useMemo(() => tags.reduce((max, t) => Math.max(max, t.order_column ?? 0), 0) + 1, [tags]);

    const save = async (input: TagInput) => {
        if (editing && editing !== 'new') {
            await api.tags.update(editing.id, input);
            setToast({ kind: 'success', text: 'Tag updated.' });
        } else {
            await api.tags.create(input);
            setToast({ kind: 'success', text: 'Tag created.' });
        }
        setEditing(null);
        await load();
    };

    const remove = async (tag: Tag) => {
        await api.tags.remove(tag.id);
        setEditing(null);
        setToast({ kind: 'success', text: 'Deleted "' + tag.name + '".' });
        await load();
    };

    const onDragStart = (event: DragEvent, tag: Tag) => {
        dragged.current = tag;
        event.dataTransfer.effectAllowed = 'move';
    };

    const onDragOver = (event: DragEvent) => {
        if (dragged.current) {
            event.preventDefault();
        }
    };

    const onDrop = async (event: DragEvent, target: Tag) => {
        event.preventDefault();
        const source = dragged.current;
        dragged.current = null;
        if (!source || source.id === target.id) {
            return;
        }
        const ordered = tags.filter((t) => t.id !== source.id);
        ordered.splice(ordered.findIndex((t) => t.id === target.id), 0, source);
        setTags(ordered.map((t, i) => ({ ...t, order_column: i + 1 })));
        try {
            await api.tags.reorder(ordered.map((t) => t.id));
            setToast({ kind: 'success', text: 'Order saved.' });
        } catch {
            setToast({ kind: 'error', text: 'Could not save the new order.' });
            await load();
        }
    };

    const allCount = types.reduce((sum, t) => sum + t.total, 0);

    return (
        <main className="page">
            <div className="page__head">
                <div>
                    <h1>All tags</h1>
                    <p className="muted">
                        {stats ? stats.tags + ' tags across ' + stats.types + ' types · ' + stats.tagged_items + ' tagged items' : ' '}
                        {canReorder && layout === 'cards' ? ' · drag cards to change order' : ''}
                    </p>
                </div>
                <span className="spacer" />
                <label className="search">
                    <Icon name="search" size={16} />
                    <input type="search" placeholder="Search tags…" aria-label="Search tags" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={100} />
                </label>
                <Button variant="primary" onClick={() => setEditing('new')}>
                    <Icon name="plus" size={16} /> New tag
                </Button>
            </div>

            <div className="toolbar">
                <div className="pills" role="group" aria-label="Filter by type">
                    <Button variant="pill" active={type === null} onClick={() => setType(null)}>
                        All · {allCount}
                    </Button>
                    {types.map((t) => (
                        <Button key={t.type ?? '__none'} variant="pill" active={type === (t.type ?? '__none')} onClick={() => setType(t.type ?? '__none')}>
                            {t.type ?? 'untyped'} · {t.total}
                        </Button>
                    ))}
                </div>
                <span className="spacer" />
                <div className="pills" role="group" aria-label="Layout">
                    <Button variant="pill" active={layout === 'cards'} onClick={() => setLayout('cards')} aria-pressed={layout === 'cards'}>
                        <Icon name="grid" size={14} /> Cards
                    </Button>
                    <Button variant="pill" active={layout === 'list'} onClick={() => setLayout('list')} aria-pressed={layout === 'list'}>
                        <Icon name="list" size={14} /> List
                    </Button>
                </div>
            </div>

            {!loading && tags.length === 0 && (
                <div className="empty glass">
                    <p>No tags match{debounced ? ' "' + debounced + '"' : ''}.</p>
                </div>
            )}

            {layout === 'cards' ? (
                <section className="grid" aria-busy={loading}>
                    {tags.map((tag) => (
                        <TagCard
                            key={tag.id}
                            tag={tag}
                            draggable={canReorder}
                            selected={editing !== 'new' && editing?.id === tag.id}
                            onEdit={setEditing}
                            onDragStart={onDragStart}
                            onDragOver={onDragOver}
                            onDrop={onDrop}
                        />
                    ))}
                    <button type="button" className="tag-card tag-card--add glass" onClick={() => setEditing('new')}>
                        <Icon name="plus" size={30} />
                        <span>Create a new tag</span>
                    </button>
                </section>
            ) : (
                tags.length > 0 && <TagTable tags={tags} onEdit={setEditing} onDelete={(tag) => setEditing(tag)} />
            )}

            {editing && (
                <TagModal
                    tag={editing === 'new' ? null : editing}
                    locales={stats?.locales ?? ['en']}
                    types={typeNames}
                    nextOrder={nextOrder}
                    onSave={save}
                    onDelete={remove}
                    onClose={() => setEditing(null)}
                />
            )}
            {toast && <Toast message={toast} onDone={() => setToast(null)} />}
        </main>
    );
}
