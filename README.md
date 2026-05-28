# LifePilot AI

Android-first React Native **production AI life operating system** — cloud sync, autonomous agents, marketplace workflows, and enterprise-grade execution.

## Step 10 — Production Platform

LifePilot is now a **scalable AI OS** with backend API, multi-device sync, marketplace, integrations, and reliable automation.

### Highlights

| Area | Capability |
|------|------------|
| **Backend API** | Node.js + TypeScript, PostgreSQL, Redis queues, WebSocket gateway, agent orchestration |
| **Cloud sync** | Account auth, encrypted sync payloads, cross-device memory & tasks |
| **Agent runtime** | Persistent agents, scheduled routines, event-driven pipelines |
| **Marketplace** | Workflow packs, community templates, premium agents |
| **Integrations** | Slack, Gmail, GitHub, Jira, Notion, Calendar, Chrome, Spotify, Trello |
| **Execution reliability** | Retries, UI verification, sandbox, rollback, audit logs |
| **Coding AI** | Architecture, PR review, debug, deployment assistance |
| **Relationship engine** | Founder / hacker / strict / calm interaction modes |
| **Goals & planning** | Milestones, adaptive roadmaps, long-term tracking |
| **Analytics** | Productivity intelligence, behavioral insights, optimizations |
| **Monetization** | Subscription tiers, API usage tracking, premium agents |
| **Security** | Encrypted memory, sandboxed execution, audit trail |
| **DevOps** | Docker Compose, CI workflow, feature flags, remote config |

### Architecture

```
server/                 Production API (Express, WS, jobs, sync)
src/cloud/              CloudApiClient, CloudSyncEngine
src/marketplace/        Workflow packs & install flow
src/integrations/       IntegrationHub (9 services)
src/runtime/            AgentRuntime (persistent + scheduled)
src/execution/reliability/  Retries, verify, rollback
src/coding/             AdvancedCodingAI
src/relationship/       Personalized interaction modes
src/goals/              GoalPlanningEngine
src/lifeos/             PlatformEngine (boot orchestration)
src/platform/           FeatureFlags, analytics
```

### Quick start (mobile)

```bash
cp .env.example .env
# Add GEMINI_API_KEY and optionally CLOUD_API_URL
npm install
npm run android
```

Enable **Accessibility** + **Overlay** in Privacy. Use **Store** tab for marketplace & integrations. **Privacy → Cloud account** for sync.

### Quick start (backend)

```bash
npm run docker:up          # Postgres + Redis + API
npm run server:install
npm run server:migrate
npm run server:dev         # http://localhost:8787
```

Set in `.env`:

```env
CLOUD_API_URL=http://10.0.2.2:8787   # Android emulator → host
CLOUD_SYNC_ENABLED=true
SUBSCRIPTION_TIER_DEV=pro
```

### CI

```bash
npm run typecheck
npm run lint
```

GitHub Actions runs mobile typecheck/lint and server build on push.

---

## Previous steps

- **Step 9** — Adaptive Life OS (learning, prediction, Mission Control)
- **Step 8** — Semi-autonomous execution (accessibility automation)
- **Step 7** — System-wide Android overlay
- **Steps 2–6** — Gemini AI, context, agents, workflows, monetization stubs

## Roadmap

1. ✅ Adaptive OS · Execution · Overlay · Production backend & sync  
2. Web dashboard & desktop companion  
3. Live MediaProjection vision  
4. Billing (RevenueCat) & team workspaces
