import { PanelLeft, MoonIcon, SunIcon } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { toggleTheme } from '../features/themeSlice'
import { UserButton } from '@clerk/clerk-react'
import GlobalSearch from './GlobalSearch'

const iconButton = 'inline-flex size-9 items-center justify-center rounded-md text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-blue-600 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white'

const Navbar = ({ setIsSidebarOpen }) => {

    const dispatch = useDispatch();
    const { theme } = useSelector(state => state.theme);
    const isLight = theme === "light";

    return (
        <header className="w-full shrink-0 border-b border-zinc-200 bg-white px-4 py-2.5 sm:px-6 xl:px-16 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                    <button type="button" onClick={() => setIsSidebarOpen(true)} aria-label="Open menu" className={`${iconButton} sm:hidden`}>
                        <PanelLeft className="size-5" aria-hidden="true" />
                    </button>
                    <GlobalSearch />
                </div>

                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => dispatch(toggleTheme())} aria-label={isLight ? "Switch to dark mode" : "Switch to light mode"} title={isLight ? "Dark mode" : "Light mode"} className={iconButton}>
                        {isLight ? <MoonIcon className="size-4" aria-hidden="true" /> : <SunIcon className="size-4" aria-hidden="true" />}
                    </button>
                    <UserButton />
                </div>
            </div>
        </header>
    )
}

export default Navbar
