import { SignInButton, SignUpButton } from '@clerk/clerk-react'
import { Sparkles, Route, UsersRound, Github, ArrowRight } from 'lucide-react'

const REPO_URL = 'https://github.com/diliniCoder/Project-Management-SOLO'

const features = [
    {
        icon: Sparkles,
        title: 'AI Plan Generator',
        text: 'Describe your project in a few sentences and get a draft plan of tasks, phases and durations to review and edit.',
    },
    {
        icon: Route,
        title: 'Critical Path (CPM)',
        text: 'See the start and finish date of every task and which tasks decide when the project ends.',
    },
    {
        icon: UsersRound,
        title: 'Team roles & tasks',
        text: 'Give admins, leads and members the right access, assign tasks and track their status together.',
    },
]

// Illustration of what a generated plan looks like (an example, not real data).
const exampleTasks = [
    { name: 'Gather requirements', start: 0, length: 2, critical: true },
    { name: 'Design screens', start: 2, length: 3, critical: true },
    { name: 'Write content', start: 2, length: 2, critical: false },
    { name: 'Build and test', start: 5, length: 4, critical: true },
    { name: 'Launch', start: 9, length: 1, critical: true },
]
const TOTAL_DAYS = 10

const primaryButton = 'inline-flex items-center justify-center gap-2 rounded-lg bg-brand px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'
const secondaryButton = 'inline-flex items-center justify-center rounded-lg border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-800 transition hover:border-gray-400 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

const Landing = () => {
    return (
        <div className='min-h-screen flex flex-col bg-gray-50 text-gray-900'>

            {/* Top bar */}
            <header className='bg-white border-b border-gray-200'>
                <div className='max-w-6xl mx-auto flex items-center justify-between px-5 sm:px-8 h-16'>
                    <span className='text-xl font-semibold tracking-tight text-brand'>PlanWise</span>
                    <SignInButton mode='modal'>
                        <button type='button' className='rounded-lg px-4 py-2 text-sm font-medium text-brand transition hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'>
                            Log in
                        </button>
                    </SignInButton>
                </div>
            </header>

            <main className='flex-1'>

                {/* Hero */}
                <section className='bg-white'>
                    <div className='max-w-6xl mx-auto grid gap-12 lg:grid-cols-2 lg:items-center px-5 sm:px-8 py-16 sm:py-24'>
                        <div>
                            <h1 className='text-4xl sm:text-5xl font-semibold leading-tight tracking-tight text-gray-900'>
                                Plan your projects in minutes, not days
                            </h1>
                            <p className='mt-5 text-lg leading-relaxed text-gray-600 max-w-xl'>
                                PlanWise turns a short project description into a task plan with timelines and the critical path, then lets your team track the work.
                            </p>
                            <div className='mt-8 flex flex-col sm:flex-row gap-3'>
                                <SignUpButton mode='modal'>
                                    <button type='button' className={primaryButton}>
                                        Get started <ArrowRight className='size-4' aria-hidden='true' />
                                    </button>
                                </SignUpButton>
                                <SignInButton mode='modal'>
                                    <button type='button' className={secondaryButton}>Log in</button>
                                </SignInButton>
                            </div>
                        </div>

                        <figure className='rounded-xl border border-gray-200 bg-gray-50 p-5 sm:p-6 shadow-sm'>
                            <figcaption className='flex items-center justify-between text-sm'>
                                <span className='font-medium text-gray-800'>Example plan</span>
                                <span className='flex items-center gap-2 text-gray-500'>
                                    <span className='inline-block size-2.5 rounded-sm bg-brand' aria-hidden='true' />
                                    Critical path
                                </span>
                            </figcaption>
                            <ul className='mt-5 space-y-3'>
                                {exampleTasks.map((task) => (
                                    <li key={task.name} className='grid grid-cols-[7.5rem_1fr] sm:grid-cols-[9rem_1fr] items-center gap-3'>
                                        <span className='truncate text-sm text-gray-700'>{task.name}</span>
                                        <span className='relative h-3 rounded-full bg-gray-200'>
                                            <span
                                                className={`absolute inset-y-0 rounded-full ${task.critical ? 'bg-brand' : 'bg-blue-300'}`}
                                                style={{ left: `${(task.start / TOTAL_DAYS) * 100}%`, width: `${(task.length / TOTAL_DAYS) * 100}%` }}
                                            />
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </figure>
                    </div>
                </section>

                {/* Features */}
                <section className='max-w-6xl mx-auto px-5 sm:px-8 py-16 sm:py-20'>
                    <h2 className='text-2xl sm:text-3xl font-semibold tracking-tight text-gray-900'>What you can do with PlanWise</h2>
                    <div className='mt-8 grid gap-5 md:grid-cols-3'>
                        {features.map(({ icon: Icon, title, text }) => (
                            <article key={title} className='rounded-xl border border-gray-200 bg-white p-6'>
                                <span className='inline-flex size-10 items-center justify-center rounded-lg bg-blue-50 text-brand'>
                                    <Icon className='size-5' aria-hidden='true' />
                                </span>
                                <h3 className='mt-4 text-lg font-medium text-gray-900'>{title}</h3>
                                <p className='mt-2 text-sm leading-relaxed text-gray-600'>{text}</p>
                            </article>
                        ))}
                    </div>
                </section>
            </main>

            {/* Footer */}
            <footer className='border-t border-gray-200 bg-white'>
                <div className='max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 px-5 sm:px-8 py-6 text-sm text-gray-600'>
                    <p>Built by Dilini Sewwandi</p>
                    <a href={REPO_URL} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-2 rounded hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'>
                        <Github className='size-4' aria-hidden='true' />
                        View on GitHub
                    </a>
                </div>
            </footer>
        </div>
    )
}

export default Landing
