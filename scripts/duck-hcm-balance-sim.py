"""Monte Carlo balance check for docs/duck-race/HCM-GAMEPLAY-RULES.md, rules v2 (proposal, not engine code).

v2: the unity bar fills from four sources (help, 3-answer streak, knowledge challenge, reciprocation),
and the storm takes a share of each player's points that shrinks with that player's own contribution.
Override any rule with the RULES env var (JSON), e.g. RULES='{"bar_per_player":3}'.
"""
import json, math, os, random, statistics
from collections import defaultdict

MATCH, STAGE, STAGES = 300.0, 60.0, 5

RULES = dict(
    bar_per_player=4.5,          # stage target = ceil(k * players)
    help_bar=3, streak_bar=2, challenge_bar=3, thanks_bar=2,
    streak_len=3, challenge_chance=.1, shield_chance=.1,
    help_target=(25, 40), help_self=(35, 45), self_gain=(30, 50),
    req_pct=(.04, .06), req_min=20, req_cap=50, neighbours=3,
    storm_pct=.40,               # share of points lost on a total miss, before contribution discount
    storm_mult=(1.0, .5, 0.0),   # by own contributions this stage: 0, 1, 2+
    tail=(0, 40, 70, 80),        # tailwind by own contributions this stage: 0, 1, 2, 3+
    final=(0, 60, 100, 110),     # same, on the last stage
)
if os.environ.get('RULES'):
    RULES.update({k: (tuple(v) if isinstance(v, list) else v) for k, v in json.loads(os.environ['RULES']).items()})


def run(n, strategies, acc, R, seed):
    rnd = random.Random(seed)
    pts = [0.0] * n; shield = [0] * n; star = [True] * n
    t_next = [rnd.uniform(0, 2) for _ in range(n)]
    streak = [0] * n; owes = [False] * n; contrib = [0] * n
    helps = [0] * n; req_recv = [0] * n; help_recv = [0] * n
    bar = 0; stage = 0; storms = 0; flows = defaultdict(float); sources = defaultdict(int)
    target = math.ceil(R['bar_per_player'] * n)

    def add_bar(i, amount, kind):
        nonlocal bar
        bar += amount; contrib[i] += 1; sources[kind] += amount

    while True:
        i = min(range(n), key=lambda k: t_next[k]); t = t_next[i]
        while stage < STAGES and t >= (stage + 1) * STAGE:
            last = stage == STAGES - 1
            if bar >= target:
                for k in range(n):
                    g = (R['final'] if last else R['tail'])[min(contrib[k], 3)]
                    pts[k] += g; flows['tailwind'] += g
            else:
                storms += 1; miss = 1 - bar / target
                for k in range(n):
                    m = R['storm_mult'][min(contrib[k], 2)]
                    if m == 0: continue
                    if shield[k]: shield[k] -= 1; continue
                    d = pts[k] * R['storm_pct'] * miss * m; pts[k] -= d; flows['storm'] -= d
            stage += 1; bar = 0
            contrib = [0] * n; req_recv = [0] * n; help_recv = [0] * n
        if t >= MATCH: break
        answer = rnd.uniform(2, 8)
        use_star = star[i] and stage == 4
        if use_star: star[i] = False
        reward = rnd.randint(50, 150)
        if rnd.random() < acc[i]:
            gain = reward * (2 if use_star else 1); pts[i] += gain; flows['answer'] += gain
            streak[i] += 1
            if streak[i] % R['streak_len'] == 0: add_bar(i, R['streak_bar'], 'streak')
            if owes[i]: owes[i] = False; add_bar(i, R['thanks_bar'], 'thanks')
            rank = sorted(range(n), key=lambda k: (-pts[k], k)); me = rank.index(i)
            ctx = dict(i=i, pts=pts, rnd=rnd, bar=bar, target=target, stage_t=t % STAGE, contrib=contrib[i], me=me, n=n)
            choice = strategies[i]['pick'](ctx)
            if choice == 'help':
                cands = [k for k in rank[me + 1:me + 1 + R['neighbours']] if help_recv[k] < 1]
                if cands:
                    k = rnd.choice(cands); g, h = rnd.randint(*R['help_target']), rnd.randint(*R['help_self'])
                    pts[k] += g; pts[i] += h; help_recv[k] += 1; helps[i] += 1; owes[k] = True
                    add_bar(i, R['help_bar'], 'help'); flows['help'] += g + h
                else: choice = 'self'
            if choice == 'request':
                cands = [k for k in reversed(rank[max(0, me - R['neighbours']):me]) if req_recv[k] < 2] if me >= n / 2 else []
                if cands:
                    k = cands[-1]; req_recv[k] += 1
                    if shield[k]: shield[k] -= 1
                    else:
                        amt = min(pts[k], max(R['req_min'], min(R['req_cap'], pts[k] * rnd.uniform(*R['req_pct']))))
                        pts[k] -= amt; pts[i] += amt; flows['transfer'] += amt
                else: choice = 'self'
            if choice == 'self':
                g = rnd.randint(*R['self_gain']); pts[i] += g; flows['self'] += g
                r = rnd.random()
                if r < R['shield_chance']: shield[i] = min(1, shield[i] + 1)
                elif r < R['shield_chance'] + R['challenge_chance'] and rnd.random() < acc[i]:
                    add_bar(i, R['challenge_bar'], 'challenge')
            t_next[i] = t + answer + 2 + 3.6 + 5 + 1
        else:
            streak[i] = 0
            if use_star: d = min(reward, pts[i]); pts[i] -= d; flows['star_loss'] -= d
            t_next[i] = t + answer + 10 + 1
    return pts, helps, storms, flows, sources


