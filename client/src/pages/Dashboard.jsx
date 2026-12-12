import { AlertTriangleIcon, CalendarClockIcon, ChevronRightIcon, Clock3Icon, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { format, isToday } from 'date-fns'
import { useUser } from '@clerk/clerk-react'
import StatsGrid from '../components/StatsGrid'
import ProjectOverview from '../components/ProjectOverview'
import RecentActivity from '../components/RecentActivity'
import TasksSummary from '../components/TasksSummary'
import CreateProjectDialog from '../components/CreateProjectDialog'

const greeting = (hour) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')

const Dashboard = () => {

    const { user } = useUser()
    const currentWorkspace = useSelector((state) => state?.workspace?.currentWorkspace)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const firstName = user?.firstName || user?.fullName?.split(' ')[0]
    const now = new Date()

    // The signed-in user's open tasks that are due today or already late, soonest first.
    const { dueToday, overdue, inProgress, focus } = useMemo(() => {
        const mine = (currentWorkspace?.projects || []).flatMap((p) =>
            (p.tasks || []).filter((t) => t.assigneeId === user?.id && t.status !== 'DONE').map((t) => ({ ...t, projectName: p.name }))
        )
        const today = mine.filter((t) => t.due_date && isToday(new Date(t.due_date)))
        const late = mine.filter((t) => t.due_date && new Date(t.due_date) < new Date() && !isToday(new Date(t.due_date)))
        return {
            dueToday: today.length,
            overdue: late.length,
            inProgress: mine.filter((t) => t.status === 'IN_PROGRESS').length,
            focus: [...late, ...today].sort((a, b) => new Date(a.due_date) - new Date(b.due_date)).slice(0, 3),
        }
    }, [currentWorkspace, user?.id])

    const chips = [
        { label: 'due today', value: dueToday, icon: CalendarClockIcon },
        { label: 'overdue', value: overdue, icon: AlertTriangleIcon, alert: overdue > 0 },
        { label: 'in progress', value: inProgress, icon: Clock3Icon },
    ]

    return (
        <div className='mx-auto max-w-6xl space-y-8'>
            {/* Today at a glance */}
            <section aria-labelledby='dashboard-title'
                className='relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-dark via-brand to-blue-700 p-6 text-white shadow-lg shadow-blue-900/20 sm:p-8'>
                <div className='pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-white/5' aria-hidden='true' />
                <div className='pointer-events-none absolute -bottom-24 right-24 size-48 rounded-full bg-blue-400/10' aria-hidden='true' />

                <div className='relative flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between'>
                    <div className='min-w-0'>
                        <p className='text-sm font-medium text-blue-200'>{format(now, 'EEEE, d MMMM')}</p>
                        <h1 id='dashboard-title' className='mt-1 text-2xl font-bold tracking-tight sm:text-3xl'>
                            {greeting(now.getHours())}{firstName ? `, ${firstName}` : ''}
                        </h1>
                        <p className='mt-1 text-sm text-blue-100'>
                            {currentWorkspace?.name ? `Here's your day in ${currentWorkspace.name}.` : "Here's your day."}
                        </p>
                        <ul className='mt-5 flex flex-wrap gap-2'>
                            {chips.map(({ label, value, icon: Icon, alert }) => (
                                <li key={label} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ring-1 ${alert ? 'bg-red-500/20 text-red-50 ring-red-300/40' : 'bg-white/10 text-blue-50 ring-white/15'}`}>
                                    <Icon className='size-3.5' aria-hidden='true' />
                                    <span className='font-semibold'>{value}</span> {label}
                                </li>
                            ))}
                        </ul>
                    </div>
                    <button type='button' onClick={() => setIsDialogOpen(true)}
                        className='inline-flex shrink-0 items-center gap-2 self-start rounded-md bg-white px-4 py-2 text-sm font-semibold text-brand shadow-sm transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'>
                        <Plus className='size-4' aria-hidden='true' /> New project
                    </button>
                </div>

                {focus.length > 0 && (
                    <div className='relative mt-6 border-t border-white/15 pt-5'>
                        <h2 className='text-xs font-semibold uppercase tracking-wide text-blue-200'>Needs you first</h2>
                        <ul className='mt-3 grid gap-2 md:grid-cols-3'>
                            {focus.map((task) => {
                                const late = !isToday(new Date(task.due_date))
                                return (
                                    <li key={task.id}>
                                        <Link to={`/taskDetails?projectId=${task.projectId}&taskId=${task.id}`}
                                            className='group flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2.5 ring-1 ring-white/10 transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white'>
                                            <span className={`size-2 shrink-0 rounded-full ${late ? 'bg-red-400' : 'bg-amber-300'}`} aria-hidden='true' />
                                            <span className='min-w-0 flex-1'>
                                                <span className='block truncate text-sm font-medium'>{task.title}</span>
                                                <span className='block truncate text-xs text-blue-200'>
                                                    {task.projectName} · {late ? `late since ${format(new Date(task.due_date), 'd MMM')}` : 'due today'}
                                                </span>
                                            </span>
                                            <ChevronRightIcon className='size-4 shrink-0 text-blue-200 transition group-hover:translate-x-0.5' aria-hidden='true' />
                                        </Link>
                                    </li>
                                )
                            })}
                        </ul>
                    </div>
                )}
            </section>
            <CreateProjectDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />

            <StatsGrid />

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <ProjectOverview />
                    <RecentActivity />
                </div>
                <TasksSummary />
            </div>
        </div>
    )
}

export default Dashboard
