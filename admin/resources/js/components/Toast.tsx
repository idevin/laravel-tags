import { useEffect } from 'react';

export interface ToastMessage {
    kind: 'success' | 'error';
    text: string;
}

export default function Toast({ message, onDone }: { message: ToastMessage; onDone: () => void }) {
    useEffect(() => {
        const timer = window.setTimeout(onDone, 3200);

        return () => window.clearTimeout(timer);
    }, [message, onDone]);

    return (
        <div className={'toast glass toast--' + message.kind} role="status">
            {message.text}
        </div>
    );
}
