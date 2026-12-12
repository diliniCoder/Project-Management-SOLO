import { format } from "date-fns";
import { UserPlus, Save } from "lucide-react";
import { Card, CardHeader } from "./ui/Card";
import Button from "./ui/Button";
import Avatar from "./ui/Avatar";
import { Badge } from "./ui/Badge";
import { inputClass, labelClass } from "./ui/labels";
import { useEffect, useState } from "react";
import AddProjectMember from "./AddProjectMember";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { fetchWorkspaces } from "../features/workspaceSlice";
import { useAuth } from "@clerk/clerk-react";
import api from "../configs/api";

export default function ProjectSettings({ project }) {

    const dispatch = useDispatch()
    const {getToken} = useAuth()


    const [formData, setFormData] = useState({
        name: "New Website Launch",
        description: "Initial launch for new web platform.",
        status: "PLANNING",
        priority: "MEDIUM",
        start_date: "2025-09-10",
        end_date: "2025-10-15",
        progress: 30,
    });

    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true)
        toast.loading("Saving...")
        try {
            const token = await getToken();
            const {data} = await api.put('/api/projects', formData, {headers: {Authorization: `Bearer ${token}`}})
            setIsDialogOpen(false)
            dispatch(fetchWorkspaces({getToken}))
            toast.dismissAll()
            toast.success(data.message)
        } catch (error) {
            toast.dismissAll();
            toast.error(error?.response?.data?.message || error.message)
            
        }finally{
            setIsSubmitting(false)
        }

    };

    useEffect(() => {
        if (project) setFormData(project);
    }, [project]);

    const field = "space-y-1.5";

    return (
        <div className="grid gap-6 lg:grid-cols-5">
            <Card className="lg:col-span-3">
                <CardHeader title="Project details" />
                <form onSubmit={handleSubmit} className="space-y-5 p-5">
                    <div className={field}>
                        <label htmlFor="project-name" className={labelClass}>Project name</label>
                        <input id="project-name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className={inputClass} required />
                    </div>

                    <div className={field}>
                        <label htmlFor="project-description" className={labelClass}>Description</label>
                        <textarea id="project-description" rows={4} value={formData.description || ""} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={`${inputClass} resize-y`} />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className={field}>
                            <label htmlFor="project-status" className={labelClass}>Status</label>
                            <select id="project-status" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className={inputClass} >
                                <option value="PLANNING">Planning</option>
                                <option value="ACTIVE">Active</option>
                                <option value="ON_HOLD">On hold</option>
                                <option value="COMPLETED">Completed</option>
                                <option value="CANCELLED">Cancelled</option>
                            </select>
                        </div>
                        <div className={field}>
                            <label htmlFor="project-priority" className={labelClass}>Priority</label>
                            <select id="project-priority" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} className={inputClass} >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                            </select>
                        </div>
                        <div className={field}>
                            <label htmlFor="project-start-date" className={labelClass}>Start date</label>
                            <input id="project-start-date" type="date" value={formData.start_date ? format(new Date(formData.start_date), "yyyy-MM-dd") : ""} onChange={(e) => setFormData({ ...formData, start_date: e.target.value || null })} className={inputClass} />
                        </div>
                        <div className={field}>
                            <label htmlFor="project-end-date" className={labelClass}>End date</label>
                            <input id="project-end-date" type="date" value={formData.end_date ? format(new Date(formData.end_date), "yyyy-MM-dd") : ""} onChange={(e) => setFormData({ ...formData, end_date: e.target.value || null })} className={inputClass} />
                        </div>
                    </div>

                    <div className={field}>
                        <div className="flex items-center justify-between">
                            <label htmlFor="project-progress" className={labelClass}>Progress</label>
                            <span className="text-sm font-medium tabular-nums text-zinc-900 dark:text-zinc-100">{formData.progress}%</span>
                        </div>
                        <input id="project-progress" type="range" min="0" max="100" step="5" value={formData.progress} onChange={(e) => setFormData({ ...formData, progress: Number(e.target.value) })} className="w-full accent-blue-600" />
                    </div>

                    <div className="flex justify-end border-t border-zinc-200 pt-5 dark:border-zinc-800">
                        <Button type="submit" disabled={isSubmitting}>
                            <Save className="size-4" aria-hidden="true" /> {isSubmitting ? "Saving..." : "Save changes"}
                        </Button>
                    </div>
                </form>
            </Card>

            <Card className="self-start lg:col-span-2">
                <CardHeader
                    title={`Project members (${project.members.length})`}
                    action={<Button variant="secondary" size="sm" onClick={() => setIsDialogOpen(true)}><UserPlus className="size-3.5" aria-hidden="true" /> Add</Button>}
                />
                <AddProjectMember isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />

                {project.members.length === 0 ? (
                    <p className="px-5 py-6 text-center text-sm text-zinc-500 dark:text-zinc-400">No members yet. Add people from this workspace.</p>
                ) : (
                    <ul className="max-h-80 divide-y divide-zinc-200 overflow-y-auto dark:divide-zinc-800">
                        {project.members.map((member) => (
                            <li key={member.id} className="flex items-center gap-3 px-5 py-3">
                                <Avatar src={member.user?.image} name={member.user?.name || member.user?.email} size="size-8" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">{member.user?.name || member.user?.email || "Unknown"}</p>
                                    {member.user?.name && <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{member.user.email}</p>}
                                </div>
                                {project.team_lead === member.user?.id && <Badge tone="blue">Team lead</Badge>}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
        </div>
    );
}
