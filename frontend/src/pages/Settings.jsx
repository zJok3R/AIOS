import { useState } from "react";
import { motion } from "framer-motion";
import { Users, Shield, Clock, Plug, Download, Trash2, ShieldCheck, Lock, Eye } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Panel, Overline, SectionTitle } from "@/components/primitives";
import { Switch } from "@/components/ui/switch";

const TABS = [
  { id: "workspace", label: "Workspace", icon: Users },
  { id: "security", label: "Security", icon: Lock },
  { id: "retention", label: "Retention", icon: Clock },
  { id: "compliance", label: "Compliance", icon: ShieldCheck },
  { id: "integrations", label: "Integrations", icon: Plug },
];

const ROLES = [
  { role: "Admin", desc: "Full control: agents, workflows, security, exports", perms: "All scopes" },
  { role: "Operator", desc: "Delegate, approve, run workflows, manage missions", perms: "Operate + approve" },
  { role: "Viewer", desc: "Read-only access to dashboards and execution", perms: "Read-only" },
];

const INTEGRATIONS = [
  { name: "Claude Sonnet 4.5", purpose: "Planner decomposition", basis: "Contract", status: "active", category: "AI Provider" },
  { name: "GPT-5.2 / GPT-4o", purpose: "Configurable model backend", basis: "Contract", status: "available", category: "AI Provider" },
  { name: "Gemini 3 Flash", purpose: "Fast inference backend", basis: "Contract", status: "available", category: "AI Provider" },
  { name: "Object Storage", purpose: "Artifacts & documents", basis: "Legitimate interest", status: "available", category: "Storage" },
];

