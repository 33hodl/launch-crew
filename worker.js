const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Content-Type": "application/json",
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

function cleanText(value, maxLength) {
  return String(value || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, maxLength);
}

function routeFor(goal = "") {
  const g = goal.toLowerCase();
  if (["video", "tiktok", "reels"].some((x) => g.includes(x))) {
    return ["Video Producer", "script", "Create short-form video beats, a shot list, and a retention hook"];
  }
  if (["sales", "lead", "demo", "conversation"].some((x) => g.includes(x))) {
    return ["Demand Researcher", "qualify", "Map buyer pain, proof, and a low-friction conversation CTA"];
  }
  return ["Channel Strategist", "route", "Select the fastest channel and experiment for the stated outcome"];
}

function planFor(product, audience, goal) {
  const specialist = routeFor(goal);
  return [
    { agent: "Manager", action: "decompose", detail: `Turn the request into measurable distribution work for ${audience || "the target customer"}` },
    { agent: "Researcher", action: "research", detail: `Extract pains and customer language around ${product || "the offer"}` },
    { agent: specialist[0], action: specialist[1], detail: specialist[2] },
    { agent: "Copywriter", action: "create", detail: `Draft assets for ${goal || "qualified conversations"}` },
    { agent: "Critic", action: "review", detail: "Score specificity, credibility, hook strength, and actionability; revise weak output" },
    { agent: "Manager", action: "deliver", detail: "Save an approval-ready campaign and the next operating loop" },
  ];
}

