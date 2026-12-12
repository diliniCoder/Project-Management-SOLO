// What a list shows when it has nothing in it: an icon, what's missing and what to do next.
export default function EmptyState({ icon: Icon, title, text, action, compact = false }) {
    return (
        <div className={`flex flex-col items-center text-center ${compact ? "px-4 py-8" : "px-6 py-14"}`}>
            {Icon && (
                <span className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
                    <Icon className="size-5" aria-hidden="true" />
                </span>
            )}
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{title}</p>
            {text && <p className="mt-1 max-w-sm text-sm text-zinc-500 dark:text-zinc-400">{text}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}
