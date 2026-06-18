import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Target, GitBranch, Clock, User, ShieldQuestion } from "lucide-react";
import api from "@/lib/api";
import { Panel, Overline, StateBadge, ProgressBar } from "@/components/primitives";
import { statusOf, dueIn, PRIORITY } from "@/lib/constants";

export default function Missions() {
  const { data: missions = [] } = useQuery({ queryKey: ["missions"], queryFn: async () => (await api.get("/missions")).data });
  const { data: agents = [] } = useQuery({ queryKey: ["agents"], queryFn: async () => (await api.get("/agents")).data });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (!selected && missions.length) setSelected(missions[0]);
  }, [missions, selected]);

  const agentName = (id) => agents.find((a) => a.id === id)?.name || "—";
  const agentColor = (id) => agents.find((a) => a.id === id)?.color || "#52525b";
  const m = selected;

  return (
    <div className="space-y-6">
      <div>
        <Overline>Goals · Missions · Subtasks</Overline>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Missions Board</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* List */}
        <div className="lg:col-span-5 space-y-2">
          {missions.map((mi) => (
            <Panel
              key={mi.id}
              hover
              data-testid={`mission-${mi.id}`}
              onClick={() => setSelected(mi)}
              className={`p-4 cursor-pointer ${m?.id === mi.id ? "border-amber-600/60 bg-zinc-900" : ""}`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={`font-mono text-[10px] uppercase ${PRIORITY[mi.priority]?.text}`}>{mi.priority}</span>
                <StateBadge status={mi.status} />
              </div>
              <h3 className="font-display font-bold text-zinc-100 mt-1.5 leading-tight">{mi.title}</h3>
              <div className="flex items-center gap-3 mt-2 text-[10px] font-mono text-zinc-500">
                <span className="flex items-center gap-1"><User className="w-3 h-3" /> {agentName(mi.owner_agent)}</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> due {dueIn(mi.due)}</span>
                <span className="flex items-center gap-1"><GitBranch className="w-3 h-3" /> {mi.tasks.length} tasks</span>
              </div>
              <div className="mt-3"><ProgressBar value={mi.progress} /></div>
            </Panel>
          ))}
        </div>

        {/* Detail / decomposition tree */}
        <div className="lg:col-span-7">
          {m && (
            <motion.div key={m.id} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
              <Panel className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Overline>Objective</Overline>
                    <h2 className="font-display text-xl font-bold text-zinc-100 mt-1">{m.title}</h2>
                    <p className="text-sm text-zinc-400 mt-2">{m.objective}</p>
                  </div>
                  <StateBadge status={m.status} />
                </div>

                <div className="grid grid-cols-3 gap-3 mt-5">
                  <Panel className="p-3"><Overline>Owner</Overline><p className="text-sm text-zinc-200 mt-1">{agentName(m.owner_agent)}</p></Panel>
                  <Panel className="p-3"><Overline>Due</Overline><p className="text-sm text-zinc-200 mt-1">{dueIn(m.due)}</p></Panel>
                  <Panel className="p-3"><Overline>Approval</Overline><p className="text-sm text-zinc-200 mt-1 capitalize">{m.approval_state}</p></Panel>
                </div>

                <div className="mt-6">
                  <Overline>Decomposition tree · Delegation chain</Overline>
                  <div className="mt-3 border-l border-zinc-800 ml-2">
                    {m.tasks.map((t, i) => (
                      <motion.div
                        key={t.id}
                        initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}
                        className="relative pl-5 pb-4 last:pb-0"
                      >
                        <span className="absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-zinc-950" style={{ background: statusOf(t.status).color }} />
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex-1">
                            <p className="text-sm text-zinc-200">{t.title}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="flex items-center gap-1 font-mono text-[10px]" style={{ color: agentColor(t.agent) }}>
                                <span className="w-1.5 h-1.5 rounded-full" style={{ background: agentColor(t.agent) }} />
                                {agentName(t.agent)}
                              </span>
                              {t.depends_on?.length > 0 && (
                                <span className="font-mono text-[10px] text-zinc-600">↳ depends on {t.depends_on.length}</span>
                              )}
                            </div>
                          </div>
                          <StateBadge status={t.status} />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {m.approval_state === "pending" && (
                  <div className="mt-5 flex items-center gap-2 p-3 rounded-sm bg-amber-500/10 border border-amber-500/30">
                    <ShieldQuestion className="w-4 h-4 text-amber-500" />
                    <span className="text-xs text-amber-300">This mission has actions awaiting your approval.</span>
                  </div>
                )}
              </Panel>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
