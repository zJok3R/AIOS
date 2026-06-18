import { motion } from "framer-motion";
import { statusOf } from "@/lib/constants";

export function Overline({ children, className = "" }) {
  return (
    <span className={`font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500 ${className}`}>
      {children}
    </span>
  );
}

export function Panel({ children, className = "", hover = false, ...props }) {
  return (
    <div
      className={`bg-zinc-900/60 border border-zinc-800 rounded-sm ${
        hover ? "transition-transform duration-200 hover:-translate-y-0.5 hover:border-zinc-700" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function StateBadge({ status, label }) {
  const s = statusOf(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border ${s.border} ${s.bg} font-mono text-[10px] uppercase tracking-wider ${s.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />
      {label || s.label}
    </span>
  );
}

export function MetricTile({ label, value, suffix, sub, accent = false, testid }) {
  return (
    <Panel className={`p-4 relative overflow-hidden ${accent ? "" : ""}`} data-testid={testid}>
      <Overline>{label}</Overline>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="font-mono text-3xl font-medium text-zinc-50 tabular-nums">{value}</span>
        {suffix && <span className="font-mono text-sm text-zinc-500">{suffix}</span>}
      </div>
      {sub && <div className="mt-1 text-xs text-zinc-500">{sub}</div>}
      {accent && <div className="absolute bottom-0 left-0 h-0.5 w-full bg-amber-600" />}
    </Panel>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="font-display text-lg font-bold tracking-tight text-zinc-100">{children}</h2>
      {action}
    </div>
  );
}

export function ProgressBar({ value, color = "bg-amber-600" }) {
  return (
    <div className="h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
      <motion.div
        className={`h-full ${color}`}
        initial={{ width: 0 }}
        animate={{ width: `${value}%` }}
        transition={{ duration: 0.8, ease: "easeOut" }}
      />
    </div>
  );
}

export const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.4, delay: i * 0.05, ease: "easeOut" } }),
};
