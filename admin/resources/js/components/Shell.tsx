import { useState } from 'react';
import { api } from '../api';
import type { User } from '../types';
import Button from './Button';
import Icon from './Icon';
import PostsPage from './PostsPage';
import TagsPage from './TagsPage';

export default function Shell({ user, onLogout }: { user: User; onLogout: () => void }) {
    const [view, setView] = useState<'tags' | 'posts'>('tags');

    const logout = async () => {
        await api.logout().catch(() => undefined);
        onLogout();
    };

    return (
        <div className="shell">
            <header className="topbar">
                <div className="brand">
                    <Icon name="tag" size={24} /> Tagwell
                </div>
                <nav className="nav" aria-label="Sections">
                    <button type="button" className={view === 'tags' ? 'is-active' : ''} onClick={() => setView('tags')}>
                        Tags
                    </button>
                    <button type="button" className={view === 'posts' ? 'is-active' : ''} onClick={() => setView('posts')}>
                        Posts
                    </button>
                </nav>
                <span className="spacer" />
                <span className="muted user">{user.name}</span>
                <Button onClick={logout} aria-label="Sign out" title="Sign out">
                    <Icon name="logout" size={16} />
                </Button>
            </header>
            {view === 'tags' ? <TagsPage /> : <PostsPage />}
        </div>
    );
}
