"""AgenticOS backend API tests.

Covers:
- Auth: register, login, /auth/me, 401 enforcement
- Data: /agents, /missions, /workflows, /knowledge, /approvals, /activity,
        /execution, /analytics, /summary
- Approvals action: approve / reject, removal from pending list
- Planner: real Claude Sonnet 4.5 call via Emergent LLM key
"""

import os
import uuid
import time
import pytest
import requests

BASE_URL = os.environ['REACT_APP_BACKEND_URL'].rstrip('/') if os.environ.get('REACT_APP_BACKEND_URL') else None

# Fallback to reading from frontend/.env if env var not set in this process
if not BASE_URL:
    with open('/app/frontend/.env') as f:
        for line in f:
            if line.startswith('REACT_APP_BACKEND_URL='):
                BASE_URL = line.split('=', 1)[1].strip().rstrip('/')
                break

ADMIN_EMAIL = "operator@agenticos.io"
ADMIN_PASSWORD = "agentic2025"


# ---------------- Fixtures ----------------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(session):
    r = session.post(f"{BASE_URL}/api/auth/login",
                     json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "token" in data and isinstance(data["token"], str) and len(data["token"]) > 0
    assert data["user"]["email"] == ADMIN_EMAIL
    assert data["user"]["role"] == "admin"
    return data["token"]


@pytest.fixture(scope="session")
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ---------------- Auth tests ----------------
class TestAuth:
    def test_login_invalid(self, session):
        r = session.post(f"{BASE_URL}/api/auth/login",
                         json={"email": ADMIN_EMAIL, "password": "wrongpass"})
        assert r.status_code == 401

    def test_login_admin(self, admin_token):
        assert admin_token  # validated in fixture

    def test_me_with_token(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/auth/me", headers=auth_headers)
        assert r.status_code == 200
        u = r.json()
        assert u["email"] == ADMIN_EMAIL
        assert u["role"] == "admin"
        assert "password_hash" not in u

    def test_me_without_token(self, session):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_register_new_user(self, session):
        email = f"test_user_{uuid.uuid4().hex[:8]}@agenticos.io"
        r = session.post(f"{BASE_URL}/api/auth/register",
                         json={"email": email, "password": "secret123", "name": "Test User"})
        assert r.status_code == 200, r.text
        data = r.json()
        assert "token" in data and len(data["token"]) > 0
        assert data["user"]["email"] == email
        assert data["user"]["role"] == "operator"

        # token actually works
        r2 = requests.get(f"{BASE_URL}/api/auth/me",
                          headers={"Authorization": f"Bearer {data['token']}"})
        assert r2.status_code == 200
        assert r2.json()["email"] == email

    def test_register_duplicate(self, session):
        r = session.post(f"{BASE_URL}/api/auth/register",
                         json={"email": ADMIN_EMAIL, "password": "anything", "name": "x"})
        assert r.status_code == 400


# ---------------- 401 enforcement ----------------
PROTECTED_GETS = [
    "/api/agents", "/api/missions", "/api/workflows", "/api/knowledge",
    "/api/approvals", "/api/activity", "/api/execution", "/api/analytics",
    "/api/summary",
]


@pytest.mark.parametrize("path", PROTECTED_GETS)
def test_protected_requires_auth(path):
    r = requests.get(f"{BASE_URL}{path}")
    assert r.status_code == 401, f"{path} should require auth, got {r.status_code}"


# ---------------- Data endpoints ----------------
class TestData:
    def test_agents_seeded(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/agents", headers=auth_headers)
        assert r.status_code == 200
        agents = r.json()
        assert isinstance(agents, list)
        assert len(agents) == 7, f"Expected 7 agents, got {len(agents)}"
        for a in agents:
            assert "id" in a and "status" in a and "trust" in a and "utilization" in a

    def test_agent_detail(self, session, auth_headers):
        agents = session.get(f"{BASE_URL}/api/agents", headers=auth_headers).json()
        aid = agents[0]["id"]
        r = session.get(f"{BASE_URL}/api/agents/{aid}", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["id"] == aid

    def test_agent_detail_404(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/agents/does-not-exist", headers=auth_headers)
        assert r.status_code == 404

    def test_missions_seeded(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/missions", headers=auth_headers)
        assert r.status_code == 200
        missions = r.json()
        assert len(missions) == 5, f"Expected 5 missions, got {len(missions)}"

    def test_workflows_seeded(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/workflows", headers=auth_headers)
        assert r.status_code == 200
        wfs = r.json()
        assert len(wfs) == 4, f"Expected 4 workflows, got {len(wfs)}"

    def test_knowledge_seeded(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/knowledge", headers=auth_headers)
        assert r.status_code == 200
        ks = r.json()
        assert len(ks) == 8, f"Expected 8 knowledge items, got {len(ks)}"

    def test_activity(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/activity", headers=auth_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)
        assert len(r.json()) > 0

    def test_execution(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/execution", headers=auth_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_analytics(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/analytics", headers=auth_headers)
        assert r.status_code == 200
        a = r.json()
        assert isinstance(a, dict)
        assert len(a.keys()) > 0

    def test_summary(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/summary", headers=auth_headers)
        assert r.status_code == 200
        s = r.json()
        for k in ("active_agents", "total_agents", "running_missions",
                  "pending_approvals", "running_workflows", "avg_trust",
                  "avg_utilization"):
            assert k in s, f"summary missing {k}"
        assert s["total_agents"] == 7


# ---------------- Approvals workflow ----------------
class TestApprovals:
    def test_pending_approvals_seeded(self, session, auth_headers):
        r = session.get(f"{BASE_URL}/api/approvals", headers=auth_headers)
        assert r.status_code == 200
        appr = r.json()
        # Seed has 4 pending; but earlier tests may have acted on some. Just ensure list endpoint works.
        assert isinstance(appr, list)

    def test_approve_and_reject_flow(self, session, auth_headers):
        pending = session.get(f"{BASE_URL}/api/approvals", headers=auth_headers).json()
        if len(pending) < 2:
            pytest.skip("Not enough pending approvals to test approve+reject")

        approve_id = pending[0]["id"]
        reject_id = pending[1]["id"]

        r1 = session.post(f"{BASE_URL}/api/approvals/{approve_id}/action",
                          headers=auth_headers, json={"decision": "approve"})
        assert r1.status_code == 200
        assert r1.json()["status"] == "approved"

        r2 = session.post(f"{BASE_URL}/api/approvals/{reject_id}/action",
                          headers=auth_headers, json={"decision": "reject"})
        assert r2.status_code == 200
        assert r2.json()["status"] == "rejected"

        # Verify removed from pending list
        after = session.get(f"{BASE_URL}/api/approvals", headers=auth_headers).json()
        ids_after = {a["id"] for a in after}
        assert approve_id not in ids_after
        assert reject_id not in ids_after

    def test_approval_not_found(self, session, auth_headers):
        r = session.post(f"{BASE_URL}/api/approvals/no-such-id/action",
                         headers=auth_headers, json={"decision": "approve"})
        assert r.status_code == 404


# ---------------- Planner LLM (real Claude Sonnet 4.5) ----------------
class TestPlanner:
    def test_decompose_returns_valid_plan(self, session, auth_headers):
        payload = {
            "goal": "Build a customer feedback analysis pipeline",
            "constraints": "GDPR-compliant, 5 days",
        }
        t0 = time.time()
        r = session.post(f"{BASE_URL}/api/planner/decompose",
                         headers=auth_headers, json=payload, timeout=120)
        elapsed = time.time() - t0
        print(f"\nPlanner LLM took {elapsed:.1f}s")
        assert r.status_code == 200, f"planner failed: {r.status_code} {r.text[:500]}"
        data = r.json()
        assert "missions" in data
        missions = data["missions"]
        assert isinstance(missions, list) and 1 <= len(missions) <= 5
        for m in missions:
            assert "title" in m and isinstance(m["title"], str) and m["title"]
            assert "objective" in m and m["objective"]
            assert "priority" in m
            assert "tasks" in m and isinstance(m["tasks"], list) and len(m["tasks"]) >= 1
            for t in m["tasks"]:
                assert "title" in t and t["title"]
                assert "agent_role" in t and t["agent_role"]

    def test_decompose_requires_auth(self):
        r = requests.post(f"{BASE_URL}/api/planner/decompose",
                          json={"goal": "anything"})
        assert r.status_code == 401
