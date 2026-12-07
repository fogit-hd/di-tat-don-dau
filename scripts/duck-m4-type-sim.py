# M4 per-type balance check (docs/duck-race/M4-RULES.md, section 3). Run: python scripts/duck-m4-type-sim.py
import random
# per type: (reward range, answer time limit s, typical think time if known, guess prob, wrong wait)
CHOICE, WAIT = 3.6, 5.0
def run(t, cfg, know, guesser, secs=300, n=4000):
    lo,hi,limit,think,gp,wrong=cfg[t]
    tot=0
    for _ in range(n):
        clock=0; pts=0
        while clock<secs:
            if guesser:
                ans=1.0; ok=random.random()<gp
            else:
                ans=min(limit,think*random.uniform(.6,1.4)); ok=random.random()<know or (random.random()<gp)
            clock+=ans
            if ok: pts+=random.randint(lo,hi); clock+=CHOICE+WAIT
            else: clock+=wrong
        tot+=pts
    return tot/n
cur={'SINGLE':(10,25,14,5,.25,10),'TRUE_FALSE':(10,25,12,3,.5,10),'MULTI':(10,25,14,7,.07,10),'TEXT':(10,25,14,8,0,10)}
new={'SINGLE':(10,25,14,5,.25,10),'TRUE_FALSE':(8,16,10,3,.5,14),'MULTI':(14,30,17,7,.07,10),'TEXT':(16,32,18,8,0,10)}
for name,cfg in (('now',cur),('proposal',new)):
    print(name)
    for t in cfg:
        print(f"  {t:10} know70% {run(t,cfg,.7,False):6.0f}   know50% {run(t,cfg,.5,False):6.0f}   pure-guess {run(t,cfg,0,True):6.0f}")
