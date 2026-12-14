import { useEffect, type ReactNode } from 'react';
import Icon from './Icon';

interface Props {
    title: string;
    subtitle?: string;
    onClose: () => void;
    children: ReactNode;
}

export default function Modal({ title, subtitle, onClose, children }: Props) {
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
            <div className="modal glass" role="dialog" aria-modal="true" aria-labelledby="modal-title">
                <button type="button" className="modal__close" onClick={onClose} aria-label="Close">
                    <Icon name="x" />
                </button>
                <h2 id="modal-title">{title}</h2>
                {subtitle && <p className="muted">{subtitle}</p>}
                {children}
            </div>
        </div>
    );
}
