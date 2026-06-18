import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { FileText, BookMarked, Shield, Brain, Database, Clock, Download, Trash2 } from "lucide-react";
import api from "@/lib/api";
import { Panel, Overline } from "@/components/primitives";
import { timeAgo } from "@/lib/constants";

const TYPE_META = {
  document: { icon: FileText, color: "#3b82f6", label: "Document" },
  playbook: { icon: BookMarked, color: "#d97706", label: "Playbook" },
  policy: { icon: Shield, color: "#10b981", label: "Policy" },
  memory: { icon: Brain, color: "#8b5cf6", label: "Memory" },
};

const FILTERS = ["All", "document", "playbook", "policy", "memory"];

export default function Knowledge() {
  const { data: items = [] } = useQuery({ queryKey: ["knowledge"], queryFn: async () => (await api.get("/knowledge")).data });
  const { data: agents = [] } = useQuery({ queryKey: ["agents"], queryFn: async () => (await api.get("/agents")).data });
  const [filter, setFilter] = useState("All");

  const shown = filter === "All" ? items : items.filter((i) => i.type === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Overline>Context · Memory · Playbooks</Overline>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Knowledge Hub</h1>
        </div>
        <div className="flex items-center gap-2">
          <button className="h-9 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-sm border border-zinc-700 flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export all</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            data-testid={`kn-filter-${f}`}
            onClick={() => setFilter(f)}
            className={`h-8 px-3 rounded-sm font-mono text-[11px] uppercase tracking-wider border transition-colors ${
              filter === f ? "bg-amber-600 text-black border-amber-600" : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:border-zinc-700"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {shown.map((it, i) => {
          const meta = TYPE_META[it.type] || TYPE_META.document;
          const Icon = meta.icon;
          return (
            <motion.div key={it.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Panel hover className="p-5" data-testid={`kn-${it.id}`}>
                <div className="flex items-start justify-between">
                  <div className="w-9 h-9 rounded-sm flex items-center justify-center" style={{ background: `${meta.color}1a`, border: `1px solid ${meta.color}40` }}>
                    <Icon className="w-4 h-4" style={{ color: meta.color }} />
                  </div>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded-sm bg-zinc-800 text-zinc-400 flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> {it.retention}
                  </span>
                </div>
                <h3 className="font-display font-bold text-zinc-100 mt-3 leading-tight">{it.title}</h3>
                <p className="text-xs text-zinc-500 mt-1.5 line-clamp-2 h-8">{it.summary}</p>

                <div className="flex flex-wrap gap-1 mt-3">
                  {it.tags.map((t) => <span key={t} className="font-mono text-[9px] px-1.5 py-0.5 bg-zinc-900 border border-zinc-800 rounded-sm text-zinc-500">#{t}</span>)}
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-zinc-800">
                  <div className="flex items-center -space-x-1.5">
                    {it.used_by.map((aid) => {
                      const ag = agents.find((a) => a.id === aid);
                      return ag ? (
                        <span key={aid} title={ag.name} className="w-5 h-5 rounded-full border border-zinc-950 flex items-center justify-center text-[9px] font-bold text-black" style={{ background: ag.color }}>{ag.name[0]}</span>
                      ) : null;
                    })}
                    <span className="pl-3 font-mono text-[10px] text-zinc-600">{it.size} · {timeAgo(it.updated)}</span>
                  </div>
                  <button className="text-zinc-600 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </Panel>
            </motion.div>
          );
        })}
      </div>

      <Panel className="p-4 flex items-center gap-3 border-emerald-500/20">
        <Database className="w-4 h-4 text-emerald-500" />
        <p className="text-xs text-zinc-400">
          Retention windows and deletion triggers are enforced per data category. Context activation is logged per agent for auditability.
        </p>
      </Panel>
    </div>
  );
}
