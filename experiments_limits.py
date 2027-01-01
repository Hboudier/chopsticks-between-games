"""Search hand limits for forced first-player wins in three Chopsticks variants.

N means live counts 1..N-1. Overshoot: an attack reaching N or more kills.
Modular: attack (x+y) % N, zero kills. Both skip dead hands.
Overshoot allows balanced split of any lone hand >=2, modular even split
allows only EVEN lone hands; modular balanced split allows odd hands too, no-split forbids splits.
Starting hands are (1,1) for each player. Repetition means draw.

Run: python3 chopsticks_limits_balanced.py --max-limit 20
"""
from collections import defaultdict, deque
import argparse
START=(1,1,1,1)  # own two hands, then opponent's; roles swap each move

def next_positions(s,n,variant):
    a,b,c,d=s
    if a==b==0:return ()
    own=(a,b);opp=(c,d);out=set()
    for x in set(own)-{0}:
        for j,y in enumerate(opp):
            if not y:continue
            z=(x+y)%n if variant!='overshoot' else (0 if x+y>=n else x+y)
            q=list(opp);q[j]=z;q.sort()
            out.add((*q,*own))
    if a==0 and b>=2 and (variant in ('overshoot','mod_balanced') or b%2==0 and variant=='mod_split'):
        out.add((*opp,b//2,b-b//2))
    return out

def reachable(n,variant):
    q=deque([START]); ids={START:0};adj=[]
    while q:
        s=q.popleft();vs=[]
        for t in next_positions(s,n,variant):
            if t not in ids:ids[t]=len(ids);q.append(t)
            vs.append(ids[t])
        adj.append(vs)
    assert len(adj)==len(ids)
    return ids,adj

def solve(ids,adj):
    pred=[[] for _ in adj]; left=list(map(len,adj));out=[0]*len(adj)
    q=deque()
    for u,children in enumerate(adj):
        if not children: out[u]=-1;q.append(u)
        for v in children:pred[v].append(u)
    while q:
        v=q.popleft()
        for u in pred[v]:
            if out[u]:continue
            if out[v]==-1:out[u]=1;q.append(u)
            else:
                left[u]-=1
                if not left[u]:out[u]=-1;q.append(u)
    # 1 = force win, -1 = force loss, 0 = draw
    for s,i in ids.items():
        if out[i]==0:
            assert all(out[j]!=-1 for j in adj[i]) and any(out[j]==0 for j in adj[i])
        elif out[i]==1:assert any(out[j]==-1 for j in adj[i])
        else:assert not adj[i] or all(out[j]==1 for j in adj[i])
    return out

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--max-limit',type=int,default=20)
    args=p.parse_args()
    if args.max_limit<2:p.error('max-limit must be at least 2')
    print('N  overshoot>=N       modular+balanced    modular+even-split  modular+no-split')
    for n in range(2,args.max_limit+1):
        row=[]
        for variant in ('overshoot','mod_balanced','mod_split','mod_no_split'):
            ids,adj=reachable(n,variant);o=solve(ids,adj)
            row.append(f'{ {1:"WIN",-1:"LOSS",0:"DRAW"}[o[0]]:4s} ({len(adj):5d})')
        print(f'{n:2d} '+ '  '.join(row),flush=True)
if __name__=='__main__':main()
