import { motion } from "framer-motion";

// Premium animated orbital "Agent Core" — pure SVG/CSS, no WebGL dependency.
export default function AgentCore3D({ agents = [] }) {
  const list = agents.slice(0, 7);
  const rings = [
    { r: 64, dur: 60, dir: 1 },
    { r: 104, dur: 90, dir: -1 },
    { r: 150, dur: 120, dir: 1 },
  ];

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
      <div className="relative" style={{ width: 360, height: 360, perspective: 800 }}>
        {/* glow */}
        <div className="absolute inset-0 m-auto w-40 h-40 rounded-full bg-amber-600/20 blur-3xl" />

        {/* concentric rotating rings with orbiting nodes */}
        {rings.map((ring, ri) => (
          <motion.div
            key={ri}
            className="absolute inset-0 m-auto rounded-full border border-zinc-700/40"
            style={{ width: ring.r * 2, height: ring.r * 2, transformStyle: "preserve-3d" }}
            animate={{ rotate: ring.dir * 360 }}
            transition={{ duration: ring.dur, repeat: Infinity, ease: "linear" }}
          >
            {list
              .filter((_, i) => i % rings.length === ri)
              .map((a, idx, arr) => {
                const angle = (idx / Math.max(arr.length, 1)) * Math.PI * 2;
                const x = Math.cos(angle) * ring.r;
                const y = Math.sin(angle) * ring.r;
                return (
                  <div
                    key={a.id}
                    className="absolute top-1/2 left-1/2"
                    style={{ transform: `translate(${x}px, ${y}px) translate(-50%, -50%)` }}
                  >
                    <motion.div
                      className="rounded-full"
                      style={{ width: 12, height: 12, background: a.color, boxShadow: `0 0 14px ${a.color}` }}
                      animate={{ scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7] }}
                      transition={{ duration: 2 + idx * 0.3, repeat: Infinity, ease: "easeInOut" }}
                    />
                  </div>
                );
              })}
          </motion.div>
        ))}

        {/* radial connecting lines */}
        <svg className="absolute inset-0 m-auto" width={360} height={360} viewBox="0 0 360 360">
          {list.map((a, i) => {
            const angle = (i / list.length) * Math.PI * 2;
            const r = 60 + (i % 3) * 44;
            const x = 180 + Math.cos(angle) * r;
            const y = 180 + Math.sin(angle) * r;
            return <line key={i} x1="180" y1="180" x2={x} y2={y} stroke={a.color} strokeWidth="1" strokeOpacity="0.18" />;
          })}
        </svg>

        {/* core */}
        <div className="absolute inset-0 m-auto flex items-center justify-center">
          <motion.div
            className="relative rounded-full bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center"
            style={{ width: 56, height: 56, boxShadow: "0 0 40px rgba(217,119,6,0.6)" }}
            animate={{ scale: [1, 1.08, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          >
            <motion.div
              className="absolute inset-0 rounded-full border-2 border-amber-400/40"
              animate={{ scale: [1, 1.8], opacity: [0.6, 0] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
            />
            <div className="w-3 h-3 rounded-full bg-zinc-950" />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
