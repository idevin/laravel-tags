import { useEffect, useState } from 'react';
import { api } from './api';
import FractalBackground from './components/FractalBackground';
import LoginView from './components/LoginView';
import Shell from './components/Shell';
import type { User } from './types';

export default function App() {
    const [user, setUser] = useState<User | null | undefined>(undefined);

    useEffect(() => {
        api.me()
            .then(setUser)
            .catch(() => setUser(null));
    }, []);

    return (
        <>
            <FractalBackground />
            {user === undefined && <div className="boot muted">Loading…</div>}
            {user === null && <LoginView onLogin={setUser} />}
            {user && <Shell user={user} onLogout={() => setUser(null)} />}
        </>
    );
}
