import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import MyTasksSidebar from './MyTasksSidebar'
import ProjectSidebar from './ProjectsSidebar'
import WorkspaceDropdown from './WorkspaceDropdown'
import { FolderOpenIcon, LayoutDashboardIcon, SettingsIcon, UsersIcon } from 'lucide-react'
import { useClerk } from '@clerk/clerk-react'

const menuItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboardIcon },
    { name: 'Projects', href: '/projects', icon: FolderOpenIcon },
    { name: 'Team', href: '/team', icon: UsersIcon },
]

const itemClass = 'relative flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-blue-300'

const Sidebar = ({ isSidebarOpen, setIsSidebarOpen }) => {

    const { openUserProfile } = useClerk()
    const sidebarRef = useRef(null)
    const location = useLocation()

    // On phones the sidebar slides over the page: close it when the user taps outside or opens a page.
    useEffect(() => {
        function handleClickOutside(event) {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
                setIsSidebarOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
    }, [setIsSidebarOpen])

    useEffect(() => {
        setIsSidebarOpen(false)
    }, [location.pathname, location.search, setIsSidebarOpen])

    return (
        <>
            {/* Dimmed page behind the open sidebar on phones */}
            {isSidebarOpen && <div className='fixed inset-0 z-20 bg-zinc-950/40 sm:hidden' aria-hidden='true' />}

            <aside ref={sidebarRef} aria-label='Main menu'
                className={`sidebar-navy dark z-30 flex h-screen w-68 shrink-0 flex-col bg-brand-dark text-zinc-300 transition-[left] duration-200 max-sm:fixed max-sm:top-0 ${isSidebarOpen ? 'max-sm:left-0' : 'max-sm:-left-full'}`}>

                {/* Brand: the wordmark from the welcome page, in white on the navy panel */}
                <div className='flex h-16 items-center gap-2.5 px-6'>
                    <span className='grid size-8 place-items-center rounded-lg bg-white/10 text-sm font-bold text-white ring-1 ring-white/15' aria-hidden='true'>P</span>
                    <span className='text-lg font-semibold tracking-tight text-white'>PlanWise</span>
                </div>

                <WorkspaceDropdown />

                <nav className='no-scrollbar flex-1 overflow-y-auto pb-6'>
                    <div className='space-y-0.5 px-3'>
                        {menuItems.map((item) => (
                            <NavLink to={item.href} key={item.name} end={item.href === '/'}
                                className={({ isActive }) => `${itemClass} ${isActive
                                    ? 'bg-white/10 font-medium text-white before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-r before:bg-blue-300'
                                    : 'text-zinc-300 hover:bg-white/5 hover:text-white'}`}>
                                <item.icon className='size-4' aria-hidden='true' />
                                {item.name}
                            </NavLink>
                        ))}
                        <button type='button' onClick={() => openUserProfile()} className={`${itemClass} text-zinc-300 hover:bg-white/5 hover:text-white`}>
                            <SettingsIcon className='size-4' aria-hidden='true' />
                            Account settings
                        </button>
                    </div>
                    <MyTasksSidebar />
                    <ProjectSidebar />
                </nav>
            </aside>
        </>
    )
}

export default Sidebar
