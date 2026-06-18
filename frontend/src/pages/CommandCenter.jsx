import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Zap, Check, X, ChevronRight, Sparkles, Loader2, Cpu, GitBranch } from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { useUI } from "@/context/UIContext";
import AgentCore3D from "@/components/AgentCore3D";
import { Panel, Overline, MetricTile, SectionTitle, StateBadge, ProgressBar, fadeUp } from "@/components/primitives";
import { statusOf, timeAgo, dueIn, PRIORITY } from "@/lib/constants";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger,
} from "@/components/ui/dialog";

function DelegateDialog({ agents }) {
  const [open, setOpen] = useState(false);
  const [goal, setGoal] = useState("");
  const [constraints, setConstraints] = useState("");
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState(null);
  const [err, setErr] = useState("");

  const run = async () => {
    if (!goal.trim()) return;
    setBusy(true);
    setPlan(null);
    setErr("");
    try {
      const { data } = await api.post("/planner/decompose", { goal, constraints });
      setPlan(data);
      toast.success("Atlas decomposed your goal", { description: `${data.missions?.length || 0} mission(s) generated` });
    } catch (e) {
      const msg = e.response?.data?.detail || "Planner is temporarily unavailable. Try again shortly.";
      setErr(typeof msg === "string" ? msg : "Planner is temporarily unavailable.");
      toast.error("Planner unavailable", { description: typeof msg === "string" ? msg : "Try again" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          data-testid="delegate-button"
          className="group flex items-center gap-2 h-10 px-4 bg-amber-600 hover:bg-amber-700 text-black font-medium text-sm rounded-sm transition-colors"
        >
          <Zap className="w-4 h-4" />
          Delegate a goal
        </button>
      </DialogTrigger>
      <DialogContent className="bg-zinc-950 border-zinc-800 max-w-2xl rounded-sm max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2 text-zinc-100">
            <Sparkles className="w-4 h-4 text-amber-500" />
            Delegate to Atlas · Planner Agent
          </DialogTitle>
          <DialogDescription className="text-zinc-500 text-xs">
            Atlas (Claude Sonnet 4.5) decomposes your goal into structured missions and agent-owned subtasks.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <div>
            <Overline>Goal</Overline>
            <textarea
              data-testid="goal-input"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Build and ship a customer feedback analysis pipeline with weekly reports"
              rows={3}
              className="mt-1 w-full p-3 bg-zinc-900 border border-zinc-800 focus:border-amber-600 rounded-sm text-sm outline-none resize-none text-zinc-100 placeholder:text-zinc-600"
            />
          </div>
          <div>
            <Overline>Constraints (optional)</Overline>
            <input
              data-testid="constraints-input"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              placeholder="e.g. GDPR-compliant, no external data transfer, done in 5 days"
              className="mt-1 w-full h-10 px-3 bg-zinc-900 border border-zinc-800 focus:border-amber-600 rounded-sm text-sm outline-none text-zinc-100 placeholder:text-zinc-600"
            />
          </div>
          <button
            data-testid="run-planner"
            onClick={run}
            disabled={busy || !goal.trim()}
            className="w-full h-11 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-black font-medium rounded-sm flex items-center justify-center gap-2 transition-colors"
          >
            {busy ? <><Loader2 className="w-4 h-4 animate-spin" /> Atlas is decomposing…</> : <><Cpu className="w-4 h-4" /> Decompose into missions</>}
          </button>

          {err && (
            <div className="text-xs text-red-400 font-mono bg-red-500/10 border border-red-500/30 rounded-sm px-3 py-2" data-testid="planner-error">
              {err}
            </div>
          )}

          {plan?.missions?.map((m, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              <Panel className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Overline>Mission {i + 1}</Overline>
                    <h4 className="font-display font-bold text-zinc-100 mt-0.5">{m.title}</h4>
                    <p className="text-xs text-zinc-400 mt-1">{m.objective}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 rounded-sm border font-mono text-[10px] uppercase ${PRIORITY[m.priority]?.text} ${PRIORITY[m.priority]?.border} ${PRIORITY[m.priority]?.bg}`}>
                    {m.priority}
                  </span>
                </div>
                <div className="mt-3 space-y-1.5">
                  {m.tasks?.map((t, j) => (
                    <div key={j} className="flex items-center gap-2 text-xs">
                      <GitBranch className="w-3 h-3 text-zinc-600" />
                      <span className="text-zinc-300 flex-1">{t.title}</span>
                      <span className="font-mono text-[10px] text-amber-500/80 uppercase">{t.agent_role}</span>
                    </div>
                  ))}
                </div>
              </Panel>
            </motion.div>
          ))}
          {plan && (
            <button
              onClick={() => { toast.success("Missions queued for review"); setOpen(false); setPlan(null); setGoal(""); }}
              className="w-full h-10 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm rounded-sm border border-zinc-700"
              data-testid="accept-plan"
            >
              Accept & queue missions
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function CommandCenter() {
  const { openPanel } = useUI();
  const { data: summary } = useQuery({ queryKey: ["summary"], queryFn: async () => (await api.get("/summary")).data });
  const { data: agents = [] } = useQuery({ queryKey: ["agents"], queryFn: async () => (await api.get("/agents")).data });
  const { data: missions = [] } = useQuery({ queryKey: ["missions"], queryFn: async () => (await api.get("/missions")).data });
  const { data: approvals = [], refetch: refetchApprovals } = useQuery({ queryKey: ["approvals"], queryFn: async () => (await api.get("/approvals")).data });
  const { data: activity = [] } = useQuery({ queryKey: ["activity"], queryFn: async () => (await api.get("/activity")).data });

  const act = async (id, decision) => {
    await api.post(`/approvals/${id}/action`, { decision });
    toast[decision === "approve" ? "success" : "message"](`Approval ${decision === "approve" ? "granted" : "rejected"}`);
    refetchApprovals();
  };

  const priorityMissions = [...missions].sort((a, b) => {
    const order = { critical: 0, high: 1, medium: 2, low: 3 };
    return order[a.priority] - order[b.priority];
  });

  const openApprovals = () =>
    openPanel({
      subtitle: "Approval Inbox",
      title: `${approvals.length} pending decisions`,
      content: (
        <div className="space-y-3">
          {approvals.map((ap) => (
            <Panel key={ap.id} className="p-3">
              <div className="flex items-center justify-between">
                <span className={`font-mono text-[10px] uppercase ${PRIORITY[ap.risk]?.text}`}>{ap.risk} risk</span>
                <span className="font-mono text-[10px] text-zinc-500">{timeAgo(ap.requested)}</span>
              </div>
              <p className="text-sm text-zinc-200 mt-1 font-medium">{ap.title}</p>
              <p className="text-xs text-zinc-500 mt-1">{ap.summary}</p>
              <div className="flex gap-2 mt-3">
                <button onClick={() => act(ap.id, "approve")} className="flex-1 h-8 bg-emerald-600/90 hover:bg-emerald-600 text-white text-xs rounded-sm flex items-center justify-center gap-1">
                  <Check className="w-3 h-3" /> Approve
                </button>
                <button onClick={() => act(ap.id, "reject")} className="flex-1 h-8 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs rounded-sm flex items-center justify-center gap-1">
                  <X className="w-3 h-3" /> Reject
                </button>
              </div>
            </Panel>
          ))}
          {approvals.length === 0 && <p className="text-sm text-zinc-500">No pending approvals. The queue is clear.</p>}
        </div>
      ),
    });

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Overline>Workspace · Solo Operator</Overline>
          <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Command Center</h1>
        </div>
        <DelegateDialog agents={agents} />
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile testid="metric-agents" label="Active Agents" value={summary?.active_agents ?? "—"} suffix={`/ ${summary?.total_agents ?? ""}`} accent sub="Live orchestration" />
        <MetricTile testid="metric-missions" label="Running Missions" value={summary?.running_missions ?? "—"} suffix={`/ ${summary?.total_missions ?? ""}`} sub="In execution" />
        <MetricTile testid="metric-approvals" label="Pending Approvals" value={summary?.pending_approvals ?? "—"} sub="Awaiting decision" />
        <MetricTile testid="metric-trust" label="Avg Trust" value={summary?.avg_trust ?? "—"} suffix="%" sub="Across registry" />
      </div>

      {/* Hero + side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 3D core */}
        <Panel className="lg:col-span-8 relative overflow-hidden min-h-[380px] flex flex-col">
          <div className="absolute inset-0 bg-grid opacity-40" />
          <div className="relative z-10 flex items-start justify-between p-5">
            <div>
              <Overline>Agent Core</Overline>
              <h3 className="font-display text-lg font-bold text-zinc-100 mt-0.5">Live orchestration mesh</h3>
            </div>
            <StateBadge status="active" label="Streaming" />
          </div>
          <AgentCore3D agents={agents} />
          <div className="relative z-10 mt-auto p-5 flex flex-wrap gap-x-5 gap-y-2">
            {agents.slice(0, 7).map((a) => (
              <div key={a.id} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ background: a.color }} />
                <span className="font-mono text-[10px] text-zinc-400 uppercase tracking-wider">{a.name}</span>
              </div>
            ))}
          </div>
        </Panel>

        {/* Approval inbox */}
        <Panel className="lg:col-span-4 p-5 flex flex-col">
          <SectionTitle action={
            <button onClick={openApprovals} data-testid="open-approvals-panel" className="text-xs text-amber-500 hover:text-amber-400 flex items-center gap-0.5">
              View all <ChevronRight className="w-3 h-3" />
            </button>
          }>
            Approval Inbox
          </SectionTitle>
          <div className="space-y-2.5 flex-1">
            {approvals.slice(0, 3).map((ap) => (
              <div key={ap.id} className="border-l-2 border-amber-600/60 pl-3 py-1" data-testid={`approval-${ap.id}`}>
                <div className="flex items-center justify-between">
                  <span className={`font-mono text-[10px] uppercase ${PRIORITY[ap.risk]?.text}`}>{ap.risk} risk</span>
                  <span className="font-mono text-[10px] text-zinc-500">{timeAgo(ap.requested)}</span>
                </div>
                <p className="text-sm text-zinc-200 mt-0.5">{ap.title}</p>
                <div className="flex gap-2 mt-2">
                  <button onClick={() => act(ap.id, "approve")} className="h-7 px-3 bg-emerald-600/90 hover:bg-emerald-600 text-white text-[11px] rounded-sm">Approve</button>
                  <button onClick={() => act(ap.id, "reject")} className="h-7 px-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-[11px] rounded-sm">Reject</button>
                </div>
              </div>
            ))}
            {approvals.length === 0 && <p className="text-sm text-zinc-500 mt-2">Queue clear. No approvals pending.</p>}
          </div>
        </Panel>
      </div>

      {/* Priority + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-7 p-5">
          <SectionTitle>Priority Queue</SectionTitle>
          <div className="space-y-1">
            {priorityMissions.slice(0, 5).map((m, i) => {
              const owner = agents.find((a) => a.id === m.owner_agent);
              return (
                <motion.div key={m.id} variants={fadeUp} initial="hidden" animate="show" custom={i}
                  className="flex items-center gap-3 py-2.5 border-b border-zinc-800/70 last:border-0">
                  <span className={`w-1.5 h-8 rounded-full ${PRIORITY[m.priority]?.bg}`} style={{ background: statusOf(m.status).color }} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-zinc-200 truncate">{m.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="font-mono text-[10px] text-zinc-500">{owner?.name || "—"}</span>
                      <span className="text-zinc-700">·</span>
                      <span className="font-mono text-[10px] text-zinc-500">due {dueIn(m.due)}</span>
                    </div>
                  </div>
                  <div className="w-20 hidden sm:block"><ProgressBar value={m.progress} /></div>
                  <StateBadge status={m.status} />
                </motion.div>
              );
            })}
          </div>
        </Panel>

        <Panel className="lg:col-span-5 p-5">
          <SectionTitle>System Activity</SectionTitle>
          <div className="border-l border-zinc-800 ml-1 space-y-3">
            {activity.slice(0, 6).map((ev) => {
              const ag = agents.find((a) => a.id === ev.agent);
              return (
                <div key={ev.id} className="relative pl-4">
                  <span className="absolute -left-[5px] top-1.5 w-2 h-2 rounded-full" style={{ background: ag?.color || "#52525b" }} />
                  <p className="text-xs text-zinc-300 leading-snug">{ev.message}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[10px] text-amber-500/70 uppercase">{ag?.name || "system"}</span>
                    <span className="font-mono text-[10px] text-zinc-600">{timeAgo(ev.ts)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}
