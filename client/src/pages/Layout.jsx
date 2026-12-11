import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { loadTheme } from '../features/themeSlice'
import { fetchWorkspaces } from '../features/workspaceSlice'
import { Loader2Icon } from 'lucide-react'
import {useUser, useAuth, SignIn, CreateOrganization} from '@clerk/clerk-react'

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const { loading, workspaces, error } = useSelector((state) => state.workspace)
    const dispatch = useDispatch()
    const { user, isLoaded } = useUser()
    const {getToken} = useAuth()

    // Initial load of theme
    useEffect(() => {
        dispatch(loadTheme())
    }, [dispatch])

    // Initial load of workspaces
    useEffect(() => {
        if (isLoaded && user && workspaces.length === 0 && !error) {
            dispatch(fetchWorkspaces({getToken}))
        }
    }, [dispatch, getToken, isLoaded, user, workspaces.length, error])

    if(!user){
        return(
            <div className='flex justify-center items-center h-screen bg-white
            dark:bg-zinc-950'>
                <SignIn />
            </div>
        )
        }

    // Full-screen spinner only for the first load; later refreshes keep the page on screen.
    if (loading && workspaces.length === 0) return (
        <div className='flex items-center justify-center h-screen bg-white dark:bg-zinc-950'>
            <Loader2Icon className="size-7 text-blue-500 animate-spin" />
        </div>
    )

    if (error && workspaces.length === 0) {
        return (
            <div className='min-h-screen flex flex-col gap-4 justify-center items-center bg-white dark:bg-zinc-950 text-zinc-800 dark:text-zinc-200 p-6 text-center'>
                <p className='text-lg font-medium'>Could not load your workspaces</p>
                <p className='text-sm text-zinc-500'>{error}</p>
                <button onClick={() => dispatch(fetchWorkspaces({ getToken }))} className='px-4 py-2 rounded bg-blue-600 text-white text-sm'>Try again</button>
            </div>
        )
    }

    if(user && workspaces.length === 0){
        return(
            <div className='min-h-screen flex justify-center items-center'>
                <CreateOrganization />
            </div>
        )
    }

    return (
        <div className="flex bg-white dark:bg-zinc-950 text-gray-900 dark:text-slate-100">
            <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
            <div className="flex-1 flex flex-col h-screen">
                <Navbar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
                <div className="flex-1 h-full p-6 xl:p-10 xl:px-16 overflow-y-scroll">
                    <Outlet />
                </div>
            </div>
        </div>
    )
}

export default Layout
