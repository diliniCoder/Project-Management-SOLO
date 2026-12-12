import { humanize, priority, projectStatus, taskStatus, tones } from "./labels";

export function Badge({ tone = "neutral", children, className = "" }) {
    return (
        <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]} ${className}`}>
            {children}
        </span>
    );
}

const fromMap = (map) =>
    function MappedBadge({ value, className }) {
        const entry = map[value] || { label: humanize(value), tone: "neutral" };
        return <Badge tone={entry.tone} className={className}>{entry.label}</Badge>;
    };

export const ProjectStatusBadge = fromMap(projectStatus);
export const TaskStatusBadge = fromMap(taskStatus);

export function PriorityBadge({ value, className }) {
    const entry = priority[value] || { label: humanize(value), tone: "neutral" };
    return <Badge tone={entry.tone} className={className}>{entry.label} priority</Badge>;
}
