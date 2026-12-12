import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { FolderOpenIcon, SearchIcon, SquareCheckIcon } from 'lucide-react'

// Search box in the top bar: finds projects and tasks in the current workspace as you type.
// (It used to be a box that looked like search but did nothing.)
export default function GlobalSearch() {
    const navigate = useNavigate()
    const projects = useSelector((state) => state?.workspace?.currentWorkspace?.projects || [])
    const [query, setQuery] = useState('')
    const [open, setOpen] = useState(false)
    const boxRef = useRef(null)

    const results = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (!q) return []
        const projectHits = projects
            .filter((p) => p.name?.toLowerCase().includes(q))
            .slice(0, 4)
            .map((p) => ({ id: p.id, kind: 'Project', title: p.name, url: `/projectsDetail?id=${p.id}&tab=tasks` }))
        const taskHits = projects
            .flatMap((p) => (p.tasks || []).map((t) => ({ ...t, projectName: p.name })))
            .filter((t) => t.title?.toLowerCase().includes(q))
            .slice(0, 6)
            .map((t) => ({ id: t.id, kind: 'Task', title: t.title, meta: t.projectName, url: `/taskDetails?projectId=${t.projectId}&taskId=${t.id}` }))
        return [...projectHits, ...taskHits]
    }, [projects, query])

    useEffect(() => {
        const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false)
        document.addEventListener('mousedown', close)
        return () => document.removeEventListener('mousedown', close)
    }, [])

    const go = (url) => {
        navigate(url)
        setQuery('')
        setOpen(false)
    }

    return (
        <div ref={boxRef} className="relative w-full max-w-sm">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
            <input
                type="search"
                aria-label="Search projects and tasks"
                placeholder="Search projects and tasks"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
                onFocus={() => setOpen(true)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') setOpen(false)
                    if (e.key === 'Enter' && results[0]) go(results[0].url)
                }}
                className="w-full rounded-md border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder-zinc-500 transition focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 dark:border-zinc-700 dark:bg-zinc-800 dark:text-white dark:placeholder-zinc-400 dark:focus:bg-zinc-900"
            />

            {open && query.trim() && (
                <div className="absolute left-0 right-0 top-full z-40 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                    {results.length === 0 ? (
                        <p className="px-4 py-3 text-sm text-zinc-500 dark:text-zinc-400">No projects or tasks match "{query.trim()}"</p>
                    ) : (
                        <ul className="max-h-80 overflow-y-auto py-1">
                            {results.map((r) => (
                                <li key={`${r.kind}-${r.id}`}>
                                    <button type="button" onClick={() => go(r.url)} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-zinc-50 focus-visible:bg-zinc-50 focus-visible:outline-none dark:hover:bg-zinc-800 dark:focus-visible:bg-zinc-800">
                                        {r.kind === 'Project'
                                            ? <FolderOpenIcon className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                                            : <SquareCheckIcon className="size-4 shrink-0 text-zinc-400" aria-hidden="true" />}
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-zinc-900 dark:text-zinc-100">{r.title}</span>
                                            <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">{r.kind}{r.meta ? ` in ${r.meta}` : ''}</span>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}
        </div>
    )
}
