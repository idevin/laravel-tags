import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
import { gemColor } from '../lib/gems';
import type { Post, Tag } from '../types';
import Button from './Button';
import Icon from './Icon';
import Modal from './Modal';

/** Demo model: posts that tags can be attached to. */
export default function PostsPage() {
    const [posts, setPosts] = useState<Post[]>([]);
    const [tags, setTags] = useState<Tag[]>([]);
    const [editing, setEditing] = useState<Post | 'new' | null>(null);

    const load = useCallback(async () => {
        const [postPage, tagPage] = await Promise.all([api.posts.list(), api.tags.list({ per_page: 100 })]);
        setPosts(postPage.data);
        setTags(tagPage.data);
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <main className="page">
            <div className="page__head">
                <div>
                    <h1>Posts</h1>
                    <p className="muted">A demo model using the HasTags trait · attach and detach tags</p>
                </div>
                <span className="spacer" />
                <Button variant="primary" onClick={() => setEditing('new')}>
                    <Icon name="plus" size={16} /> New post
                </Button>
            </div>
            <section className="posts">
                {posts.map((post) => (
                    <article key={post.id} className="post glass" onDoubleClick={() => setEditing(post)}>
                        <div className="post__head">
                            <Icon name="file" />
                            <h3>{post.title}</h3>
                            <span className="spacer" />
                            <button type="button" className="icon-btn" onClick={() => setEditing(post)} aria-label={'Edit ' + post.title}>
                                <Icon name="edit" size={16} />
                            </button>
                        </div>
                        {post.body && <p className="muted">{post.body}</p>}
                        <div className="chips">
                            {post.tags.map((tag) => (
                                <span key={tag.id} className="chip" style={{ ['--gem' as string]: gemColor(tag.type) }}>
                                    {tag.name}
                                </span>
                            ))}
                        </div>
                    </article>
                ))}
            </section>
            {editing && (
                <PostModal
                    post={editing === 'new' ? null : editing}
                    tags={tags}
                    onClose={() => setEditing(null)}
                    onSaved={async () => {
                        setEditing(null);
                        await load();
                    }}
                />
            )}
        </main>
    );
}

function PostModal({ post, tags, onClose, onSaved }: { post: Post | null; tags: Tag[]; onClose: () => void; onSaved: () => Promise<void> }) {
    const [title, setTitle] = useState(post?.title ?? '');
    const [body, setBody] = useState(post?.body ?? '');
    const [selected, setSelected] = useState<number[]>(post?.tags.map((t) => t.id) ?? []);
    const [error, setError] = useState<string | null>(null);

    const toggle = (id: number) => setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        try {
            const input = { title, body: body || null, tags: selected };
            if (post) {
                await api.posts.update(post.id, input);
            } else {
                await api.posts.create(input);
            }
            await onSaved();
        } catch (err) {
            setError(err instanceof ApiError ? (err.first('title') ?? err.message) : 'Could not save the post.');
        }
    };

    const remove = async () => {
        if (post) {
            await api.posts.remove(post.id);
            await onSaved();
        }
    };

    return (
        <Modal title={post ? 'Edit post' : 'New post'} subtitle="Pick the tags to attach" onClose={onClose}>
            <form onSubmit={submit}>
                <label htmlFor="post-title">Title</label>
                <input id="post-title" className="input" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} autoFocus />
                <label htmlFor="post-body">Body</label>
                <textarea id="post-body" className="input" rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
                <label>Tags</label>
                <div className="chips chips--pick">
                    {tags.map((tag) => (
                        <button
                            key={tag.id}
                            type="button"
                            className={'chip' + (selected.includes(tag.id) ? ' is-on' : '')}
                            style={{ ['--gem' as string]: gemColor(tag.type) }}
                            aria-pressed={selected.includes(tag.id)}
                            onClick={() => toggle(tag.id)}
                        >
                            {tag.name}
                        </button>
                    ))}
                </div>
                {error && <p className="field-error">{error}</p>}
                <div className="modal__footer">
                    <Button type="submit" variant="primary">
                        {post ? 'Save post' : 'Create post'}
                    </Button>
                    <Button onClick={onClose}>Cancel</Button>
                    <span className="spacer" />
                    {post && (
                        <Button variant="danger" onClick={remove}>
                            Delete
                        </Button>
                    )}
                </div>
            </form>
        </Modal>
    );
}
