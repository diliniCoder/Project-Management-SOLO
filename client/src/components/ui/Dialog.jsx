import { useEffect, useId, useRef } from "react";
import { XIcon } from "lucide-react";

// Shared pop-up window. It is announced as a dialog to screen readers, closes with Esc
// or a click outside, and moves keyboard focus inside when it opens.
export default function Dialog({ open, onClose, title, description, children, size = "max-w-lg" }) {
    const titleId = useId();
    const panelRef = useRef(null);
    // Kept in a ref so typing in the form (which re-renders the parent) doesn't move focus back to the first field.
    const closeRef = useRef(onClose);
    useEffect(() => { closeRef.current = onClose; }, [onClose]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e) => e.key === "Escape" && closeRef.current();
        document.addEventListener("keydown", onKey);
        const firstField = panelRef.current?.querySelector("input, textarea, select");
        (firstField || panelRef.current)?.focus();
        return () => document.removeEventListener("keydown", onKey);
    }, [open]);

    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
            <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={titleId}
                className={`relative max-h-[90vh] w-full ${size} overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 text-left text-zinc-900 shadow-xl outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100`}>
                <button type="button" onClick={onClose} aria-label="Close"
                    className="absolute right-3 top-3 rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-800 dark:hover:text-zinc-200">
                    <XIcon className="size-4" aria-hidden="true" />
                </button>
                <h2 id={titleId} className="pr-8 text-lg font-semibold">{title}</h2>
                {description && <div className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{description}</div>}
                <div className="mt-5">{children}</div>
            </div>
        </div>
    );
}
