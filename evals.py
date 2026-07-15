"""Named regression suite for the Launch Crew agency."""
import json, os, urllib.request
BASE=os.environ.get('LAUNCH_CREW_BASE_URL', 'http://127.0.0.1:8787')
CASES=[
 {'name':'lead-generation','product':'A bookkeeping assistant','audience':'freelance designers','goal':'10 qualified leads'},
 {'name':'video-route','product':'A meal planner','audience':'busy parents','goal':'5 TikTok videos'},
 {'name':'memory-followup','product':'A CRM for freelancers','audience':'indie consultants','goal':'3 sales demos'},
]
def run(c):
 req=urllib.request.Request(BASE+'/api/campaign',data=json.dumps(c).encode(),headers={'Content-Type':'application/json'})
 r=json.loads(urllib.request.urlopen(req).read())
 names=[x['agent'] for x in r['trace']]
 checks={
  'six_steps':len(r['trace'])==6,
  'manager_present':names[0]=='Manager' and names[-1]=='Manager',
  'real_artifacts':len(r['posts'])>=3 and len(r['videos'])>=2 and r.get('artifact','').endswith('.md'),
  'evaluation_passed':r['evaluation']['passed'],
  'dynamic_route':('Video Producer' in names) if 'video' in c['goal'].lower() else ('Demand Researcher' in names),
 }
 return c['name'],all(checks.values()),checks,r['run_id']
if __name__=='__main__':
 results=[run(c) for c in CASES]
 for name,ok,checks,rid in results: print(('PASS' if ok else 'FAIL'),name,rid,checks)
 raise SystemExit(0 if all(x[1] for x in results) else 1)
