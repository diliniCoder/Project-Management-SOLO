import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { useUser } from '@clerk/clerk-react'
import StatsGrid from '../components/StatsGrid'
import ProjectOverview from '../components/ProjectOverview'
import RecentActivity from '../components/RecentActivity'
import TasksSummary from '../components/TasksSummary'
import CreateProjectDialog from '../components/CreateProjectDialog'
import PageHeader from '../components/ui/PageHeader'
import Button from '../components/ui/Button'

const Dashboard = () => {

    const { user } = useUser()
    const workspaceName = useSelector((state) => state?.workspace?.currentWorkspace?.name)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const firstName = user?.firstName || user?.fullName?.split(' ')[0]

    return (
        <div className='mx-auto max-w-6xl space-y-8'>
            <PageHeader
                title={firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
                subtitle={workspaceName ? `Here's where things stand in ${workspaceName} today.` : "Here's where your projects stand today."}
                actions={<Button onClick={() => setIsDialogOpen(true)}><Plus className='size-4' aria-hidden='true' /> New project</Button>}
            />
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
