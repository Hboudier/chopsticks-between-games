/* Exact retrograde solver for two-player Chopsticks. No dependencies. */
(function (root) {
  'use strict';
  const START = [1, 1, 1, 1];
  const key = s => s.join(',');
  const fromKey = k => k.split(',').map(Number);
  // Each attack is validated independently of presentation and hand symmetry.
  function attack(s, source, target, rules) {
    if (![0,1].includes(source) || ![0,1].includes(target) || !s[1] || !s[3]) return null;
    const x=s[source], y=s[2+target];
    if(!x || !y) return null;
    const total=x+y, z=rules.modular ? total%rules.limit : total>=rules.limit ? 0 : total;
    const q=s.slice(2); q[target]=z; q.sort((a,b)=>a-b);
    return {next:key([...q,...s.slice(0,2)]),label:`Tap ${x} onto ${y} → ${z}`};
  }
  function split(s, rules) {
    const [a,b,c,d]=s;
    if(a || b<2 || !d || !(rules.splits==='balanced' || rules.splits==='even' && b%2===0)) return null;
    return {next:key([c,d,Math.floor(b/2),Math.ceil(b/2)]),label:`Split ${b} → ${Math.floor(b/2)} + ${Math.ceil(b/2)}`};
  }
  function moves(s, rules) {
    const [,b,,d] = s, options = new Map();
    if (!b || !d) return options;
    function add(next, label) {
      const k = key(next);
      if (!options.has(k)) options.set(k, []);
      if (!options.get(k).includes(label)) options.get(k).push(label);
    }
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
      const action=attack(s,i,j,rules);
      if(action) add(fromKey(action.next),action.label);
    }
    const action=split(s,rules);
    if(action) add(fromKey(action.next),action.label);
    return options;
  }
  function solve(rules) {
    const hands=[];
    for(let i=0;i<rules.limit;i++) for(let j=i;j<rules.limit;j++) hands.push([i,j]);
    const graph=new Map(), predecessors=new Map(), remaining=new Map(), values=new Map(), queue=[];
    for(const a of hands) for(const b of hands) if(b[1]) {
      const s=key([...a,...b]), edges=moves([...a,...b],rules);
      graph.set(s,edges);remaining.set(s,edges.size);
      if(!edges.size) { values.set(s,{outcome:'L',distance:0});queue.push(s); }
      for(const t of edges.keys()) {
        if(!predecessors.has(t)) predecessors.set(t,[]);
        predecessors.get(t).push(s);
      }
    }
    // FIFO processes all states in nondecreasing distance. The first loss
    // discovered is the shortest win; the last winning successor is the
    // longest forced loss. Unresolved states are exactly the draws.
    for(let i=0;i<queue.length;i++) {
      const t=queue[i], v=values.get(t);
      for(const s of predecessors.get(t)||[]) {
        if(values.has(s)) continue;
        if(v.outcome==='L') {values.set(s,{outcome:'W',distance:v.distance+1});queue.push(s);}
        else {const count=remaining.get(s)-1;remaining.set(s,count);if(!count){values.set(s,{outcome:'L',distance:v.distance+1});queue.push(s);}}
      }
    }
    for(const s of graph.keys()) if(!values.has(s)) values.set(s,{outcome:'D',distance:null});
    return {graph,values};
  }
  function bestMoves(s, solution) {
    const k=key(s), v=solution.values.get(k), desired={W:'L',L:'W',D:'D'}[v.outcome];
    return [...solution.graph.get(k)].filter(([t])=>{const n=solution.values.get(t);return n.outcome===desired && (v.distance===null || n.distance===v.distance-1);});
  }
  function reachable(solution, start=START) {
    const initial=key(start), seen=new Set([initial]), queue=[initial], edges=[];
    for(let i=0;i<queue.length;i++) {
      const from=queue[i];
      for(const to of solution.graph.get(from).keys()) {
        edges.push([from,to]);
        if(!seen.has(to)) {seen.add(to);queue.push(to);}
      }
    }
    return {nodes:queue,edges};
  }
  const api={START,key,fromKey,attack,split,moves,solve,bestMoves,reachable};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.Chopsticks=api;
})(typeof window==='undefined'?globalThis:window);
