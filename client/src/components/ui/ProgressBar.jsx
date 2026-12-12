// Thin progress bar with the value exposed to screen readers.
export default function ProgressBar({ value = 0, label }) {
    const pct = Math.min(100, Math.max(0, Number(value) || 0));
    return (
        <span role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
            className="block h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <span className="block h-full rounded-full bg-blue-600 transition-[width] dark:bg-blue-500" style={{ width: `${pct}%` }} />
        </span>
    );
}
