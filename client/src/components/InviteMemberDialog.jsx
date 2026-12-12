import { useState } from "react";
import { Mail } from "lucide-react";
import Dialog from "./ui/Dialog";
import Button from "./ui/Button";
import { inputClass, labelClass } from "./ui/labels";
import { useSelector } from "react-redux";
import { useOrganization } from "@clerk/clerk-react";
import toast from "react-hot-toast";


const InviteMemberDialog = ({ isDialogOpen, setIsDialogOpen }) => {

    const currentWorkspace = useSelector((state) => state.workspace?.currentWorkspace || null);
    const { organization } = useOrganization();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        email: "",
        role: "org:member",
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            if (!organization) {
                throw new Error("Select a workspace before inviting a member");
            }
            await organization.inviteMember({ emailAddress: formData.email, role: formData.role });
            toast.success("Invitation sent successfully")
            setFormData({ email: "", role: "org:member" })
            setIsDialogOpen(false)
        } catch (error) {
            toast.error(error.response?.data?.message || error.message)
            
        }finally{
            setIsSubmitting(false)
        }

    };

    return (
        <Dialog open={isDialogOpen} onClose={() => setIsDialogOpen(false)} title="Invite a team member" size="max-w-md"
            description={currentWorkspace && <>They'll get an email invitation to join <span className="font-medium text-zinc-700 dark:text-zinc-200">{currentWorkspace.name}</span>.</>}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                    <label htmlFor="email" className={labelClass}>Email address</label>
                    <div className="relative">
                        <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                        <input id="email" type="email" autoComplete="off" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="name@example.com" className={`${inputClass} pl-9`} required />
                    </div>
                </div>

                <div className="space-y-1.5">
                    <label htmlFor="invite-role" className={labelClass}>Role</label>
                    <select id="invite-role" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className={inputClass} aria-describedby="invite-role-hint" >
                        <option value="org:member">Member</option>
                        <option value="org:admin">Admin</option>
                    </select>
                    <p id="invite-role-hint" className="text-xs text-zinc-500 dark:text-zinc-400">
                        {formData.role === "org:admin" ? "Admins can create projects and manage people in this workspace." : "Members work on the projects they're added to."}
                    </p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={isSubmitting || !currentWorkspace}>{isSubmitting ? "Sending..." : "Send invitation"}</Button>
                </div>
            </form>
        </Dialog>
    );
};

export default InviteMemberDialog;
