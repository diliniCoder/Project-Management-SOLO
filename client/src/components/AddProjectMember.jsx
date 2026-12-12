import { useState } from "react";
import Dialog from "./ui/Dialog";
import Button from "./ui/Button";
import { inputClass, labelClass } from "./ui/labels";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import toast from "react-hot-toast";
import { fetchWorkspaces } from "../features/workspaceSlice";
import api from "../configs/api";

const AddProjectMember = ({ isDialogOpen, setIsDialogOpen }) => {



    const [searchParams] = useSearchParams();

    const id = searchParams.get('id');

    const {getToken} = useAuth()
    const dispatch = useDispatch()

    const currentWorkspace = useSelector((state) => state.workspace?.currentWorkspace || null);

    const project = currentWorkspace?.projects.find((p) => p.id === id);
    const projectMembersEmails = project?.members.map((member) => member.user.email) || [];
    const available = (currentWorkspace?.members || []).filter((member) => !projectMembersEmails.includes(member.user.email));

    const [email, setEmail] = useState('');
    const [isAdding, setIsAdding] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsAdding(true)
        try {
            const token = await getToken()
            await api.post(`/api/projects/${project.id}/addMember`, { email }, { headers: { Authorization: `Bearer ${token}` } })
            toast.success("Added to project successfully")
            setIsDialogOpen(false)
            dispatch(fetchWorkspaces({getToken}))

        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
            
        }finally{
            setIsAdding(false)
        }
        
        
    };

    return (
        <Dialog open={isDialogOpen} onClose={() => setIsDialogOpen(false)} title="Add a member to this project" size="max-w-md"
            description={project && <>Choose someone from this workspace to join <span className="font-medium text-zinc-700 dark:text-zinc-200">{project.name}</span>.</>}>
            <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                    <label htmlFor="project-member-email" className={labelClass}>Workspace member</label>
                    {available.length === 0 ? (
                        <p className="rounded-md bg-zinc-50 px-3 py-2.5 text-sm text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                            Everyone in this workspace is already on this project. Invite more people from the Team page first.
                        </p>
                    ) : (
                        <select id="project-member-email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} required >
                            <option value="">Select a member</option>
                            {available.map((member) => (
                                <option key={member.user.id} value={member.user.email}>
                                    {member.user.name ? `${member.user.name} (${member.user.email})` : member.user.email}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                <div className="flex justify-end gap-3">
                    <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={isAdding || !currentWorkspace || available.length === 0}>
                        {isAdding ? "Adding..." : "Add member"}
                    </Button>
                </div>
            </form>
        </Dialog>
    );
};

export default AddProjectMember;
