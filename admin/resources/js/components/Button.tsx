import { useState, type ButtonHTMLAttributes, type MouseEvent } from 'react';

type Variant = 'primary' | 'ghost' | 'danger' | 'pill';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    active?: boolean;
}

interface Ripple {
    id: number;
    x: number;
    y: number;
    size: number;
}

let rippleId = 0;

/** Glass button with hover lift, press squash, sheen sweep and a click ripple. */
export default function Button({ variant = 'ghost', active = false, className = '', onClick, children, type = 'button', ...rest }: Props) {
    const [ripples, setRipples] = useState<Ripple[]>([]);

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 2;
        const ripple = { id: ++rippleId, x: event.clientX - rect.left - size / 2, y: event.clientY - rect.top - size / 2, size };
        setRipples((current) => [...current, ripple]);
        window.setTimeout(() => setRipples((current) => current.filter((r) => r.id !== ripple.id)), 650);
        onClick?.(event);
    };

    return (
        <button type={type} className={['btn', 'btn-' + variant, active ? 'is-active' : '', className].join(' ').trim()} onClick={handleClick} {...rest}>
            {children}
            {ripples.map((r) => (
                <span key={r.id} className="ripple" style={{ left: r.x, top: r.y, width: r.size, height: r.size }} aria-hidden="true" />
            ))}
        </button>
    );
}
