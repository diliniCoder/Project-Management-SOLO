import { useState } from "react";
import { XIcon } from "lucide-react";
import Dialog from "./ui/Dialog";
import Button from "./ui/Button";
import { inputClass, labelClass } from "./ui/labels";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { useAuth } from "@clerk/clerk-react";
import { addProject } from "../features/workspaceSlice";
import api from "../configs/api";


const CreateProjectDialog = ({ isDialogOpen, setIsDialogOpen }) => {

    const{getToken} = useAuth()
    const dispatch = useDispatch()

    const { currentWorkspace } = useSelector((state) => state.workspace);

    const [formData, setFormData] = useState({
        name: "",
        description: "",
        status: "PLANNING",
        priority: "MEDIUM",
        start_date: "",
        end_date: "",
        team_members: [],
        team_lead: "",
        progress: 0,
    });

    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if(!formData.team_lead){
                return toast.error("Please select a team lead")
            }
            setIsSubmitting(true)
            const token = await getToken();
            const {data} = await api.post("/api/projects", {workspaceId: currentWorkspace.id, ...formData}, {headers: {Authorization: `Bearer ${token}`}})
            dispatch(addProject(data.project))
            setIsSubmitting(false)
            setIsDialogOpen(false)
            toast.success(data.message || "Project created")
        } catch (error) {
            toast.error(error?.response?.data?.message || error.message)
            
        }
        finally{
            setIsSubmitting(false)
        }
        
    };

    const removeTeamMember = (email) => {
        setFormData((prev) => ({ ...prev, team_members: prev.team_members.filter(m => m !== email) }));
    };

    const members = currentWorkspace?.members || [];
    const memberLabel = (member) => member.user.name ? `${member.user.name} (${member.user.email})` : member.user.email;
    const field = "space-y-1.5";

    return (
        <Dialog open={isDialogOpen} onClose={() => setIsDialogOpen(false)} title="New project"
            description={currentWorkspace && <>In workspace <span className="font-medium text-zinc-700 dark:text-zinc-200">{currentWorkspace.name}</span></>}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className={field}>
                    <label htmlFor="project-name" className={labelClass}>Project name</label>
                    <input id="project-name" type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Mobile app launch" className={inputClass} required />
                </div>

                <div className={field}>
                    <label htmlFor="project-description" className={labelClass}>Description <span className="font-normal text-zinc-400">(optional)</span></label>
                    <textarea id="project-description" rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="What is this project about?" className={`${inputClass} resize-y`} />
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
                        <input id="project-start-date" type="date" value={formData.start_date} onChange={(e) => setFormData({ ...formData, start_date: e.target.value })} className={inputClass} />
                    </div>
                    <div className={field}>
                        <label htmlFor="project-end-date" className={labelClass}>End date</label>
                        <input id="project-end-date" type="date" value={formData.end_date} onChange={(e) => setFormData({ ...formData, end_date: e.target.value })} min={formData.start_date || undefined} className={inputClass} />
                    </div>
                </div>

                <div className={field}>
                    <label htmlFor="project-team-lead" className={labelClass}>Project lead</label>
                    <select id="project-team-lead" value={formData.team_lead} required
                        onChange={(e) => setFormData({ ...formData, team_lead: e.target.value, team_members: e.target.value ? [...new Set([...formData.team_members, e.target.value])] : formData.team_members })}
                        className={inputClass} >
                        <option value="">Select a lead</option>
                        {members.map((member) => (
                            <option key={member.user.email} value={member.user.email}>{memberLabel(member)}</option>
                        ))}
                    </select>
                </div>

                <div className={field}>
                    <label htmlFor="project-team-members" className={labelClass}>Team members</label>
                    <select id="project-team-members" value="" className={inputClass}
                        onChange={(e) => {
                            const email = e.target.value;
                            if (email && !formData.team_members.includes(email)) {
                                setFormData((prev) => ({ ...prev, team_members: [...prev.team_members, email] }));
                            }
                        }}
                    >
                        <option value="">Add a team member</option>
                        {members
                            .filter((member) => !formData.team_members.includes(member.user.email))
                            .map((member) => (
                                <option key={member.user.email} value={member.user.email}>{memberLabel(member)}</option>
                            ))}
                    </select>
                    {formData.team_members.length > 0 && (
                        <ul className="flex flex-wrap gap-2 pt-1" aria-label="Selected team members">
                            {formData.team_members.map((email) => (
                                <li key={email} className="inline-flex items-center gap-1 rounded-md bg-blue-50 py-1 pl-2 pr-1 text-xs font-medium text-blue-800 ring-1 ring-inset ring-blue-200 dark:bg-blue-500/10 dark:text-blue-200 dark:ring-blue-500/30">
                                    {email}
                                    {email === formData.team_lead && <span className="text-blue-600/80 dark:text-blue-300/80">· lead</span>}
                                    <button type="button" onClick={() => removeTeamMember(email)} aria-label={`Remove ${email}`} disabled={email === formData.team_lead}
                                        className="rounded p-0.5 hover:bg-blue-100 disabled:opacity-40 dark:hover:bg-blue-500/20">
                                        <XIcon className="size-3" aria-hidden="true" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting || !currentWorkspace}>
                        {isSubmitting ? "Creating..." : "Create project"}
                    </Button>
                </div>
            </form>
        </Dialog>
    );
};

export default CreateProjectDialog;
