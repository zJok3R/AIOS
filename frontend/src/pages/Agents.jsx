import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Sparkline } from "@/components/Sparkline";
import { Cpu, Shield, Wrench, Activity as ActIcon } from "lucide-react";
import api from "@/lib/api";
import { useUI } from "@/context/UIContext";
import { Panel, Overline, StateBadge, ProgressBar, fadeUp } from "@/components/primitives";
import { timeAgo } from "@/lib/constants";

const ROLE_FILTERS = ["All", "Planner", "Research", "Builder", "Automation", "Knowledge", "Operator", "Critic / QA"];

function AgentDetail({ agent, missions }) {
  const mission = missions.find((m) => m.id === agent.active_mission);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-sm flex items-center justify-center font-display font-bold text-black text-lg" style={{ background: agent.color }}>
          {agent.name[0]}
        </div>
        <div>
          <h4 className="font-display text-lg font-bold text-zinc-100">{agent.name}</h4>
          <Overline>{agent.role}</Overline>
        </div>
        <div className="ml-auto"><StateBadge status={agent.status} /></div>
      </div>

      <p className="text-sm text-zinc-400">{agent.specialization}</p>

      <div className="grid grid-cols-3 gap-2">
        {[["Trust", `${agent.trust}%`], ["Utilization", `${agent.utilization}%`], ["Success", `${agent.success_rate}%`]].map(([k, v]) => (
          <Panel key={k} className="p-3 text-center">
            <Overline>{k}</Overline>
            <div className="font-mono text-xl text-zinc-100 mt-1">{v}</div>
          </Panel>
        ))}
      </div>

      <div>
        <Overline>Performance trend</Overline>
        <div className="mt-2"><Sparkline data={agent.perf_series} color={agent.color} height={48} /></div>
      </div>

      <div>
        <Overline>Active mission</Overline>
        <Panel className="p-3 mt-2">
          <p className="text-sm text-zinc-200">{mission?.title || "No active mission — idle"}</p>
          {mission && <div className="mt-2"><ProgressBar value={mission.progress} color="bg-amber-600" /></div>}
        </Panel>
      </div>

      <div>
        <Overline>Allowed tools</Overline>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {agent.tools.map((t) => (
            <span key={t} className="font-mono text-[10px] px-2 py-1 bg-zinc-900 border border-zinc-800 rounded-sm text-zinc-400">{t}</span>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2"><Shield className="w-3.5 h-3.5 text-amber-500 mt-0.5" /><div><Overline>Escalation rule</Overline><p className="text-xs text-zinc-400 mt-0.5">{agent.escalation_rule}</p></div></div>
        <div className="flex items-start gap-2"><ActIcon className="w-3.5 h-3.5 text-amber-500 mt-0.5" /><div><Overline>Last activity</Overline><p className="text-xs text-zinc-400 mt-0.5">{timeAgo(agent.last_activity)} · {agent.tasks_completed} tasks completed</p></div></div>
      </div>

      <div className="grid grid-cols-2 gap-2 pt-2">
        <button className="h-9 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs rounded-sm border border-zinc-700">Adjust scope</button>
        <button className="h-9 bg-amber-600 hover:bg-amber-700 text-black text-xs rounded-sm">Configure permissions</button>
      </div>
    </div>
  );
}

export default function Agents() {
  const { openPanel } = useUI();
  const [filter, setFilter] = useState("All");
  const { data: agents = [] } = useQuery({ queryKey: ["agents"], queryFn: async () => (await api.get("/agents")).data });
  const { data: missions = [] } = useQuery({ queryKey: ["missions"], queryFn: async () => (await api.get("/missions")).data });

  const shown = filter === "All" ? agents : agents.filter((a) => a.role === filter);

  const open = (a) => openPanel({ subtitle: "Agent Detail", title: a.name, content: <AgentDetail agent={a} missions={missions} /> });

  return (
    <div className="space-y-6">
      <div>
        <Overline>Specialized agent registry</Overline>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Agents</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {ROLE_FILTERS.map((r) => (
          <button
            key={r}
            data-testid={`filter-${r.toLowerCase().replace(/[^a-z]/g, "")}`}
            onClick={() => setFilter(r)}
            className={`h-8 px-3 rounded-sm font-mono text-[11px] uppercase tracking-wider border transition-colors ${
              filter === r ? "bg-amber-600 text-black border-amber-600" : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700"
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shown.map((a, i) => (
          <motion.div key={a.id} variants={fadeUp} initial="hidden" animate="show" custom={i}>
            <Panel hover className="p-5 cursor-pointer" data-testid={`agent-card-${a.id}`} onClick={() => open(a)}>
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-sm flex items-center justify-center font-display font-bold text-black" style={{ background: a.color }}>{a.name[0]}</div>
                  <div>
                    <Overline>{a.role}</Overline>
                    <h3 className="font-display font-bold text-zinc-100 leading-tight">{a.name}</h3>
                  </div>
                </div>
                <StateBadge status={a.status} />
              </div>

              <p className="text-xs text-zinc-500 mt-3 line-clamp-2 h-8">{a.specialization}</p>

              <div className="mt-4 space-y-2.5">
                <div>
                  <div className="flex justify-between text-[10px] font-mono text-zinc-500 mb-1"><span>UTILIZATION</span><span className="text-zinc-300">{a.utilization}%</span></div>
                  <ProgressBar value={a.utilization} color="bg-amber-600" />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5"><Shield className="w-3 h-3 text-emerald-500" /><span className="font-mono text-[11px] text-zinc-400">Trust {a.trust}%</span></div>
                  <Sparkline data={a.perf_series} color={a.color} width={70} height={24} />
                </div>
              </div>

              <div className="flex flex-wrap gap-1 mt-4 pt-3 border-t border-zinc-800">
                {a.tools.slice(0, 3).map((t) => (
                  <span key={t} className="font-mono text-[9px] px-1.5 py-0.5 bg-zinc-900 border border-zinc-800 rounded-sm text-zinc-500">{t}</span>
                ))}
                {a.tools.length > 3 && <span className="font-mono text-[9px] px-1.5 py-0.5 text-zinc-600">+{a.tools.length - 3}</span>}
              </div>
            </Panel>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
