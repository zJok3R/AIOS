import { useState } from "react";
import { motion } from "framer-motion";
import { Command, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { formatApiError } from "@/lib/api";
import { Overline } from "@/components/primitives";

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("operator@agenticos.io");
  const [password, setPassword] = useState("agentic2025");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(email, password);
      else await register(name, email, password);
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grain min-h-screen bg-zinc-950 flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-between w-[46%] border-r border-zinc-800 bg-zinc-950 relative overflow-hidden p-12">
        <div className="absolute inset-0 bg-grid opacity-60" />
        <div className="absolute -bottom-20 -left-20 w-96 h-96 rounded-full bg-amber-600/10 blur-3xl" />
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-sm bg-amber-600 flex items-center justify-center">
            <Command className="w-6 h-6 text-black" />
          </div>
          <span className="font-display text-xl font-extrabold tracking-tight">AgenticOS</span>
        </div>

        <div className="relative z-10">
          <Overline>Operating system for AI agents</Overline>
          <h1 className="font-display text-5xl font-extrabold tracking-tighter mt-4 leading-[1.05]">
            Delegate work.<br />
            <span className="text-amber-500">Orchestrate agents.</span><br />
            Stay in control.
          </h1>
          <p className="text-zinc-400 text-sm mt-5 max-w-md leading-relaxed">
            A mission-control command center for AI engineering and automation —
            visible delegation, contextual execution, and privacy-first by default.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-zinc-500">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          <span className="font-mono text-[11px] uppercase tracking-wider">GDPR / TDDDG aligned · Privacy by design</span>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-sm bg-amber-600 flex items-center justify-center">
              <Command className="w-5 h-5 text-black" />
            </div>
            <span className="font-display text-lg font-extrabold tracking-tight">AgenticOS</span>
          </div>

          <Overline>{mode === "login" ? "Access workspace" : "Create operator"}</Overline>
          <h2 className="font-display text-2xl font-bold tracking-tight mt-1 mb-6">
            {mode === "login" ? "Sign in to command center" : "Provision your account"}
          </h2>

          <form onSubmit={submit} className="space-y-3">
            {mode === "register" && (
              <Field label="Name" value={name} onChange={setName} placeholder="Operator name" testid="name-input" required />
            )}
            <Field label="Email" type="email" value={email} onChange={setEmail} placeholder="you@workspace.io" testid="email-input" required />
            <Field label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" testid="password-input" required />

            {error && (
              <div className="text-xs text-red-400 font-mono bg-red-500/10 border border-red-500/30 rounded-sm px-3 py-2" data-testid="auth-error">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              data-testid="auth-submit"
              className="group w-full h-11 bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-black font-medium rounded-sm flex items-center justify-center gap-2 transition-colors"
            >
              {busy ? "Authenticating…" : mode === "login" ? "Enter workspace" : "Create account"}
              {!busy && <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />}
            </button>
          </form>

          <div className="mt-5 text-xs text-zinc-500">
            {mode === "login" ? "Need an account? " : "Already provisioned? "}
            <button
              onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
              className="text-amber-500 hover:text-amber-400 font-medium"
              data-testid="toggle-mode"
            >
              {mode === "login" ? "Create operator" : "Sign in"}
            </button>
          </div>

          <div className="mt-6 p-3 rounded-sm border border-zinc-800 bg-zinc-900/50">
            <Overline>Demo credentials</Overline>
            <p className="font-mono text-[11px] text-zinc-400 mt-1.5">operator@agenticos.io · agentic2025</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, type = "text", placeholder, testid, required }) {
  return (
    <div>
      <label className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        data-testid={testid}
        className="mt-1 w-full h-11 px-3 bg-zinc-900 border border-zinc-800 focus:border-amber-600 rounded-sm text-sm text-zinc-100 outline-none transition-colors placeholder:text-zinc-600"
      />
    </div>
  );
}
