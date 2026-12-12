import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { loadTheme } from '../features/themeSlice'
import { fetchWorkspaces } from '../features/workspaceSlice'
import { CloudOffIcon } from 'lucide-react'
import Button from '../components/ui/Button'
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

    // Page-shaped placeholders only for the first load; later refreshes keep the page on screen.
    if (loading && workspaces.length === 0) return (
        <div className='flex h-screen bg-white dark:bg-zinc-950' role='status'>
            <span className='sr-only'>Loading your workspaces</span>
            <div className='hidden w-68 shrink-0 flex-col gap-3 bg-brand-dark p-6 sm:flex' aria-hidden='true'>
                <span className='mb-4 text-lg font-semibold tracking-tight text-white'>PlanWise</span>
                {[0, 1, 2, 3].map((i) => <div key={i} className='h-8 rounded-md bg-white/10' />)}
            </div>
            <div className='flex-1 space-y-6 p-6 xl:px-16 xl:py-10' aria-hidden='true'>
                <div className='skeleton h-36 w-full rounded-2xl' />
                <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
                    {[0, 1, 2, 3].map((i) => <div key={i} className='skeleton h-32 rounded-xl' />)}
                </div>
                <div className='grid gap-6 lg:grid-cols-3'>
                    <div className='skeleton h-72 rounded-xl lg:col-span-2' />
                    <div className='skeleton h-72 rounded-xl' />
                </div>
            </div>
        </div>
    )

    if (error && workspaces.length === 0) {
        return (
            <div className='flex min-h-screen items-center justify-center bg-zinc-50 p-6 dark:bg-zinc-950'>
                <div role='alert' className='w-full max-w-md rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900'>
                    <span className='mx-auto inline-flex size-11 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300'>
                        <CloudOffIcon className='size-5' aria-hidden='true' />
                    </span>
                    <h1 className='mt-4 text-lg font-semibold text-zinc-900 dark:text-white'>We couldn't load your workspaces</h1>
                    <p className='mt-1 text-sm text-zinc-500 dark:text-zinc-400'>{error}</p>
                    <Button className='mt-6' onClick={() => dispatch(fetchWorkspaces({ getToken }))}>Try again</Button>
                </div>
            </div>
        )
    }

    if(user && workspaces.length === 0){
        return(
            <div className='flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-50 p-6 dark:bg-zinc-950'>
                <div className='max-w-md text-center'>
                    <span className='text-lg font-semibold tracking-tight text-brand dark:text-blue-300'>PlanWise</span>
                    <h1 className='mt-3 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white'>Create your first workspace</h1>
                    <p className='mt-2 text-sm text-zinc-500 dark:text-zinc-400'>A workspace holds your team's projects. You can invite people to it once it's set up.</p>
                </div>
                <CreateOrganization />
            </div>
        )
    }

    return (
        <div className="flex bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
            <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
            <div className="flex h-screen min-w-0 flex-1 flex-col">
                <Navbar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
                <main className="h-full flex-1 overflow-y-auto p-4 sm:p-6 xl:p-10 xl:px-16">
                    <Outlet />
                </main>
            </div>
        </div>
    )
}

export default Layout
