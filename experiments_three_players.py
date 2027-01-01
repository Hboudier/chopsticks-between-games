"""Three-player Chopsticks: coalition-robust forced-win solver.

A 'forced win' means a player can become the sole survivor even if both
other players choose moves adversarially; this deliberately does not claim
a unique multiplayer equilibrium or a 'forced draw'.

Run: python3 experiments_three_players.py [--target either|next] [--splits balanced|even]
"""
from collections import defaultdict, deque, Counter
from itertools import combinations_with_replacement
import argparse
H = tuple(combinations_with_replacement(range(5), 2))
DEAD=(0,0)
START=((1,1),(1,1),(1,1),0)

def next_alive(hands, turn):
    return next((turn+i)%3 for i in range(1,4) if hands[(turn+i)%3] != DEAD)

def successors(state, variant, target, splits="balanced"):
    hands=state[:3]; turn=state[3]
    if sum(h!=DEAD for h in hands)==1: return set()
    own=hands[turn]
    out=set()
    def add(new):
        new=tuple(new)
        out.add((*new,next_alive(new,turn)))
    targets=[j for j in range(3) if j!=turn and hands[j]!=DEAD]
    if target=='next': targets=[next_alive(hands,turn)]
    for i,x in enumerate(own):
        if x==0: continue
        for j in targets:
            for k,y in enumerate(hands[j]):
                if y==0: continue
                z=x+y
                if variant=='overshoot': z=0 if z>=5 else z
                else: z=z%5
                new=list(hands); changed=list(new[j]);changed[k]=z;new[j]=tuple(sorted(changed));add(new)
    if variant!='no_split' and own[0]==0 and own[1]>=2 and (splits=='balanced' or own[1]%2==0):
        n=own[1];new=list(hands);new[turn]=(n//2,(n+1)//2);add(new)
    return out

def graph(variant,target,splits="balanced"):
    adj={}; seen={START};q=deque([START])
    while q:
        s=q.popleft(); adj[s]=successors(s,variant,target,splits)
        for v in adj[s]:
            if v not in seen:seen.add(v);q.append(v)
    return adj

def forced_win(g, player):
    """Reachability winning set against coalition of other two players."""
    predecessors=defaultdict(list)
    remaining={s:len(edges) for s,edges in g.items()}
    wins={s for s in g if len(g[s])==0 and s[player]!=DEAD}
    q=deque(wins)
    for s,edges in g.items():
        for v in edges: predecessors[v].append(s)
    while q:
        v=q.popleft()
        for s in predecessors[v]:
            if s in wins:continue
            if s[3]==player:
                wins.add(s);q.append(s)
            else:
                remaining[s]-=1
                if not remaining[s]:wins.add(s);q.append(s)
    return wins

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--target',choices=['either','next'],default='either')
    p.add_argument('--splits',choices=['balanced','even'],default='balanced')
    args=p.parse_args()
    for variant in ['overshoot','mod','no_split']:
        g=graph(variant,args.target,args.splits)
        wins=[forced_win(g,i) for i in range(3)]
        print(variant,'target',args.target,'splits',args.splits,'states',len(g),'edges',sum(map(len,g.values())),
              'start guaranteed winners',[i+1 for i,w in enumerate(wins) if START in w],
              'reachable terminal',Counter(next(i+1 for i in range(3) if s[i]!=DEAD) for s in g if not g[s]),
              'winning states', [len(w) for w in wins])
if __name__=='__main__':main()