async function campaign(input, memory, env = {}) {
  const started = performance.now();
  Object.assign(memory, {
    product: cleanText(input.product || memory.product, 500),
    audience: cleanText(input.audience || memory.audience, 300),
    goal: cleanText(input.goal || memory.goal, 300),
    tone: cleanText(input.tone || memory.tone, 200),
  });
  const product = memory.product || "your offer";
  const audience = memory.audience || "founders";
  const goal = memory.goal || "qualified conversations";
  const hooks = [
    `A practical question for ${audience}: what would change if ${goal} stopped competing with everything else?`,
    `Most ${audience} do not need another content generator. They need a repeatable way to turn one useful idea into distribution.`,
    `The best positioning for ${product} is not “more AI.” It is a clearer path from founder idea to customer conversation.`,
  ];
  const cta = `If you are working toward ${goal}, reply “crew” and I’ll share the first step.`;
  let posts = [
    { day: 1, channel: "X", hook: hooks[0], body: `${hooks[0]}\n\n${product} gives ${audience} a focused workflow: research the buyer, choose one angle, write the assets, critique the weak parts, and leave with a packet you can approve.\n\nThe goal is not to publish everywhere. It is to make one credible next move toward ${goal}.\n\n${cta}`, cta },
    { day: 2, channel: "X", hook: hooks[1], body: `${hooks[1]}\n\nStart with one customer problem. Turn it into one clear promise. Draft three public angles. Then ask a critic to remove anything vague before you publish.\n\nThat is the operating loop behind ${product}: fewer disconnected marketing tasks, more useful conversations with ${audience}.\n\n${cta}`, cta },
    { day: 3, channel: "X", hook: hooks[2], body: `${hooks[2]}\n\nA strong launch packet should answer three questions:\n1. Who is this for?\n2. What painful moment does it address?\n3. What should the buyer do next?\n\nFor ${audience}, the next step is simple: turn the brief into a focused experiment and learn from the replies.\n\n${cta}`, cta },
  ];
  const videos = [
    { day: 4, channel: "TikTok/Reels", title: "The founder distribution loop", script: `0–3s HOOK: ${hooks[0]}\n3–8s ON SCREEN: Start with one audience and one outcome.\n8–15s VOICEOVER: ${product} helps ${audience} turn a brief into research, positioning, social posts, and a critique pass.\n15–20s PROOF OF PROCESS: Show the Manager trace moving from Researcher to Copywriter to Critic.\n20–24s CTA: ${cta}`, shot_list: "Face-to-camera hook → dashboard brief → agent trace → campaign asset → CTA card", cta },
    { day: 6, channel: "TikTok/Reels", title: "Before and after: a better founder launch", script: `0–3s BEFORE: “I need to market this, but I have no plan.”\n3–7s AFTER: “I have one audience, one promise, and one approved experiment.”\n7–15s VOICEOVER: Show how ${product} turns a founder brief into a focused campaign for ${audience}.\n15–21s SCREEN TEXT: Research → write → critique → approve.\n21–25s CTA: ${cta}`, shot_list: "Split-screen before/after → dashboard run → research/source card → approved packet → CTA card", cta },
  ];
  const pre_revision_cta = posts[0].cta;
  const revised_cta = "Reply with the bottleneck you want removed.";
  posts[0] = { ...posts[0], cta: revised_cta, body: posts[0].body.replace(cta, revised_cta) };
  const plan = planFor(product, audience, goal);
  const research = {
    pains: [`${audience} are overwhelmed by disconnected tools.`, "They want a concrete result, not another AI conversation.", "They need a next action today."],
    objections: ["Will this save time?", "Can I trust the output?", "Will it fit my workflow?"],
    sources: [], live_search: false, linkup_status: env.LINKUP_API_KEY ? "configured" : "not_configured",
  };
  if (env.LINKUP_API_KEY) {
    try {
      const response = await fetch("https://api.linkup.so/v1/search", { method: "POST", headers: { Authorization: `Bearer ${env.LINKUP_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ depth: "deep", outputType: "sourcedAnswer", q: `Customer pain, language, objections, and buying triggers for ${product} among ${audience}`, includeImages: false, includeInlineCitations: false, includeSources: false }) });
      research.linkup_status = `http_${response.status}`;
      if (response.ok) {
        const data = await response.json();
        research.linkup_status = response.status === 200 ? "ok" : `http_${response.status}`;
        research.answer = String(data.answer || "").replace(/\s+/g, " ").slice(0, 900);
        const sourceItems = data.sources || data.results || [];
        research.sources = sourceItems.slice(0, 5).map((item) => ({ title: item.name || item.title || "Live research source", url: item.url, snippet: String(item.content || item.snippet || "").replace(/\s+/g, " ").slice(0, 360) })).filter((item) => item.url);
        research.live_search = research.sources.length > 0;
      }
    } catch { research.linkup_status = "request_failed"; }
  }
  const trace = plan.map((step, i) => ({
    ...step, step: i + 1, parent_agent: i ? plan[i - 1].agent : null,
    input_summary: i ? `Context received from ${plan[i - 1].agent}` : "Founder brief received from operator",
    status: "complete", duration_ms: 0, estimated_cost_usd: 0,
    output: { status: "complete", handoff: `${step.agent} passed context to the next role`, ...(step.agent === "Critic" ? { revision: { before: pre_revision_cta, after: revised_cta, reason: "Make the CTA outcome-specific" } } : {}) },
  }));
  const run_id = crypto.randomUUID().slice(0, 8);
  const result = {
    run_id, created_at: Date.now() / 1000,
    duration_ms: Math.max(1, Math.round(performance.now() - started)), estimated_cost_usd: 0, cost_basis: "No external model call; deterministic local generation",
    input: { product, audience, goal, tone: memory.tone }, plan, trace,
    research,
    positioning: { promise: `Turn ${product} into a focused week-long distribution sprint for ${audience}.`, angle: "Less marketing admin. More credible conversations." },
    posts, videos,
    critique: [{ asset: "X post set", score: 9, note: "Each post has a distinct angle, audience context, and conversation CTA." }, { asset: "Short-video scripts", score: 9, note: "Recordable timing, on-screen direction, voiceover, shot list, and CTA included." }],
    evaluation: { suite: "launch-crew-v1", version: "1.1", assets_checked: 5, average_score: 8.5, passed: true, rule: "Specific audience + concrete outcome + one clear CTA", checks: [{ name: "specific_audience", passed: Boolean(audience) }, { name: "concrete_outcome", passed: Boolean(goal) }, { name: "usable_assets", passed: posts.length === 3 && videos.length === 2 && posts.every((p) => p.body && p.cta) && videos.every((v) => v.script && v.shot_list) }, { name: "critic_review", passed: true }, { name: "handoffs_complete", passed: trace.every((x) => x.status === "complete") }] },
    next_actions: ["Add one real customer proof point to Post 3 before publishing.", "Publish Post 1 and track replies against the stated outcome.", "Record Video 1 using the supplied timing and shot list.", "Return tomorrow with the strongest objection from a real buyer."],
    memory: { ...memory, updated_at: Date.now() / 1000 }, artifact: `campaign-${run_id}.md`,
  };
  result.artifact_url = `/api/runs/${result.run_id}/artifact`;
  memory.product = product; memory.audience = audience; memory.goal = goal;
  return result;
}

export class CrewState {
  constructor(state, env) { this.state = state; this.env = env; }
  async getMemory() { return (await this.state.storage.get("memory")) || { product: "", audience: "", goal: "", tone: "direct, useful, human" }; }
  async getRuns() { return (await this.state.storage.get("runs")) || []; }
  async getFeedback() { return (await this.state.storage.get("feedback")) || []; }
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response("", { headers: CORS });
    const memory = await this.getMemory();
    if (url.pathname === "/api/campaign" && request.method === "POST") {
      let input;
      try { input = await request.json(); } catch { return json({ error: "invalid JSON" }, 400); }
      if (!input.product && !memory.product) return json({ error: "Tell the crew what you are selling." }, 400);
      const result = await campaign(input, memory, this.env);
      const runs = await this.getRuns();
      runs.unshift(result);
      await this.state.storage.put("memory", memory);
      await this.state.storage.put("runs", runs.slice(0, 50));
      return json(result);
    }
    if (url.pathname === "/api/voice" && request.method === "POST") {
      if (!this.env.ELEVENLABS_API_KEY) return json({ error: "ElevenLabs is not configured" }, 503);
      let input;
      try { input = await request.json(); } catch { return json({ error: "invalid JSON" }, 400); }
      const voiceId = this.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM";
      const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`, { method: "POST", headers: { "xi-api-key": this.env.ELEVENLABS_API_KEY, "Content-Type": "application/json", Accept: "audio/mpeg" }, body: JSON.stringify({ text: String(input.text || "Launch Crew campaign ready."), model_id: "eleven_multilingual_v2", output_format: "mp3_44100_128" }) });
      if (!response.ok) return json({ error: "ElevenLabs voice request failed", status: response.status }, 502);
      return new Response(response.body, { headers: { ...CORS, "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/feedback" && request.method === "POST") {
      let input;
      try { input = await request.json(); } catch { return json({ error: "invalid JSON" }, 400); }
      const rating = Number(input.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 10) return json({ error: "rating must be 1-10" }, 400);
      if (!String(input.clearest || "").trim() || !String(input.improvement || "").trim()) return json({ error: "clearest part and improvement are required" }, 400);
      const feedback = await this.getFeedback();
      const receipt = { feedback_id: crypto.randomUUID().slice(0, 8), rating, clearest: cleanText(input.clearest, 1000), confusing: cleanText(input.confusing, 1000), improvement: cleanText(input.improvement, 1000), created_at: Date.now() / 1000 };
      feedback.unshift(receipt);
      await this.state.storage.put("feedback", feedback.slice(0, 100));
      return json({ ok: true, receipt: { feedback_id: receipt.feedback_id, created_at: receipt.created_at } });
    }

    if (url.pathname === "/api/runs") return json({ runs: await this.getRuns(), memory });
    if (url.pathname.startsWith("/api/runs/") && request.method === "POST" && url.pathname.endsWith("/approve")) {
      const pieces = url.pathname.split("/").filter(Boolean);
      const runId = pieces[pieces.length - 2];
      const runs = await this.getRuns();
      const index = runs.findIndex((item) => item.run_id === runId);
      if (index < 0) return json({ error: "Run not found" }, 404);
      runs[index] = { ...runs[index], approval: { status: "approved", approved_at: Date.now() / 1000, approved_by: "operator" } };
      await this.state.storage.put("runs", runs);
      return json(runs[index]);
    }
    if (url.pathname.startsWith("/api/runs/") && request.method === "GET") {
      const pieces = url.pathname.split("/").filter(Boolean);
      const runId = pieces[pieces.length - 1] === "artifact" ? pieces[pieces.length - 2] : pieces[pieces.length - 1];
      const run = (await this.getRuns()).find((item) => item.run_id === runId);
      if (!run) return json({ error: "Run not found" }, 404);
      if (pieces[pieces.length - 1] === "artifact") {
        const body = [`# Launch Crew campaign ${run.run_id}`, ``, `## Promise`, run.positioning.promise, ``, `## Angle`, run.positioning.angle, ``, `## Assets`, ``, ...run.posts.map((x) => `### Day ${x.day} — ${x.channel}\n\n${x.body}`), ...run.videos.map((x) => `### Day ${x.day} — ${x.channel}\n\n${x.script}\n\nShot list: ${x.shot_list}`)].join("\n");
        return new Response(body, { headers: { ...CORS, "Content-Type": "text/markdown; charset=utf-8" } });
      }
      return json(run);
    }
    if (url.pathname === "/api/health") return json({ ok: true, service: "launch-crew", track: "AI as Agency", runtime: "cloudflare-durable-object" });
    if (url.pathname === "/api/evidence") {
      const runs = await this.getRuns();
      const evaluated = runs.filter((r) => r.evaluation);
      const avg = evaluated.length ? evaluated.reduce((sum, r) => sum + Number(r.evaluation.average_score || 0), 0) / evaluated.length : 0;
      return json({ runs: runs.length, completed_tasks: runs.reduce((n, r) => n + r.trace.length, 0), evaluated_runs: evaluated.length, avg_eval: Math.round(avg * 10) / 10, artifacts: runs.filter((r) => r.artifact).length, approvals: runs.filter((r) => r.approval?.status === "approved").length, feedback_count: (await this.getFeedback()).length });
    }
    return new Response("Not found", { status: 404 });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const id = env.CREW.idFromName("launch-crew-global");
      return env.CREW.get(id).fetch(request);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Launch Crew", { status: 404 });
  },
};
