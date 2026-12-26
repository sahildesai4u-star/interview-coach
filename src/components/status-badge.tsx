const STYLES: Record<string, string> = {
  open: "bg-amber-100 text-amber-800",
  in_progress: "bg-blue-100 text-blue-800",
  resolved: "bg-emerald-100 text-emerald-800",
};
const LABELS: Record<string, string> = { open: "Open", in_progress: "In progress", resolved: "Resolved" };

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STYLES[status] || "bg-line"}`}>
      {LABELS[status] || status}
    </span>
  );
}
