// Page title, one line of context and the page's main action, the same on every screen.
export default function PageHeader({ title, subtitle, actions, children }) {
    return (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {children}
                <h1 className="text-2xl font-bold tracking-tight sm:text-3xl text-zinc-900 dark:text-white">{title}</h1>
                {subtitle && <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{subtitle}</p>}
            </div>
            {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
        </div>
    );
}
