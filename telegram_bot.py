"""Optional Telegram adapter. Set LAUNCH_CREW_BOT_TOKEN; no token is stored in the repo."""
import json, os, time, urllib.parse, urllib.request
from app import create_campaign, load_memory
TOKEN=os.environ.get('LAUNCH_CREW_BOT_TOKEN','')
BASE=f'https://api.telegram.org/bot{TOKEN}'
def api(method, data):
    body=urllib.parse.urlencode(data).encode(); req=urllib.request.Request(BASE+'/'+method, data=body)
    return json.loads(urllib.request.urlopen(req, timeout=30).read())
def send(chat, text):
    for i in range(0,len(text),3900): api('sendMessage', {'chat_id':chat,'text':text[i:i+3900]})
def format_run(r):
    lines=['✦ LAUNCH CREW COMPLETE', '', r['positioning']['promise'], '', 'AGENT TRACE']
    lines += [f"{i+1}. {x['agent']} → {x['action']}" for i,x in enumerate(r['plan'])]
    lines += ['', 'TOP ANGLE: '+r['positioning']['angle'], '', 'FIRST POST:', r['posts'][0]['body'], '', 'NEXT ACTIONS:']
    lines += ['• '+x for x in r['next_actions'][:3]]
    return '\n'.join(lines)
def main():
    if not TOKEN: raise SystemExit('Set LAUNCH_CREW_BOT_TOKEN first; never commit it.')
    offset=0
    while True:
        for u in api('getUpdates', {'timeout':25,'offset':offset}).get('result',[]):
            offset=u['update_id']+1; msg=u.get('message',{}); text=msg.get('text','').strip(); chat=msg.get('chat',{}).get('id')
            if not chat: continue
            if text in ('/start','/help'):
                send(chat,'✦ Launch Crew\n\nTell me three things in one message:\n1) what you sell\n2) who it is for\n3) the outcome you want\n\nExample: AI assistant for solo founders | non-technical indie hackers | 10 qualified conversations this week')
                continue
            parts=[x.strip() for x in text.split('|')]
            if len(parts)<3:
                send(chat,'Use this format:\nWhat you sell | who it is for | outcome you want')
                continue
            send(chat,'The crew is working: manager → researcher → strategist → copywriter → critic…')
            send(chat, format_run(create_campaign(parts[0],parts[1],parts[2])))
if __name__=='__main__': main()
