from dotenv import load_dotenv
from pathlib import Path
import os

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta
import logging
import uuid
import json
import bcrypt
import jwt

import seed_data

# ---------------------------------------------------------------- DB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGO = "HS256"
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI(title="AgenticOS API")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("agenticos")


# ---------------------------------------------------------------- Auth helpers
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    return bcrypt.checkpw(pw.encode(), hashed.encode())


def create_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_current_user(request: Request) -> dict:
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else request.cookies.get("access_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


# ---------------------------------------------------------------- Models
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class PlannerIn(BaseModel):
    goal: str = Field(min_length=3, max_length=600)
    constraints: Optional[str] = Field(default=None, max_length=400)


class ApprovalAction(BaseModel):
    decision: str  # approve | reject


# ---------------------------------------------------------------- Auth routes
@api.post("/auth/register")
async def register(body: RegisterIn):
    email = body.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Email already registered")
    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": body.name,
        "role": "operator",
        "password_hash": hash_password(body.password),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user)
    token = create_token(user["id"], email)
    return {"token": token, "user": {k: user[k] for k in ("id", "email", "name", "role")}}


@api.post("/auth/login")
async def login(body: LoginIn):
    email = body.email.lower()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"], email)
    return {"token": token, "user": {k: user[k] for k in ("id", "email", "name", "role")}}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


# ---------------------------------------------------------------- Data routes
@api.get("/agents")
async def list_agents(_: dict = Depends(get_current_user)):
    return await db.agents.find({}, {"_id": 0}).to_list(100)


@api.get("/agents/{agent_id}")
async def get_agent(agent_id: str, _: dict = Depends(get_current_user)):
    agent = await db.agents.find_one({"id": agent_id}, {"_id": 0})
    if not agent:
        raise HTTPException(status_code=404, detail="Agent not found")
    return agent


@api.get("/missions")
async def list_missions(_: dict = Depends(get_current_user)):
    return await db.missions.find({}, {"_id": 0}).to_list(100)


@api.get("/missions/{mission_id}")
async def get_mission(mission_id: str, _: dict = Depends(get_current_user)):
    m = await db.missions.find_one({"id": mission_id}, {"_id": 0})
    if not m:
        raise HTTPException(status_code=404, detail="Mission not found")
    return m


@api.get("/workflows")
async def list_workflows(_: dict = Depends(get_current_user)):
    return await db.workflows.find({}, {"_id": 0}).to_list(100)


@api.get("/workflows/{workflow_id}")
async def get_workflow(workflow_id: str, _: dict = Depends(get_current_user)):
    w = await db.workflows.find_one({"id": workflow_id}, {"_id": 0})
    if not w:
        raise HTTPException(status_code=404, detail="Workflow not found")
    return w


@api.get("/knowledge")
async def list_knowledge(_: dict = Depends(get_current_user)):
    return await db.knowledge.find({}, {"_id": 0}).to_list(100)


@api.get("/approvals")
async def list_approvals(_: dict = Depends(get_current_user)):
    return await db.approvals.find({"status": "pending"}, {"_id": 0}).to_list(100)


