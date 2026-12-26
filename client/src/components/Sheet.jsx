import React, { useEffect, useRef, useState } from 'react';
import './Sheet.css';

const SLIDE_MS = 220; // the same as in Sheet.css

// A panel that slides up from the bottom. The browser's own dialog keeps the focus inside and closes on Escape.
// Something inside with data-focus gets the focus first.
export default function Sheet({ label, onClose, closeText = 'Close', children }) {
    const dialog = useRef(null);
    const body = useRef(null);
    const [leaving, setLeaving] = useState(false);

    useEffect(() => {
        const box = dialog.current;
        box.showModal();
        // By itself the focus would go to the first button, which is often at the very bottom
        (box.querySelector('[data-focus]') || body.current).focus();
        box.scrollTop = 0;
        return () => box.close();
    }, []);

    const close = () => {
        setLeaving(true);
        setTimeout(onClose, SLIDE_MS);
    };

    return (
        <dialog
            ref={dialog}
            className={`sheet ${leaving ? 'leaving' : ''}`}
            aria-label={label}
            onCancel={(e) => { e.preventDefault(); close(); }}
            onClick={(e) => { if (e.target === dialog.current) close(); }}
        >
            <div className="sheet-body" ref={body} tabIndex={-1}>
                {typeof children === 'function' ? children(close) : children}
            </div>
            {closeText && <div className="sheet-close"><button type="button" className="btn" onClick={close}>{closeText}</button></div>}
        </dialog>
    );
}
