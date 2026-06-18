# AgenticOS — Product Requirements & Build Log

## Original Problem Statement
A production-grade, investor-ready web-based operating system for AI agents — a personal AI command center, workflow automation hub, and delegation layer for an AI engineer/operator. Mission-control aesthetic, premium dark-luxury UI, privacy-first (GDPR/TDDDG), visible delegation, contextual execution.

## User Choices (locked)
- Real LLM integration: Claude Sonnet 4.5 (`claude-sonnet-4-5-20250929`) for the Planner agent (goal → missions/subtasks).
- UI language: English.
- Defaults chosen: JWT email/password auth (Bearer token in localStorage), single-user with simulated roles, polished interactive workflow viewer.

## Architecture
- Frontend: React 19 + Tailwind + Framer Motion + Recharts. Custom design system (Cabinet Grotesk / Outfit / JetBrains Mono), 3-zone shell (left nav, top command strip, right contextual panel). Agent Core is an animated SVG/CSS orbital viz (R3F dropped due to React 19 incompatibility).
- Backend: FastAPI, all routes under `/api`. JWT (PyJWT) + bcrypt auth, `get_current_user` dependency. Emergent LLM key via `emergentintegrations` for the Planner.
- DB: MongoDB (motor). Collections: users, agents, missions, workflows, knowledge, approvals, activity, execution, analytics. Demo collections reseed on every boot; users persist.

## Core Requirements (static)
Command Center, Agents registry + detail, Missions board (decomposition tree/delegation), Workflows (node graph viewer), Knowledge hub, Execution timeline w/ human intervention, Analytics, Settings & Compliance.

## Implemented (2026-06-18)
- Auth: login/register/me, seeded admin `operator@agenticos.io / agentic2025`.
- 9 screens fully built with seeded realistic data and premium motion.
- Real Planner LLM endpoint `/api/planner/decompose` (Claude Sonnet 4.5) returning structured JSON — verified working (3 missions generated).
- Approvals approve/reject flow (live), context panel, charts, compliance controls (export/delete stubs, retention sliders, integration registry).
- Tested: backend 30/30 pytest pass; all frontend flows pass (testing agent iteration_1).

## Known Constraints
- Demo Emergent LLM key has a very small budget (~$0.001); roughly one Planner call per backend boot succeeds before returning a graceful 502. User should top up via Profile → Universal Key → Add Balance for reliable multi-call use.

## Backlog / Next Action Items
- P1: Persist Planner-generated missions to DB ("Accept & queue" currently toasts only).
- P1: Make approvals/missions writable (create/edit), wire optimistic updates.
- P2: Interactive workflow editing (drag nodes, add steps, versioning).
- P2: Light mode toggle; global ⌘K command palette wiring.
- P2: Real document upload to object storage in Knowledge hub.
- P3: Multi-workspace + true multi-user RBAC; agent marketplace/templates.
