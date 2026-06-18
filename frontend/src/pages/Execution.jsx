import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Cpu, GitBranch, Wrench, FileOutput, ShieldCheck, AlertTriangle, Brain, Check, X, Edit3, StopCircle, RotateCw } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { Panel, Overline, StateBadge } from "@/components/primitives";
import { statusOf, timeAgo } from "@/lib/constants";

const KIND_ICON = {
  decision: Brain, tool: Wrench, output: FileOutput, handoff: GitBranch,
  action: Cpu, approval: ShieldCheck, exception: AlertTriangle,
};

export default function Execution() {
  const { data: log = [] } = useQuery({ queryKey: ["execution"], queryFn: async () => (await api.get("/execution")).data });
  const { data: agents = [] } = useQuery({ queryKey: ["agents"], queryFn: async () => (await api.get("/agents")).data });
  const { data: missions = [] } = useQuery({ queryKey: ["missions"], queryFn: async () => (await api.get("/missions")).data });

  const mission = missions.find((m) => m.id === "mission-rag");
  const ag = (id) => agents.find((a) => a.id === id);

  const intervene = (label) => toast.success(`${label} sent`, { description: "Human intervention recorded in audit log" });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Overline>Real-time mission execution</Overline>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Execution View</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => intervene("Stop")} className="h-9 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-sm border border-zinc-700 flex items-center gap-1.5"><StopCircle className="w-3.5 h-3.5" /> Stop</button>
          <button onClick={() => intervene("Retry")} className="h-9 px-3 bg-amber-600 hover:bg-amber-700 text-black text-xs rounded-sm flex items-center gap-1.5"><RotateCw className="w-3.5 h-3.5" /> Retry</button>
        </div>
      </div>

      {mission && (
        <Panel className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <Overline>Active mission</Overline>
              <h2 className="font-display text-lg font-bold text-zinc-100 mt-0.5">{mission.title}</h2>
            </div>
            <StateBadge status={mission.status} />
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {mission.context_sources?.map((c) => (
              <span key={c} className="font-mono text-[10px] px-2 py-1 bg-zinc-900 border border-amber-600/30 rounded-sm text-amber-500/80">ctx · {c}</span>
            ))}
            <span className="font-mono text-[10px] px-2 py-1 text-zinc-500">active context bundles</span>
          </div>
        </Panel>
      )}

      <div className="max-w-3xl">
        <div className="border-l border-zinc-800 ml-2">
          {log.map((e, i) => {
            const Icon = KIND_ICON[e.kind] || Cpu;
            const a = ag(e.agent);
            const s = statusOf(e.status === "ok" ? "completed" : e.status);
            return (
              <motion.div
                key={e.id}
                initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}
                className="relative pl-6 pb-5 last:pb-0"
                data-testid={`exec-${e.id}`}
              >
                <span className="absolute -left-[11px] top-0 w-5 h-5 rounded-full bg-zinc-950 border-2 flex items-center justify-center" style={{ borderColor: s.color }}>
                  <Icon className="w-2.5 h-2.5" style={{ color: s.color }} />
                </span>
                <Panel className={`p-4 ${e.status === "error" ? "border-red-500/40" : e.status === "waiting" ? "border-violet-500/40" : ""}`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {a && <span className="w-2 h-2 rounded-full" style={{ background: a.color }} />}
                      <span className="font-mono text-[11px]" style={{ color: a?.color || "#a1a1aa" }}>{a?.name || "system"}</span>
                      <span className="font-mono text-[10px] text-zinc-600 uppercase">{e.kind}</span>
                    </div>
                    <span className="font-mono text-[10px] text-zinc-600">{timeAgo(e.ts)}</span>
                  </div>
                  <p className="text-sm text-zinc-200 mt-1.5">{e.title}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{e.detail}</p>

                  {e.kind === "approval" && e.status === "waiting" && (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => intervene("Approval")} className="h-8 px-3 bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs rounded-sm flex items-center gap-1"><Check className="w-3 h-3" /> Approve</button>
                      <button onClick={() => intervene("Rejection")} className="h-8 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-sm flex items-center gap-1"><X className="w-3 h-3" /> Reject</button>
                      <button onClick={() => intervene("Edit context")} className="h-8 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-sm flex items-center gap-1"><Edit3 className="w-3 h-3" /> Edit context</button>
                    </div>
                  )}
                  {e.status === "error" && (
                    <div className="flex gap-2 mt-3">
                      <button onClick={() => intervene("Reroute")} className="h-8 px-3 bg-amber-600 hover:bg-amber-700 text-black text-xs rounded-sm flex items-center gap-1"><GitBranch className="w-3 h-3" /> Reroute</button>
                      <button onClick={() => intervene("Retry")} className="h-8 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-sm flex items-center gap-1"><RotateCw className="w-3 h-3" /> Retry step</button>
                    </div>
                  )}
                </Panel>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
