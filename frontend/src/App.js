import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { UIProvider } from "@/context/UIContext";
import api from "@/lib/api";
import AppShell from "@/components/AppShell";

import Login from "@/pages/Login";
import CommandCenter from "@/pages/CommandCenter";
import Agents from "@/pages/Agents";
import Missions from "@/pages/Missions";
import Workflows from "@/pages/Workflows";
import Knowledge from "@/pages/Knowledge";
import Execution from "@/pages/Execution";
import Analytics from "@/pages/Analytics";
import SettingsPage from "@/pages/Settings";

function Boot() {
  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
      <div className="font-mono text-xs uppercase tracking-[0.3em] text-amber-500 animate-pulse">
        Initializing AgenticOS…
      </div>
    </div>
  );
}

function Shell() {
  const { data: summary } = useQuery({
    queryKey: ["summary"],
    queryFn: async () => (await api.get("/summary")).data,
    refetchInterval: 15000,
  });
  const location = useLocation();
  const routes = {
    "/": <CommandCenter />, "/agents": <Agents />, "/missions": <Missions />,
    "/workflows": <Workflows />, "/knowledge": <Knowledge />, "/execution": <Execution />,
    "/analytics": <Analytics />, "/settings": <SettingsPage />,
  };
  return <AppShell summary={summary}>{routes[location.pathname] || <CommandCenter />}</AppShell>;
}

function Protected() {
  const { user, loading } = useAuth();
  if (loading) return <Boot />;
  if (!user) return <Navigate to="/login" replace />;
  return <Shell />;
}

function LoginRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Boot />;
  if (user) return <Navigate to="/" replace />;
  return <Login />;
}

function App() {
  return (
    <AuthProvider>
      <UIProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginRoute />} />
            <Route path="/agents" element={<Protected />} />
            <Route path="/missions" element={<Protected />} />
            <Route path="/workflows" element={<Protected />} />
            <Route path="/knowledge" element={<Protected />} />
            <Route path="/execution" element={<Protected />} />
            <Route path="/analytics" element={<Protected />} />
            <Route path="/settings" element={<Protected />} />
            <Route path="/" element={<Protected />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </UIProvider>
    </AuthProvider>
  );
}

export default App;
