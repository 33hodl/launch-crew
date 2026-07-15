# Architecture

## Components

| Component | Responsibility |
|---|---|
| `worker.js` | Cloudflare Worker API, role orchestration, evaluation metadata, optional integrations |
| `CrewState` Durable Object | SQLite-backed state for memory, runs, feedback, and review status |
| `public/index.html` | Guided reviewer dashboard and live evidence surface |
| `app.py` | Dependency-free local Python implementation and HTTP server |
| `telegram_bot.py` | Optional Telegram Bot API adapter for the local runtime |
| `evals.py` | Named black-box regression suite against the local HTTP API |
| `.github/workflows/evals.yml` | CI gate for syntax, regressions, and Worker deployment packaging |

## Request path

1. The browser or Telegram adapter supplies a product, audience, goal, and tone.
2. The Manager selects a specialist based on the commercial outcome.
3. Each role receives an explicit handoff contract and records its status.
4. Linkup research is attempted only when its secret is configured; otherwise the deterministic fallback is visible in the response.
5. The Critic records a before/after revision and applies named checks.
6. The system saves the run, updated memory, evaluation result, and artifact reference.
7. A human reviewer can inspect the trace and mark the packet approved.

## Why deterministic runtime generation?

The five-hour constraint favored reliability, inspectability, and a verifiable live demo over several opaque model calls. The role contracts are intentionally explicit. This makes routing, state, output, and evaluations easy to inspect and keeps a local run dependency-free.

A model-backed version can implement each role behind the same contract without changing the product surface:

```text
Role input -> provider/model call -> structured role output -> trace -> eval -> next role
```

## State model

The public Worker binds one named Durable Object instance. It stores:

- `memory`: latest product, audience, goal, and tone;
- `runs`: at most 50 recent campaign packets;
- `feedback`: at most 100 feedback records; and
- per-run human review status.

This global state is suitable for a transparent public demo, not multi-tenant production. A production design should use an authenticated tenant or user ID to derive the Durable Object name and should define explicit retention and deletion policies.

## External integrations

- **Linkup:** optional sourced buyer research using a Worker secret.
- **ElevenLabs:** optional streamed voice rendering using Worker secrets.
- **Telegram:** optional local adapter using an environment-only bot token.
- **Cloudflare:** Worker, static assets, and SQLite-backed Durable Object persistence.

## Evaluation contract

The named `launch-crew-v1` gate checks:

- a specific audience exists;
- a concrete outcome exists;
- three posts and two video scripts are usable;
- Critic review completed; and
- all six handoffs completed.

The local black-box suite additionally verifies dynamic routing and generated artifact creation.

## Production hardening backlog

- Authenticate users and reviewers.
- Partition state per tenant.
- Replace the public review action with an authenticated approval identity.
- Add rate limiting and abuse detection.
- Add request IDs, structured logs, and alerting.
- Add retention and deletion controls.
- Validate model-backed role outputs against versioned schemas.
- Add adversarial, safety, latency, and cost evaluations.
