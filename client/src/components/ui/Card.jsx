// White panel with a thin border: the container every screen uses.
export function Card({ className = "", children, ...props }) {
    return (
        <div className={`rounded-xl border border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900 ${className}`} {...props}>
            {children}
        </div>
    );
}

// Title row at the top of a card, with an optional link or button on the right.
export function CardHeader({ title, icon: Icon, action, className = "" }) {
    return (
        <div className={`flex items-center justify-between gap-3 border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800 ${className}`}>
            <h2 className="flex items-center gap-2 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {Icon && <Icon className="size-4 text-zinc-500 dark:text-zinc-400" aria-hidden="true" />}
                {title}
            </h2>
            {action}
        </div>
    );
}
