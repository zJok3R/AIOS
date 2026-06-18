import { useState, useEffect } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutGrid, Bot, Target, Workflow, BookOpen, Activity,
  BarChart3, Settings, Search, Bell, LogOut, X, Command, ShieldCheck, Circle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useUI } from "@/context/UIContext";
import { Overline } from "@/components/primitives";

const NAV = [
  { to: "/", icon: LayoutGrid, label: "Command", testid: "nav-command" },
  { to: "/agents", icon: Bot, label: "Agents", testid: "nav-agents" },
  { to: "/missions", icon: Target, label: "Missions", testid: "nav-missions" },
  { to: "/workflows", icon: Workflow, label: "Workflows", testid: "nav-workflows" },
  { to: "/knowledge", icon: BookOpen, label: "Knowledge", testid: "nav-knowledge" },
  { to: "/execution", icon: Activity, label: "Execution", testid: "nav-execution" },
  { to: "/analytics", icon: BarChart3, label: "Analytics", testid: "nav-analytics" },
  { to: "/settings", icon: Settings, label: "Settings", testid: "nav-settings" },
];

const PAGE_TITLES = {
  "/": "Command Center", "/agents": "Agent Registry", "/missions": "Missions Board",
  "/workflows": "Workflow Automation", "/knowledge": "Knowledge & Context",
  "/execution": "Execution View", "/analytics": "Operational Analytics", "/settings": "Settings & Compliance",
};

function LeftNav() {
  return (
    <nav className="w-16 md:w-20 border-r border-zinc-800 bg-zinc-950 flex flex-col items-center py-5 fixed h-screen z-40">
      <div className="mb-8 w-10 h-10 rounded-sm bg-amber-600 flex items-center justify-center" data-testid="brand-mark">
        <Command className="w-5 h-5 text-black" />
      </div>
      <div className="flex flex-col gap-1.5 flex-1">
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              data-testid={item.testid}
              className={({ isActive }) =>
                `group relative flex flex-col items-center justify-center w-12 h-12 rounded-sm transition-colors ${
                  isActive ? "bg-zinc-800 text-amber-500" : "text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute left-0 top-2 bottom-2 w-0.5 bg-amber-500 rounded-full" />}
                  <Icon className="w-5 h-5" />
                  <span className="text-[8px] font-mono uppercase tracking-wider mt-0.5">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

function CommandStrip({ summary }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const title = PAGE_TITLES[location.pathname] || "AgenticOS";

  return (
    <header className="h-14 border-b border-zinc-800 glass flex items-center px-5 sticky top-0 z-30 gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-sm font-bold tracking-tight text-zinc-100 truncate">{title}</h1>
      </div>

      <div className="hidden md:flex items-center gap-2 ml-4 flex-1 max-w-md">
        <div className="flex items-center gap-2 w-full h-9 px-3 bg-zinc-900 border border-zinc-800 rounded-sm text-zinc-500">
          <Search className="w-3.5 h-3.5" />
          <input
            data-testid="global-search"
            placeholder="Search missions, agents, context…"
            className="bg-transparent text-xs outline-none flex-1 text-zinc-300 placeholder:text-zinc-600"
          />
          <kbd className="font-mono text-[10px] text-zinc-600 border border-zinc-700 rounded px-1">⌘K</kbd>
        </div>
      </div>

      <div className="flex items-center gap-3 ml-auto">
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 h-7 rounded-sm bg-zinc-900 border border-zinc-800" data-testid="live-status-pill">
          <Circle className="w-2 h-2 fill-emerald-500 text-emerald-500 pulse-dot" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
            {summary ? `${summary.active_agents} agents live` : "live"}
          </span>
        </div>

        <button className="relative w-9 h-9 flex items-center justify-center rounded-sm hover:bg-zinc-900 text-zinc-400" data-testid="approvals-bell">
          <Bell className="w-4 h-4" />
          {summary?.pending_approvals > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-amber-600 rounded-full text-[9px] font-mono flex items-center justify-center text-black">
              {summary.pending_approvals}
            </span>
          )}
        </button>

        <div className="hidden md:flex items-center gap-1.5 text-zinc-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span className="font-mono text-[10px] uppercase tracking-wider">GDPR Ready</span>
        </div>

        <div className="flex items-center gap-2 pl-2 border-l border-zinc-800">
          <div className="w-7 h-7 rounded-sm bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-black text-xs font-bold font-display">
            {(user?.name || "O")[0].toUpperCase()}
          </div>
          <button
            data-testid="logout-button"
            onClick={() => { logout(); navigate("/login"); }}
            className="w-8 h-8 flex items-center justify-center rounded-sm hover:bg-zinc-900 text-zinc-500 hover:text-red-400"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}

function RightPanel() {
  const { panel, closePanel } = useUI();
  return (
    <AnimatePresence>
      {panel && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={closePanel}
          />
          <motion.aside
            data-testid="context-panel"
            className="fixed right-0 top-0 h-screen w-80 md:w-96 border-l border-zinc-800 bg-zinc-950 z-50 overflow-y-auto"
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
          >
            <div className="sticky top-0 glass border-b border-zinc-800 px-5 py-4 flex items-start justify-between z-10">
              <div>
                {panel.subtitle && <Overline>{panel.subtitle}</Overline>}
                <h3 className="font-display text-base font-bold text-zinc-100 mt-0.5">{panel.title}</h3>
              </div>
              <button onClick={closePanel} data-testid="close-panel" className="text-zinc-500 hover:text-zinc-200">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">{panel.content}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export default function AppShell({ children, summary }) {
  return (
    <div className="grain min-h-screen bg-zinc-950">
      <LeftNav />
      <div className="ml-16 md:ml-20">
        <CommandStrip summary={summary} />
        <main className="relative z-10 p-5 md:p-8 min-h-[calc(100vh-3.5rem)]">{children}</main>
      </div>
      <RightPanel />
    </div>
  );
}
