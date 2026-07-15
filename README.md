# Launch Crew

**A distribution department for founders, built in one five-hour AI buildathon sprint.**

Give Launch Crew one offer, one audience, and one outcome. A Manager routes work through Researcher, Strategist, Copywriter, and Critic roles, preserves the run, evaluates the output, and returns a week-long campaign packet for human review.

[Try the live demo](https://launch-crew-buildathon.mustafakhalifa.workers.dev) · [Inspect live evidence](https://launch-crew-buildathon.mustafakhalifa.workers.dev/api/evidence) · [Read the architecture](ARCHITECTURE.md)

![Launch Crew agent trace](docs/evidence/02-live-agent-trace.png)

## Why I built it

Solo founders rarely need another blank AI chat. They need a repeatable operating loop that turns a commercial brief into work they can inspect, critique, approve, and improve.

Launch Crew tests that idea with a deliberately narrow workflow:

1. Accept one founder brief.
2. Route it through six visible role handoffs.
3. Add optional live buyer research.
4. Generate social and short-video assets.
5. Apply a named quality gate.
6. Save the run and campaign artifact.
7. Require a human action before delivery.

## Buildathon story

I built the original product during the **GrowthX Hermes Buildathon** on 12 July 2026. The private sprint history records 19 commits, with the product, regression suite, evidence endpoints, and Cloudflare deployment completed within the five-hour session.

I acted as product owner and operator: I chose the problem and scope, directed Hermes Agent as the coding partner, made the architecture and safety trade-offs, reviewed the generated code, ran the evaluations, deployed the Worker, and assembled the live evidence.

This public repository is a clean release of the product source. Private Hermes session transcripts, local runtime data, credentials, and account-specific configuration are intentionally excluded.

## What is real

- A live Cloudflare Worker and static dashboard.
- SQLite-backed Durable Object state for runs, memory, feedback, and approvals.
- Dynamic specialist routing based on the requested outcome.
- Six inspectable handoffs with parent, input summary, output, status, latency, and cost fields.
- Three X drafts and two timed short-video scripts per run.
- A named evaluation suite and downloadable Markdown artifact.
- Optional Linkup research and ElevenLabs voice generation when secrets are configured.
- A Telegram Bot API adapter for the local Python runtime.
- CI checks for Python syntax, JavaScript syntax, named evaluations, and a Wrangler deployment dry-run.

## Honest implementation boundary

The campaign generator is **deterministic and inspectable**. It does not pretend that six independent LLM calls happen at runtime. Hermes Agent was the coding and orchestration partner used to build the product; the deployed Worker uses explicit role routing and templates so the buildathon judges could verify every handoff without hidden model behavior or unpredictable cost.

Linkup and ElevenLabs are genuine optional external integrations. A production version could replace individual role implementations with model calls while retaining the same trace, evaluation, approval, and persistence contracts.

## Architecture

```text
Browser / Telegram
        |
        v
Cloudflare Worker or local Python service
        |
        +--> Manager -> Researcher -> Specialist -> Copywriter -> Critic -> Manager
        |                    |                                  |
        |                    +--> Linkup (optional)             +--> named eval gate
        |
        +--> Durable Object / local JSONL
        |      runs, memory, feedback, approval state
        |
        +--> Markdown campaign artifact
        +--> ElevenLabs voice (optional)
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for component and trade-off details.

## Run locally

Requires Python 3.11+ and has no Python package dependencies.

```bash
python3 app.py
```

Open <http://127.0.0.1:8787>, then run the evaluation suite in another shell:

```bash
python3 evals.py
```

The suite covers:

- lead-generation routing;
- video-specialist routing;
- follow-up memory reuse;
- complete six-step handoffs;
- artifact creation; and
- the named quality gate.

## Deploy to Cloudflare

Requires Node.js 22+ and a Cloudflare account with Workers and Durable Objects enabled.

```bash
npm ci
npx wrangler deploy --dry-run
npx wrangler deploy
```

Optional integrations:

```bash
npx wrangler secret put LINKUP_API_KEY
npx wrangler secret put ELEVENLABS_API_KEY
npx wrangler secret put ELEVENLABS_VOICE_ID
```

No secret or Cloudflare account ID is committed. Wrangler resolves the authenticated account at deployment time.

## Optional Telegram adapter

```bash
export LAUNCH_CREW_BOT_TOKEN='your-separate-bot-token'
python3 telegram_bot.py
```

Send messages in this format:

```text
What you sell | who it is for | outcome you want
```

Never commit the bot token.

## Live proof

The public evidence endpoint reports persisted operational counters directly from the Durable Object:

```bash
curl -fsS https://launch-crew-buildathon.mustafakhalifa.workers.dev/api/evidence
```

The screenshots under [`docs/evidence`](docs/evidence) capture the agent trace, Cloudflare runtime evidence, campaign output, and memory-based follow-up routing from the buildathon submission.

## Security and privacy

The hosted instance is a public demonstration. Recent campaign submissions are deliberately visible so reviewers can inspect persistence. **Do not enter confidential, personal, or customer information.**

Read [SECURITY.md](SECURITY.md) before adapting this for production. Production use requires authentication, tenant isolation, rate limiting, abuse controls, retention rules, and authenticated approval—not just the demo boundary shown here.

## License

[MIT](LICENSE)