@api.post("/approvals/{approval_id}/action")
async def act_approval(approval_id: str, body: ApprovalAction, _: dict = Depends(get_current_user)):
    status = "approved" if body.decision == "approve" else "rejected"
    res = await db.approvals.update_one({"id": approval_id}, {"$set": {"status": status}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Approval not found")
    return {"id": approval_id, "status": status}


@api.get("/activity")
async def list_activity(_: dict = Depends(get_current_user)):
    return await db.activity.find({}, {"_id": 0}).sort("ts", -1).to_list(100)


@api.get("/execution")
async def get_execution(_: dict = Depends(get_current_user)):
    return await db.execution.find({}, {"_id": 0}).to_list(100)


@api.get("/analytics")
async def get_analytics(_: dict = Depends(get_current_user)):
    a = await db.analytics.find_one({}, {"_id": 0})
    return a or {}


@api.get("/summary")
async def get_summary(_: dict = Depends(get_current_user)):
    agents = await db.agents.find({}, {"_id": 0}).to_list(100)
    missions = await db.missions.find({}, {"_id": 0}).to_list(100)
    approvals = await db.approvals.count_documents({"status": "pending"})
    active_agents = len([a for a in agents if a["status"] in ("active", "running")])
    running_missions = len([m for m in missions if m["status"] == "running"])
    workflows = await db.workflows.find({}, {"_id": 0}).to_list(100)
    running_wf = len([w for w in workflows if w["status"] == "running"])
    avg_trust = round(sum(a["trust"] for a in agents) / max(len(agents), 1))
    avg_util = round(sum(a["utilization"] for a in agents) / max(len(agents), 1))
    return {
        "active_agents": active_agents,
        "total_agents": len(agents),
        "running_missions": running_missions,
        "total_missions": len(missions),
        "pending_approvals": approvals,
        "running_workflows": running_wf,
        "avg_trust": avg_trust,
        "avg_utilization": avg_util,
    }


# ---------------------------------------------------------------- Planner (LLM)
@api.post("/planner/decompose")
async def decompose(body: PlannerIn, _: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage

    agent_roles = ["Planner", "Research", "Builder", "Automation", "Knowledge", "Operator", "Critic / QA"]
    system = (
        "You are Atlas, the Planner agent of AgenticOS, an operating system for AI agents. "
        "Decompose the user's high-level goal into structured missions and subtasks for a team of specialized agents. "
        f"Available agent roles: {', '.join(agent_roles)}. "
        "Return ONLY valid minified JSON, no markdown, with this exact shape: "
        '{"missions":[{"title":string,"objective":string,"priority":"critical|high|medium|low",'
        '"risk":number(0-1),"tasks":[{"title":string,"agent_role":string,"priority":"high|medium|low"}]}]}. '
        "Produce 1-3 missions, each with 3-6 well-sequenced tasks. Be concrete and operational."
    )
    prompt = f"GOAL: {body.goal}"
    if body.constraints:
        prompt += f"\nCONSTRAINTS: {body.constraints}"

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"planner-{uuid.uuid4()}",
            system_message=system,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        resp = await chat.send_message(UserMessage(text=prompt))
    except Exception as e:
        logger.error(f"Planner LLM error: {e}")
        raise HTTPException(status_code=502, detail="Planner agent is temporarily unavailable")

    text = resp.strip()
    if text.startswith("```"):
        text = text.strip("`")
        if text.startswith("json"):
            text = text[4:]
    start, end = text.find("{"), text.rfind("}")
    if start != -1 and end != -1:
        text = text[start:end + 1]
    try:
        data = json.loads(text)
    except json.JSONDecodeError:
        logger.error(f"Planner JSON parse failed: {text[:300]}")
        raise HTTPException(status_code=502, detail="Planner returned an unreadable plan")
    return data


# ---------------------------------------------------------------- Seed
async def seed():
    admin_email = os.environ.get("ADMIN_EMAIL", "operator@agenticos.io").lower()
    admin_pw = os.environ.get("ADMIN_PASSWORD", "agentic2025")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": "Operator",
            "role": "admin",
            "password_hash": hash_password(admin_pw),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user")
    elif not verify_password(admin_pw, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_pw)}})

    try:
        await db.users.create_index("email", unique=True)
    except Exception:
        pass

    # Reseed demo collections every boot to keep timestamps fresh
    for name, items in (
        ("agents", seed_data.AGENTS),
        ("missions", seed_data.MISSIONS),
        ("workflows", seed_data.WORKFLOWS),
        ("knowledge", seed_data.KNOWLEDGE),
        ("approvals", seed_data.APPROVALS),
        ("activity", seed_data.ACTIVITY),
        ("execution", seed_data.EXECUTION_LOG),
    ):
        await db[name].delete_many({})
        if items:
            await db[name].insert_many([dict(i) for i in items])
    await db.analytics.delete_many({})
    await db.analytics.insert_one(dict(seed_data.ANALYTICS))
    logger.info("Seeded demo data")


@app.on_event("startup")
async def on_start():
    await seed()


@app.on_event("shutdown")
async def on_stop():
    client.close()


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
