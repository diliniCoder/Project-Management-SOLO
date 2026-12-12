import { useMemo, useState } from "react";
import { UsersIcon, Search, UserPlus, FolderKanbanIcon, ListChecksIcon } from "lucide-react";
import { useSelector } from "react-redux";
import InviteMemberDialog from "../components/InviteMemberDialog";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Avatar from "../components/ui/Avatar";
import { inputClass, role as roleLabels } from "../components/ui/labels";

const RoleBadge = ({ value }) => (
    <Badge tone={value === "ADMIN" ? "purple" : "neutral"}>{roleLabels[value] || "Member"}</Badge>
);

const Team = () => {

    const [searchTerm, setSearchTerm] = useState("");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const currentWorkspace = useSelector((state) => state?.workspace?.currentWorkspace || null);
    const projects = useMemo(() => currentWorkspace?.projects || [], [currentWorkspace]);
    const users = useMemo(() => currentWorkspace?.members || [], [currentWorkspace]);
    const tasks = useMemo(() => projects.flatMap((project) => project.tasks || []), [projects]);

    // How many open tasks each person has, so the table shows who is carrying the work.
    const openTasksBy = useMemo(() => {
        const counts = {};
        tasks.filter((t) => t.status !== "DONE" && t.assigneeId).forEach((t) => {
            counts[t.assigneeId] = (counts[t.assigneeId] || 0) + 1;
        });
        return counts;
    }, [tasks]);

    const term = searchTerm.toLowerCase();
    const filteredUsers = users.filter(
        (member) =>
            member?.user?.name?.toLowerCase().includes(term) ||
            member?.user?.email?.toLowerCase().includes(term)
    );

    const stats = [
        { label: "Members", value: users.length, icon: UsersIcon },
        { label: "Active projects", value: projects.filter((p) => p.status !== "CANCELLED" && p.status !== "COMPLETED").length, icon: FolderKanbanIcon },
        { label: "Open tasks", value: tasks.filter((t) => t.status !== "DONE").length, icon: ListChecksIcon },
    ];

    const openCount = (member) => openTasksBy[member.user?.id || member.userId] || 0;

    return (
        <div className="mx-auto max-w-6xl space-y-6">
            <PageHeader
                title="Team"
                subtitle="Everyone in this workspace, their role and how many open tasks they have."
                actions={<Button onClick={() => setIsDialogOpen(true)}><UserPlus className="size-4" aria-hidden="true" /> Invite member</Button>}
            />
            <InviteMemberDialog isDialogOpen={isDialogOpen} setIsDialogOpen={setIsDialogOpen} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {stats.map(({ label, value, icon: Icon }) => (
                    <Card key={label} className="flex items-center justify-between p-5">
                        <div>
                            <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</p>
                            <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">{value}</p>
                        </div>
                        <span className="inline-flex size-9 items-center justify-center rounded-md bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-300">
                            <Icon className="size-4" aria-hidden="true" />
                        </span>
                    </Card>
                ))}
            </div>

            <Card className="overflow-hidden">
                <div className="border-b border-zinc-200 p-4 dark:border-zinc-800">
                    <div className="relative max-w-sm">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-zinc-400" aria-hidden="true" />
                        <input type="search" aria-label="Search team members" placeholder="Search by name or email" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${inputClass} pl-9`} />
                    </div>
                </div>

                {filteredUsers.length === 0 ? (
                    users.length === 0 ? (
                        <EmptyState icon={UsersIcon} title="No team members yet" text="Invite people by email to plan and track projects together." action={<Button onClick={() => setIsDialogOpen(true)}><UserPlus className="size-4" aria-hidden="true" /> Invite member</Button>} />
                    ) : (
                        <EmptyState icon={Search} title="No members match your search" text="Try a different name or email." />
                    )
                ) : (
                    <>
                        {/* Table on larger screens */}
                        <table className="hidden w-full text-left text-sm sm:table">
                            <thead className="bg-zinc-50 text-xs font-medium text-zinc-500 dark:bg-zinc-800/50 dark:text-zinc-400">
                                <tr>
                                    <th scope="col" className="px-5 py-2.5 font-medium">Name</th>
                                    <th scope="col" className="px-5 py-2.5 font-medium">Role</th>
                                    <th scope="col" className="px-5 py-2.5 text-right font-medium">Open tasks</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                                {filteredUsers.map((member) => (
                                    <tr key={member.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                                        <td className="px-5 py-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar src={member.user?.image} name={member.user?.name} size="size-8" />
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">{member.user?.name || "Unknown user"}</p>
                                                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{member.user?.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-3"><RoleBadge value={member.role} /></td>
                                        <td className="px-5 py-3 text-right font-medium tabular-nums text-zinc-700 dark:text-zinc-300">{openCount(member)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {/* List on phones */}
                        <ul className="divide-y divide-zinc-200 sm:hidden dark:divide-zinc-800">
                            {filteredUsers.map((member) => (
                                <li key={member.id} className="flex items-center gap-3 p-4">
                                    <Avatar src={member.user?.image} name={member.user?.name} size="size-9" />
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">{member.user?.name || "Unknown user"}</p>
                                        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{member.user?.email}</p>
                                        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{openCount(member)} open task{openCount(member) === 1 ? "" : "s"}</p>
                                    </div>
                                    <RoleBadge value={member.role} />
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </Card>
        </div>
    );
};

export default Team;
