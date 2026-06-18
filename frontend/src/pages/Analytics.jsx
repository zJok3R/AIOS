import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
} from "recharts";
import api from "@/lib/api";
import { Panel, Overline, MetricTile, SectionTitle } from "@/components/primitives";

const tooltipStyle = {
  background: "#18181b", border: "1px solid #27272a", borderRadius: 2,
  fontSize: 11, fontFamily: "JetBrains Mono", color: "#fafafa",
};

export default function Analytics() {
  const { data: a } = useQuery({ queryKey: ["analytics"], queryFn: async () => (await api.get("/analytics")).data });
  if (!a?.kpis) return null;
  const k = a.kpis;

  return (
    <div className="space-y-6">
      <div>
        <Overline>Operational leverage</Overline>
        <h1 className="font-display text-3xl md:text-4xl font-extrabold tracking-tighter mt-1">Analytics</h1>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Delegated Work" value={k.delegated_ratio} suffix="%" accent sub="Ratio of delegated vs manual" />
        <MetricTile label="Automation Rate" value={k.automation_completion} suffix="%" sub="Workflow completion" />
        <MetricTile label="Mission Success" value={k.mission_success} suffix="%" sub="Completed successfully" />
        <MetricTile label="Avg Turnaround" value={k.avg_turnaround_h} suffix="h" sub="Task lifecycle time" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-8 p-5">
          <SectionTitle>Throughput · Delegated vs Completed</SectionTitle>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={a.throughput} margin={{ left: -20, right: 8, top: 8 }}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d97706" stopOpacity={0.35} /><stop offset="100%" stopColor="#d97706" stopOpacity={0} /></linearGradient>
                <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} /><stop offset="100%" stopColor="#3b82f6" stopOpacity={0} /></linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="day" stroke="#52525b" fontSize={11} fontFamily="JetBrains Mono" />
              <YAxis stroke="#52525b" fontSize={11} fontFamily="JetBrains Mono" />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="delegated" stroke="#d97706" strokeWidth={2} fill="url(#g1)" />
              <Area type="monotone" dataKey="completed" stroke="#3b82f6" strokeWidth={2} fill="url(#g2)" />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>

        <Panel className="lg:col-span-4 p-5">
          <SectionTitle>Work Split</SectionTitle>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={a.work_split} dataKey="value" innerRadius={56} outerRadius={84} paddingAngle={3} stroke="none">
                <Cell fill="#d97706" /><Cell fill="#3f3f46" />
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-zinc-400"><span className="w-2 h-2 rounded-full bg-amber-600" /> Delegated {k.delegated_ratio}%</span>
            <span className="flex items-center gap-1.5 text-xs text-zinc-400"><span className="w-2 h-2 rounded-full bg-zinc-600" /> Manual {100 - k.delegated_ratio}%</span>
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Panel className="lg:col-span-7 p-5">
          <SectionTitle>Agent Utilization</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={a.utilization} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="agent" stroke="#52525b" fontSize={11} fontFamily="JetBrains Mono" />
              <YAxis stroke="#52525b" fontSize={11} fontFamily="JetBrains Mono" />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "#27272a55" }} />
              <Bar dataKey="value" fill="#d97706" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>

        <Panel className="lg:col-span-5 p-5">
          <SectionTitle>Trust Trend</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={a.trust_trend} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="week" stroke="#52525b" fontSize={11} fontFamily="JetBrains Mono" />
              <YAxis domain={[80, 100]} stroke="#52525b" fontSize={11} fontFamily="JetBrains Mono" />
              <Tooltip contentStyle={tooltipStyle} />
              <Line type="monotone" dataKey="trust" stroke="#10b981" strokeWidth={2} dot={{ fill: "#10b981", r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </Panel>
      </div>
    </div>
  );
}