always = lambda c: (lambda x: c)
def smart(x):  # contribute twice per stage, then play for self; request when far behind
    if x['contrib'] < 2: return 'help'
    if x['me'] >= x['n'] / 2 and x['pts'][x['i']] < .85 * max(x['pts']): return 'request'
    return 'self'
def eager(x):  # contribute three times per stage, then self
    return 'help' if x['contrib'] < 3 else 'self'
def once(x): return 'help' if x['contrib'] < 1 else 'self'
def mixed(x): return x['rnd'].choice(['self', 'help', 'request'])
S = lambda name, pick: {'name': name, 'pick': pick}
STRATS = {'self': always('self'), 'help': always('help'), 'request': always('request'), 'smart': smart, 'eager': eager, 'once': once, 'mixed': mixed}


def experiment(name, n, strat_for, acc_for, runs=2000, quiet=False):
    wins = defaultdict(int); final = defaultdict(list); storms_l = []; flows_t = defaultdict(float); src_t = defaultdict(float)
    for s in range(runs):
        strategies = [strat_for(k) for k in range(n)]; acc = [acc_for(k) for k in range(n)]
        pts, helps, storms, flows, sources = run(n, strategies, acc, RULES, s)
        wins[strategies[max(range(n), key=lambda k: pts[k])]['name']] += 1
        for k in range(n): final[strategies[k]['name']].append(pts[k])
        storms_l.append(storms)
        for k, v in flows.items(): flows_t[k] += v / runs
        for k, v in sources.items(): src_t[k] += v / runs
    out = {}
    print(f'\n## {name} (n={n}, runs={runs})')
    for key in sorted(final):
        cnt = len(final[key]) // runs
        share = 100 * wins[key] / runs / cnt
        out[key] = share
        print(f'  {key:<10} players={cnt:<3} win% per player={share:5.1f} (fair {100 / n:4.1f})  mean pts={statistics.mean(final[key]):6.0f}')
    print(f'  storms/match {statistics.mean(storms_l):.2f} of {STAGES}   bar sources/match', {k: round(v) for k, v in src_t.items()})
    if not quiet: print('  flows/match', {k: round(v) for k, v in flows_t.items()})
    return out


if __name__ == '__main__':
    print('RULES', RULES)
    # 1. Is spamming Tu luc still best? One deviator among the others, equal skill 70%.
    experiment('All Tu luc (baseline: the bar should fail)', 7, lambda k: S('self', STRATS['self']), lambda k: .7)
    experiment('1 Tu luc spammer vs 6 smart', 7, lambda k: S('self' if k == 0 else 'smart', STRATS['self'] if k == 0 else smart), lambda k: .7)
    experiment('1 smart vs 6 Tu luc spammers', 7, lambda k: S('smart' if k == 0 else 'self', smart if k == 0 else STRATS['self']), lambda k: .7)
    experiment('Pure strategies, 7 players', 7, lambda k: S(*list(STRATS.items())[k]), lambda k: .7)
    # 2. Knowledge must still decide.
    experiment('Skill 50..90%, all smart', 5, lambda k: S(f'acc{50 + 10 * k}', smart), lambda k: .5 + .1 * k, quiet=True)
    # 3. Storm rate by room size and accuracy.
    for n in (7, 40):
        for a in (.6, .8):
            experiment(f'Storms: {n} players {int(a * 100)}%, mixed', n, lambda k: S('mixed', mixed), lambda k, a=a: a, runs=600 if n < 50 else 150, quiet=True)
    mix40 = ['self'] * 8 + ['once'] * 8 + ['smart'] * 8 + ['eager'] * 8 + ['mixed'] * 8
    experiment('40 players: 8 each of self/once/smart/eager/mixed', 40, lambda k: S(mix40[k], STRATS[mix40[k]]), lambda k: .7, runs=200)
    experiment('40 players: all smart (bar check)', 40, lambda k: S('smart', smart), lambda k: .7, runs=100, quiet=True)
