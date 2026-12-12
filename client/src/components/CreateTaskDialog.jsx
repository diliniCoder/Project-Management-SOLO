import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { format } from "date-fns";
import { useAuth } from "@clerk/clerk-react";
import api from "../configs/api";
import toast from "react-hot-toast";
import { addTask } from "../features/workspaceSlice";
import Dialog from "./ui/Dialog";
import Button from "./ui/Button";
import { inputClass, labelClass } from "./ui/labels";

export default function CreateTaskDialog({ showCreateTask, setShowCreateTask, projectId }) {
    
    const {getToken} = useAuth()
    const  dispatch = useDispatch()
    
    const currentWorkspace = useSelector((state) => state.workspace?.currentWorkspace || null);
    const project = currentWorkspace?.projects.find((p) => p.id === projectId);
    const teamMembers = project?.members || [];

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        type: "TASK",
        status: "TODO",
        priority: "MEDIUM",
        assigneeId: "",
        due_date: "",
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true)
        try {
            const token = await getToken();
            const {data } = await api.post('/api/tasks', {...formData,workspaceId: currentWorkspace.id, projectId},{headers: { Authorization: `Bearer ${token}`}})
            setShowCreateTask(false)
            setFormData({
                title:"",
                description:"",
                type:"TASK",
                status: "TODO",
                priority: "MEDIUM",
                assigneeId:"",
                due_date:"",
            })
            toast.success(data.message)
            dispatch(addTask(data.task))

        } catch (error) {
            toast.error(error?.response?.data?.message || error.message);
        }finally{
            setIsSubmitting(false)
        }


    };

    const field = "space-y-1.5";

    return (
        <Dialog open={showCreateTask} onClose={() => setShowCreateTask(false)} title="New task" size="max-w-md"
            description={project && <>In project <span className="font-medium text-zinc-700 dark:text-zinc-200">{project.name}</span></>}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className={field}>
                    <label htmlFor="title" className={labelClass}>Title</label>
                    <input id="title" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="e.g. Design the sign-up screen" className={inputClass} required />
                </div>

                <div className={field}>
                    <label htmlFor="description" className={labelClass}>Description <span className="font-normal text-zinc-400">(optional)</span></label>
                    <textarea id="description" rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Add details, links or acceptance criteria" className={`${inputClass} resize-y`} />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className={field}>
                        <label htmlFor="task-type" className={labelClass}>Type</label>
                        <select id="task-type" value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className={inputClass} >
                            <option value="TASK">Task</option>
                            <option value="FEATURE">Feature</option>
                            <option value="BUG">Bug</option>
                            <option value="IMPROVEMENT">Improvement</option>
                            <option value="OTHER">Other</option>
                        </select>
                    </div>
                    <div className={field}>
                        <label htmlFor="task-priority" className={labelClass}>Priority</label>
                        <select id="task-priority" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })} className={inputClass} >
                            <option value="LOW">Low</option>
                            <option value="MEDIUM">Medium</option>
                            <option value="HIGH">High</option>
                        </select>
                    </div>
                    <div className={field}>
                        <label htmlFor="task-assignee" className={labelClass}>Assignee</label>
                        <select id="task-assignee" value={formData.assigneeId} onChange={(e) => setFormData({ ...formData, assigneeId: e.target.value })} className={inputClass} >
                            <option value="">Unassigned</option>
                            {teamMembers.map((member) => (
                                <option key={member?.user.id} value={member?.user.id}>
                                    {member?.user.name || member?.user.email}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className={field}>
                        <label htmlFor="task-status" className={labelClass}>Status</label>
                        <select id="task-status" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className={inputClass} >
                            <option value="TODO">To do</option>
                            <option value="IN_PROGRESS">In progress</option>
                            <option value="DONE">Done</option>
                        </select>
                    </div>
                </div>

                <div className={field}>
                    <label htmlFor="task-due-date" className={labelClass}>Due date</label>
                    <input id="task-due-date" type="date" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} min={new Date().toISOString().split('T')[0]} className={inputClass} required aria-describedby="task-due-date-hint" />
                    {formData.due_date && (
                        <p id="task-due-date-hint" className="text-xs text-zinc-500 dark:text-zinc-400">{format(new Date(formData.due_date), "EEEE, d MMMM yyyy")}</p>
                    )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={() => setShowCreateTask(false)}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting}>{isSubmitting ? "Creating..." : "Create task"}</Button>
                </div>
            </form>
        </Dialog>
    );
}
