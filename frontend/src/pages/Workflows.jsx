import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Play, Pause, RotateCw, Zap, GitMerge, ShieldCheck, Diamond, Bot } from "lucide-react";
import api from "@/lib/api";
import { Panel, Overline, StateBadge } from "@/components/primitives";
import { statusOf, timeAgo } from "@/lib/constants";

const NODE_ICON = { trigger: Zap, agent: Bot, condition: Diamond, approval: ShieldCheck };
const NODE_W = 150;
const NODE_H = 64;

function WorkflowGraph({ wf, agents }) {
  const nodeById = Object.fromEntries(wf.nodes.map((n) => [n.id, n]));
  const maxX = Math.max(...wf.nodes.map((n) => n.x)) + NODE_W + 40;
  const maxY = Math.max(...wf.nodes.map((n) => n.y)) + NODE_H + 40;

  return (
    <div className="relative w-full overflow-x-auto bg-grid rounded-sm border border-zinc-800" style={{ minHeight: 380 }}>
      <svg width={maxX} height={Math.max(maxY, 380)} className="block">
        {wf.edges.map(([from, to], i) => {
          const a = nodeById[from], b = nodeById[to];
          if (!a || !b) return null;
          const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2;
          const x2 = b.x, y2 = b.y + NODE_H / 2;
          const mx = (x1 + x2) / 2;
          const active = b.state === "running" || b.state === "waiting";
          return (
            <path
              key={i}
              d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`}
              fill="none"
              stroke={active ? "#d97706" : "#3f3f46"}
              strokeWidth="1.5"
              className={active ? "flow-line" : ""}
            />
          );
        })}
        {wf.nodes.map((n) => {
          const Icon = NODE_ICON[n.type] || Bot;
          const s = statusOf(n.state);
          const ag = agents.find((a) => a.id === n.agent);
          return (
            <foreignObject key={n.id} x={n.x} y={n.y} width={NODE_W} height={NODE_H}>
              <div className={`h-full w-full bg-zinc-900 border rounded-sm px-3 py-2 flex flex-col justify-center ${s.border}`} style={{ borderLeftWidth: 3, borderLeftColor: s.color }}>
                <div className="flex items-center gap-1.5">
                  <Icon className="w-3 h-3" style={{ color: s.color }} />
                  <span className="font-mono text-[9px] uppercase tracking-wider text-zinc-500">{n.type}</span>
                  <span className={`ml-auto w-1.5 h-1.5 rounded-full ${s.dot} ${n.state === "running" ? "pulse-dot" : ""}`} />
                </div>
                <p className="text-xs text-zinc-200 mt-0.5 leading-tight truncate">{n.label}</p>
                {ag && <span className="font-mono text-[9px] mt-0.5" style={{ color: ag.color }}>{ag.name}</span>}
              </div>
            </foreignObject>
          );
        })}
      </svg>
    </div>
  );
}

export default function Workflows() {
  const { data: workflows = [] } = useQuery({ queryKey: ["workflows"], queryFn: async () => (await api.get("/workflows")).data });
  const { data: agents = [] } = useQuery({ queryKey: ["agents"], queryFn: async () => (await api.get("/agents")).data });
  const [sel, setSel] = useState(null);

  useEffect(() => { if (!sel && workflows.length) setSel(workflows[0]); }, [workflows, sel]);
  const wf = sel;

  return (
    <div className="space-y-6">
      <div>
        <Overline>Visual automation hub</Overline>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Workflows</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {workflows.map((w) => (
          <button
            key={w.id}
            data-testid={`workflow-tab-${w.id}`}
            onClick={() => setSel(w)}
            className={`h-9 px-3 rounded-sm text-xs border flex items-center gap-2 transition-colors ${
              wf?.id === w.id ? "bg-zinc-800 border-amber-600/60 text-zinc-100" : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${statusOf(w.status).dot}`} />
            {w.name}
          </button>
        ))}
      </div>

      {wf && (
        <motion.div key={wf.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Panel className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold text-zinc-100">{wf.name}</h2>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 bg-zinc-800 rounded-sm text-zinc-400">v{wf.version}</span>
                </div>
                <p className="font-mono text-[11px] text-zinc-500 mt-1">{wf.trigger}</p>
              </div>
              <div className="flex items-center gap-2">
                <StateBadge status={wf.status} />
                <button className="h-9 w-9 flex items-center justify-center bg-amber-600 hover:bg-amber-700 text-black rounded-sm" data-testid="wf-run"><Play className="w-4 h-4" /></button>
                <button className="h-9 w-9 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-sm"><Pause className="w-4 h-4" /></button>
                <button className="h-9 w-9 flex items-center justify-center bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-sm"><RotateCw className="w-4 h-4" /></button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
              {[["Runs", wf.runs], ["Success rate", `${wf.success_rate}%`], ["Version", `v${wf.version}`], ["Last run", timeAgo(wf.last_run)]].map(([k, v]) => (
                <div key={k} className="border-l-2 border-zinc-800 pl-3">
                  <Overline>{k}</Overline>
                  <p className="font-mono text-lg text-zinc-100 mt-0.5">{v}</p>
                </div>
              ))}
            </div>

            <WorkflowGraph wf={wf} agents={agents} />

            <div className="flex flex-wrap gap-4 mt-4 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              {["queued", "running", "waiting", "blocked", "failed", "completed"].map((s) => (
                <span key={s} className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${statusOf(s).dot}`} />{s}</span>
              ))}
            </div>
          </Panel>
        </motion.div>
      )}
    </div>
  );
}
