// One button style for the whole signed-in app.
// Primary uses blue-600, the same blue as the AI Plan tab's buttons, so every screen matches it.
const base =
    "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors " +
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 " +
    "disabled:cursor-not-allowed disabled:opacity-50";

const variants = {
    primary: "bg-blue-600 text-white shadow-sm hover:bg-blue-700",
    secondary:
        "border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50 " +
        "dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
    ghost: "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100",
    danger: "bg-red-600 text-white shadow-sm hover:bg-red-700",
};

const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    icon: "size-9",
};

export default function Button({ variant = "primary", size = "md", className = "", type = "button", ...props }) {
    return <button type={type} className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}
