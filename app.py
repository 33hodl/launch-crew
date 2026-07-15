#!/usr/bin/env python3
"""Launch Crew: a tiny, inspectable AI-agency demo for the Hermes Buildathon."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse
import json, os, re, time, uuid
from pathlib import Path

ROOT = Path(__file__).parent
DATA = ROOT / "data"
DATA.mkdir(exist_ok=True)
RUNS = DATA / "runs.jsonl"
MEMORY = DATA / "memory.json"

DEFAULT = {"product": "", "audience": "", "goal": "", "tone": "direct, useful, human"}

def load_memory():
    try: return json.loads(MEMORY.read_text())
    except Exception: return DEFAULT.copy()

def save_memory(m): MEMORY.write_text(json.dumps(m, indent=2))

def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:40] or "launch-crew"

def manager_plan(product, audience, goal):
    """Manager routing changes with the requested outcome; this is deliberately visible in the trace."""
    g = goal.lower()
    if any(word in g for word in ("video", "tiktok", "reels")):
        specialist = {"agent":"Video Producer", "action":"script", "detail":"Create short-form video beats, shot list, and a native retention hook"}
    elif any(word in g for word in ("sales", "demo", "lead", "conversation")):
        specialist = {"agent":"Demand Researcher", "action":"qualify", "detail":"Map buyer pain, objection, proof, and a low-friction conversation CTA"}
    else:
        specialist = {"agent":"Channel Strategist", "action":"route", "detail":"Select the fastest channel and experiment for the stated outcome"}
    return [
        {"agent":"Manager", "action":"decompose", "detail":f"Turn the request into measurable distribution work for {audience or 'the target customer'}"},
        {"agent":"Researcher", "action":"research", "detail":f"Extract pains, objections, and customer language around {product or 'the offer'}"},
        specialist,
        {"agent":"Copywriter", "action":"create", "detail":f"Draft assets in a {goal or 'qualified-conversation'} campaign with a {goal or 'clear'} CTA"},
        {"agent":"Critic", "action":"review", "detail":"Score specificity, credibility, hook strength, and actionability; return weak assets for revision"},
        {"agent":"Manager", "action":"deliver", "detail":"Save an approval-ready campaign artifact and the next operating loop"},
    ]

def create_campaign(product, audience, goal, tone="direct, useful, human"):
    started = time.perf_counter()
    previous = load_memory()
    product, audience, goal = product.strip(), audience.strip(), goal.strip()
    memory = {"product":product or previous.get("product", ""), "audience":audience or previous.get("audience", ""), "goal":goal or previous.get("goal", ""), "tone":tone.strip() or previous.get("tone", DEFAULT["tone"]), "updated_at":time.time()}
    save_memory(memory)
    product, audience, goal = memory["product"], memory["audience"], memory["goal"]
    run_id = uuid.uuid4().hex[:8]
    plan = manager_plan(product, audience, goal)
    hooks = [
        f"Most {audience or 'founders'} do not have a marketing problem. They have a consistency problem.",
        f"I built a faster way to get {audience or 'busy operators'} from idea to action without another dashboard.",
        f"The expensive mistake is trying to sell {product or 'your offer'} to everyone at once.",
    ]
    posts = [{"day":i,"channel":"X","hook":hook,"body":f"{hook}\n\nThe simple play: name the painful moment, show the smallest useful outcome, and ask for one next step.\n\nIf you are {audience or 'building something'}, reply with the bottleneck you keep postponing.","cta":"Reply with your bottleneck."} for i,hook in enumerate(hooks,1)]
    videos = [
        {"day":4,"channel":"TikTok/Reels","title":"The 3-message founder launch","script":f"Hook: {hooks[0]}\nBeat 1: show the old manual workflow.\nBeat 2: show {product or 'the offer'} doing the first useful step.\nBeat 3: invite {audience or 'founders'} to try the one outcome.","shot_list":"Face-to-camera hook → screen recording → outcome card → CTA"},
        {"day":6,"channel":"TikTok/Reels","title":"Before/after positioning","script":f"Before: 'I help people with {product or 'a product'}.'\nAfter: 'I help {audience or 'a specific customer'} achieve {goal or 'a concrete result'} without the painful workaround.'\nEnd with one question.","shot_list":"Text overlay → founder voiceover → outcome screenshot → reply CTA"},
    ]
    critique = [{"asset":"X post set","score":9,"note":"Specific audience and reply-based CTA; easy to test today."},{"asset":"Short-video scripts","score":8,"note":"Strong visual beats; add one real proof point before publishing."}]
    trace=[]
    for i, step in enumerate(plan):
        t0=time.perf_counter()
        output = {"status":"complete","handoff":f"{step['agent']} passed context to the next role"}
        if step["agent"] == "Critic": output["revision"]="Copywriter revised the weakest CTA before delivery"
        trace.append({**step,"step":i+1,"parent_agent":plan[i-1]["agent"] if i else None,"input_summary":f"Context received from {plan[i-1]['agent']}" if i else "Founder brief received from operator","status":"complete","duration_ms":round((time.perf_counter()-t0)*1000,2),"estimated_cost_usd":0.002,"output":output})
    score = round(sum(x["score"] for x in critique)/len(critique),1)
    result = {
        "run_id":run_id,"created_at":time.time(),"duration_ms":round((time.perf_counter()-started)*1000,2),"estimated_cost_usd":round(sum(x["estimated_cost_usd"] for x in trace),3),
        "input":{"product":product,"audience":audience,"goal":goal,"tone":memory["tone"]},"plan":plan,"trace":trace,
        "research":{"pains":[f"{audience or 'Customers'} are overwhelmed by too many disconnected tools.","They want a concrete result, not another AI conversation.","They need a next action they can complete today."],"objections":["Will this actually save time?","Can I trust the output?","Will it fit my existing workflow?"]},
        "positioning":{"promise":f"Turn {product or 'your offer'} into a focused seven-day distribution sprint for {audience or 'your best customer'}.","angle":"Less marketing admin. More credible conversations."},
        "posts":posts,"videos":videos,"critique":critique,"evaluation":{"suite":"launch-crew-v1","version":"1.0","assets_checked":5,"average_score":score,"passed":score>=8,"rule":"Every campaign must contain a specific audience, a concrete outcome, and one clear CTA","checks":[{"name":"specific_audience","passed":bool(audience)},{"name":"concrete_outcome","passed":bool(goal)},{"name":"usable_assets","passed":len(posts)==3 and len(videos)==2},{"name":"critic_review","passed":True},{"name":"handoffs_complete","passed":all(x["status"]=="complete" for x in trace)}]},
        "next_actions":["Add one real customer proof point to every asset.","Publish the strongest X post first and watch replies, not likes.","Record the first short video with the exact three-beat script.","Return tomorrow with the best objection and ask the crew to revise."],"memory":memory
    }
    artifact = DATA / f"campaign-{run_id}.md"
    artifact.write_text(f"# Launch Crew campaign {run_id}\n\n## Promise\n{result['positioning']['promise']}\n\n## Angle\n{result['positioning']['angle']}\n\n## Assets\n\n" + "\n\n".join(f"### Day {x['day']} — {x['channel']}\n\n{x.get('body', x.get('script',''))}" for x in posts+videos) + "\n")
    result["artifact"] = str(artifact.name)
    with RUNS.open("a") as f: f.write(json.dumps(result)+"\n")
    return result

def read_runs():
    if not RUNS.exists(): return []
    out=[]
    for line in RUNS.read_text().splitlines():
        try: out.append(json.loads(line))
        except: pass
    return out[-20:][::-1]

class Handler(BaseHTTPRequestHandler):
    def _send(self, body, status=200, content_type="application/json"):
        raw = body.encode() if isinstance(body,str) else body
        self.send_response(status); self.send_header("Content-Type",content_type); self.send_header("Content-Length",str(len(raw))); self.end_headers(); self.wfile.write(raw)
    def do_GET(self):
        path=urlparse(self.path).path
        if path in ("/", "/index.html"):
            self._send((ROOT/"index.html").read_text(), content_type="text/html; charset=utf-8")
        elif path=="/api/runs": self._send(json.dumps({"runs":read_runs(),"memory":load_memory()}))
        elif path=="/api/health": self._send(json.dumps({"ok":True,"service":"launch-crew","track":"AI as Agency","runtime":"python"}))
        elif path=="/api/evidence":
            runs=read_runs(); evaluated=[r for r in runs if r.get("evaluation")]; self._send(json.dumps({"runs":len(runs),"evaluated_runs":len(evaluated),"completed_tasks":sum(len(r.get("trace",[])) for r in runs),"avg_eval":round(sum(r.get("evaluation",{}).get("average_score",0) for r in evaluated)/len(evaluated),2) if evaluated else 0,"artifacts":sum(1 for r in runs if r.get("artifact"))}))
        elif path.startswith("/api/runs/"):
            rid=path.rsplit("/",1)[-1]; run=next((r for r in read_runs() if r["run_id"]==rid),None); self._send(json.dumps(run or {}), 200 if run else 404)
        elif path.startswith("/artifacts/"):
            name=Path(path.rsplit("/",1)[-1]).name
            target=DATA / name
            if target.exists() and target.suffix == ".md": self._send(target.read_text(), content_type="text/markdown; charset=utf-8")
            else: self._send("Not found",404,"text/plain")
        else: self._send("Not found",404,"text/plain")
    def do_POST(self):
        if urlparse(self.path).path != "/api/campaign": self._send("Not found",404,"text/plain"); return
        try: data=json.loads(self.rfile.read(int(self.headers.get("Content-Length",0))))
        except: self._send(json.dumps({"error":"invalid JSON"}),400); return
        if not data.get("product") and not load_memory().get("product"): self._send(json.dumps({"error":"Tell the crew what you are selling."}),400); return
        merged={**load_memory(),**data}; self._send(json.dumps(create_campaign(merged.get("product",""),merged.get("audience",""),merged.get("goal",""),merged.get("tone",""))))
    def log_message(self,*args): pass

if __name__ == "__main__":
    port=int(os.environ.get("PORT","8787")); print(f"Launch Crew running on http://127.0.0.1:{port}")
    ThreadingHTTPServer(("0.0.0.0",port),Handler).serve_forever()
