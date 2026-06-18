// Shared status/role styling + helpers for AgenticOS

export const STATUS = {
  active: { label: "Active", color: "#10b981", dot: "bg-emerald-500", text: "text-emerald-400", border: "border-emerald-500/40", bg: "bg-emerald-500/10" },
  running: { label: "Running", color: "#d97706", dot: "bg-amber-500", text: "text-amber-400", border: "border-amber-500/40", bg: "bg-amber-500/10" },
  idle: { label: "Idle", color: "#3b82f6", dot: "bg-blue-500", text: "text-blue-400", border: "border-blue-500/40", bg: "bg-blue-500/10" },
  queued: { label: "Queued", color: "#a1a1aa", dot: "bg-zinc-500", text: "text-zinc-400", border: "border-zinc-600/50", bg: "bg-zinc-700/30" },
  waiting: { label: "Waiting", color: "#8b5cf6", dot: "bg-violet-500", text: "text-violet-400", border: "border-violet-500/40", bg: "bg-violet-500/10" },
  blocked: { label: "Blocked", color: "#f97316", dot: "bg-orange-500", text: "text-orange-400", border: "border-orange-500/40", bg: "bg-orange-500/10" },
  failed: { label: "Failed", color: "#ef4444", dot: "bg-red-500", text: "text-red-400", border: "border-red-500/40", bg: "bg-red-500/10" },
  completed: { label: "Completed", color: "#10b981", dot: "bg-emerald-500", text: "text-emerald-400", border: "border-emerald-500/40", bg: "bg-emerald-500/10" },
};

export const PRIORITY = {
  critical: { text: "text-red-400", border: "border-red-500/40", bg: "bg-red-500/10" },
  high: { text: "text-amber-400", border: "border-amber-500/40", bg: "bg-amber-500/10" },
  medium: { text: "text-blue-400", border: "border-blue-500/40", bg: "bg-blue-500/10" },
  low: { text: "text-zinc-400", border: "border-zinc-600/50", bg: "bg-zinc-700/30" },
};

export function statusOf(s) {
  return STATUS[s] || STATUS.queued;
}

export function timeAgo(iso) {
  if (!iso) return "—";
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return `${Math.floor(diff)}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function dueIn(iso) {
  if (!iso) return "—";
  const diff = (new Date(iso).getTime() - Date.now()) / 86400000;
  if (diff < 0) return "overdue";
  if (diff < 1) return "today";
  return `${Math.ceil(diff)}d`;
}