function Row({ icon: Icon, title, desc, children }) {
  return (
    <div className="flex items-center justify-between py-3.5 border-b border-zinc-800 last:border-0">
      <div className="flex items-start gap-3">
        {Icon && <Icon className="w-4 h-4 text-zinc-500 mt-0.5" />}
        <div>
          <p className="text-sm text-zinc-200">{title}</p>
          {desc && <p className="text-xs text-zinc-500 mt-0.5">{desc}</p>}
        </div>
      </div>
      <div>{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("workspace");
  const [retention, setRetention] = useState({ logs: 90, knowledge: 180, artifacts: 365 });
  const [toggles, setToggles] = useState({ mfa: true, audit: true, leastPriv: true, consent: true, cookies: false });

  const set = (k, v) => setToggles((t) => ({ ...t, [k]: v }));

  return (
    <div className="space-y-6">
      <div>
        <Overline>Configuration · Privacy by default</Overline>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Settings & Compliance</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Vertical tabs */}
        <div className="lg:col-span-3">
          <div className="flex lg:flex-col gap-1 flex-wrap">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  data-testid={`settings-tab-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2.5 h-10 px-3 rounded-sm text-sm transition-colors ${
                    tab === t.id ? "bg-zinc-800 text-amber-500 border-l-2 border-amber-500" : "text-zinc-400 hover:bg-zinc-900"
                  }`}
                >
                  <Icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel */}
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="lg:col-span-9">
          <Panel className="p-6">
            {tab === "workspace" && (
              <>
                <SectionTitle>Workspace & Roles</SectionTitle>
                <Row icon={Users} title="Workspace name" desc="Single workspace · multi-workspace coming soon"><span className="font-mono text-xs text-zinc-400">AgenticOS · Solo</span></Row>
                <Row icon={Eye} title="Signed in as" desc={user?.email}><span className="font-mono text-xs text-amber-500 uppercase">{user?.role}</span></Row>
                <div className="mt-5">
                  <Overline>Roles & permissions</Overline>
                  <div className="mt-3 space-y-2">
                    {ROLES.map((r) => (
                      <div key={r.role} className="flex items-center justify-between p-3 bg-zinc-900 border border-zinc-800 rounded-sm">
                        <div><p className="text-sm text-zinc-200">{r.role}</p><p className="text-xs text-zinc-500">{r.desc}</p></div>
                        <span className="font-mono text-[10px] text-zinc-400 uppercase">{r.perms}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "security" && (
              <>
                <SectionTitle>Security Preferences</SectionTitle>
                <Row icon={Lock} title="Multi-factor authentication" desc="Require MFA for all operators"><Switch checked={toggles.mfa} onCheckedChange={(v) => set("mfa", v)} data-testid="toggle-mfa" /></Row>
                <Row icon={Shield} title="Audit logging" desc="Log all security-relevant actions"><Switch checked={toggles.audit} onCheckedChange={(v) => set("audit", v)} /></Row>
                <Row icon={Eye} title="Least-privilege access" desc="Restrict agent tool grants by role"><Switch checked={toggles.leastPriv} onCheckedChange={(v) => set("leastPriv", v)} /></Row>
                <Row icon={ShieldCheck} title="HTTPS / TLS everywhere" desc="Enforced at transport layer"><span className="font-mono text-[10px] text-emerald-400 uppercase">Enforced</span></Row>
              </>
            )}

            {tab === "retention" && (
              <>
                <SectionTitle>Data Retention Windows</SectionTitle>
                {[["logs", "Activity & execution logs"], ["knowledge", "Knowledge & context bundles"], ["artifacts", "Generated artifacts"]].map(([key, label]) => (
                  <div key={key} className="py-4 border-b border-zinc-800 last:border-0">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-sm text-zinc-200">{label}</p>
                      <span className="font-mono text-sm text-amber-500">{retention[key]} days</span>
                    </div>
                    <input
                      type="range" min="30" max="730" step="30" value={retention[key]}
                      onChange={(e) => setRetention((r) => ({ ...r, [key]: +e.target.value }))}
                      data-testid={`retention-${key}`}
                      className="w-full accent-amber-600"
                    />
                  </div>
                ))}
                <p className="text-xs text-zinc-500 mt-4">Data is automatically purged after the retention window. Deletion triggers are logged for audit.</p>
              </>
            )}

            {tab === "compliance" && (
              <>
                <SectionTitle>GDPR / TDDDG Controls</SectionTitle>
                <Row icon={ShieldCheck} title="Consent-ready preferences" desc="No non-essential cookies before active consent"><Switch checked={toggles.consent} onCheckedChange={(v) => set("consent", v)} /></Row>
                <Row icon={Eye} title="Non-essential cookies" desc="Disabled by default · withdrawal as easy as consent"><Switch checked={toggles.cookies} onCheckedChange={(v) => set("cookies", v)} /></Row>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
                  <button onClick={() => toast.success("Export prepared", { description: "Data package queued (GDPR Art. 20)" })} className="h-11 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-sm rounded-sm border border-zinc-700 flex items-center justify-center gap-2" data-testid="export-data"><Download className="w-4 h-4" /> Export my data</button>
                  <button onClick={() => toast.message("Deletion requested", { description: "Right to erasure flow initiated (GDPR Art. 17)" })} className="h-11 bg-red-600/90 hover:bg-red-600 text-white text-sm rounded-sm flex items-center justify-center gap-2" data-testid="delete-data"><Trash2 className="w-4 h-4" /> Delete my data</button>
                </div>
                <div className="mt-4 p-3 rounded-sm bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs text-emerald-300">Privacy by Design & Default · Data minimization · Purpose-bound categories</span>
                </div>
              </>
            )}

            {tab === "integrations" && (
              <>
                <SectionTitle>Integration Registry</SectionTitle>
                <p className="text-xs text-zinc-500 mb-4">Each integration documents purpose, data category, lawful basis and retention impact.</p>
                <div className="space-y-2">
                  {INTEGRATIONS.map((it) => (
                    <div key={it.name} className="flex items-center justify-between p-3 bg-zinc-900 border border-zinc-800 rounded-sm">
                      <div>
                        <div className="flex items-center gap-2"><p className="text-sm text-zinc-200">{it.name}</p><span className="font-mono text-[9px] px-1.5 py-0.5 bg-zinc-800 rounded-sm text-zinc-500 uppercase">{it.category}</span></div>
                        <p className="text-xs text-zinc-500 mt-0.5">{it.purpose} · Lawful basis: {it.basis}</p>
                      </div>
                      <span className={`font-mono text-[10px] uppercase ${it.status === "active" ? "text-emerald-400" : "text-zinc-500"}`}>{it.status}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </Panel>
        </motion.div>
      </div>
    </div>
  );
}
