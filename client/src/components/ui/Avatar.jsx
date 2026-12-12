import { useState } from "react";

// Profile photo with a fallback: shows the person's first letter when there is no photo
// or the photo fails to load, instead of a broken image icon.
export default function Avatar({ src, name, size = "size-6", className = "" }) {
    const [failed, setFailed] = useState(false);
    const initial = (name || "?").trim().charAt(0).toUpperCase();

    if (!src || failed) {
        return (
            <span aria-hidden="true" className={`${size} inline-flex shrink-0 items-center justify-center rounded-full bg-blue-100 text-[0.65rem] font-semibold text-blue-800 dark:bg-blue-500/20 dark:text-blue-200 ${className}`}>
                {initial}
            </span>
        );
    }
    return <img src={src} alt="" onError={() => setFailed(true)} className={`${size} shrink-0 rounded-full object-cover ${className}`} />;
}
