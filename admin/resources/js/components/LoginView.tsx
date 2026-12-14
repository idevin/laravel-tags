import { useState, type FormEvent } from 'react';
import { ApiError, api } from '../api';
import type { User } from '../types';
import Button from './Button';
import Icon from './Icon';

export default function LoginView({ onLogin }: { onLogin: (user: User) => void }) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [remember, setRemember] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const submit = async (event: FormEvent) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            onLogin(await api.login(email, password, remember));
        } catch (err) {
            if (err instanceof ApiError) {
                setError(err.status === 429 ? 'Too many attempts. Please wait a minute.' : (err.first('email') ?? err.message));
            } else {
                setError('Could not reach the server.');
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <main className="login">
            <form className="glass login__card" onSubmit={submit}>
                <div className="brand">
                    <Icon name="tag" size={26} /> Tagwell
                </div>
                <h1>Sign in</h1>
                <p className="muted">Manage tags, types and translations.</p>
                <label htmlFor="email">Email</label>
                <input id="email" className="input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
                <label htmlFor="password">Password</label>
                <input id="password" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                <label className="check">
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me
                </label>
                {error && (
                    <p className="field-error" role="alert">
                        {error}
                    </p>
                )}
                <Button type="submit" variant="primary" disabled={busy} className="wide">
                    {busy ? 'Signing in…' : 'Sign in'}
                </Button>
            </form>
        </main>
    );
}
