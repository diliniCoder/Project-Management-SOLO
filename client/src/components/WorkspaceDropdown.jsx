import { useState, useRef, useEffect } from "react";
import { ChevronsUpDown, Check, Plus } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { setCurrentWorkspace } from "../features/workspaceSlice";
import { useNavigate } from "react-router-dom";
import { useClerk, useOrganizationList } from "@clerk/clerk-react";

function WorkspaceDropdown() {

    const {setActive, userMemberships, isLoaded} = useOrganizationList({userMemberships: true})

    const {openCreateOrganization} = useClerk()

    const { workspaces } = useSelector((state) => state.workspace);
    const currentWorkspace = useSelector((state) => state.workspace?.currentWorkspace || null);
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const dispatch = useDispatch();
    const navigate = useNavigate();

    const onSelectWorkspace = async (organizationId) => {
        await setActive({ organization: organizationId });
        dispatch(setCurrentWorkspace(organizationId));
        setIsOpen(false);
        await navigate('/');
    };

    // Close dropdown on outside click
    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (currentWorkspace && isLoaded) {
            setActive({ organization: currentWorkspace.id }).catch(() => undefined);
        }
        // setActive is left out on purpose: Clerk may hand back a new function on each render,
        // and re-running this would call setActive again and again.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentWorkspace, isLoaded]);

    return (
        <div className="relative mx-3 mb-4" ref={dropdownRef}>
            <button type="button" onClick={() => setIsOpen(prev => !prev)} aria-expanded={isOpen} aria-haspopup="true"
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-200 p-2.5 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-blue-600 dark:border-zinc-800 dark:hover:bg-zinc-800">
                <div className="flex min-w-0 items-center gap-3">
                    <WorkspaceLogo src={currentWorkspace?.image_url} name={currentWorkspace?.name} />
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                            {currentWorkspace?.name || "Select workspace"}
                        </p>
                        <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                            {workspaces.length} workspace{workspaces.length !== 1 ? "s" : ""}
                        </p>
                    </div>
                </div>
                <ChevronsUpDown className="size-4 shrink-0 text-zinc-400" aria-hidden="true" />
            </button>

            {isOpen && (
                <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
                    <div className="p-1.5">
                        <p className="mb-1 px-2 pt-1 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                            Workspaces
                        </p>
                        {(userMemberships?.data ?? []).map(({ organization }) => (
                            <button
                                key={organization.id}
                                type="button"
                                onClick={() => onSelectWorkspace(organization.id)}
                                className="flex w-full items-center gap-3 rounded-md p-2 text-left hover:bg-zinc-100 dark:hover:bg-zinc-800"
                            >
                                <WorkspaceLogo src={organization.imageUrl} name={organization.name} small />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-white">
                                        {organization.name}
                                    </p>
                                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                                        {organization.membersCount || 0} member{organization.membersCount === 1 ? "" : "s"}
                                    </p>
                                </div>
                                {currentWorkspace?.id === organization.id && (
                                    <Check className="size-4 shrink-0 text-blue-600 dark:text-blue-400" aria-label="Current workspace" />
                                )}
                            </button>
                        ))}
                    </div>

                    <div className="border-t border-zinc-200 p-1.5 dark:border-zinc-700">
                        <button
                            type="button"
                            onClick={() => {
                                openCreateOrganization();
                                setIsOpen(false);
                            }}
                            className="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                        >
                            <Plus className="size-4" aria-hidden="true" /> New workspace
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

// Workspace picture, or its first letter when there is none.
function WorkspaceLogo({ src, name, small = false }) {
    const size = small ? "size-6 text-xs" : "size-8 text-sm";
    if (src) return <img src={src} alt="" className={`${size} shrink-0 rounded-md object-cover`} />;
    return (
        <span aria-hidden="true" className={`${size} inline-flex shrink-0 items-center justify-center rounded-md bg-brand font-semibold text-white`}>
            {(name || "W").charAt(0).toUpperCase()}
        </span>
    );
}

export default WorkspaceDropdown;
