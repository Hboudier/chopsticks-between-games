/* Exact retrograde solver for two-player Chopsticks. No dependencies. */
(function (root) {
  'use strict';
  const START = [1, 1, 1, 1];
  const key = s => s.join(',');
  const fromKey = k => k.split(',').map(Number);
  function moves(s, rules) {
    const [a,b,c,d] = s, own = [a,b], opp = [c,d], options = new Map();
    if (!b || !d) return options;
    function add(next, label) {
      const k = key(next);
      if (!options.has(k)) options.set(k, []);
      if (!options.get(k).includes(label)) options.get(k).push(label);
    }
    for (const x of new Set(own)) {
      if (!x) continue;
      for (let j=0;j<2;j++) {
        const y=opp[j]; if(!y) continue;
        const total=x+y, z=rules.modular ? total%rules.limit : total>=rules.limit ? 0 : total;
        const q=opp.slice();q[j]=z;q.sort((a,b)=>a-b);
        add([...q,...own], `Tap ${x} onto ${y} → ${z}`);
      }
    }
    if (!a && b>=2 && (rules.splits==='balanced' || rules.splits==='even' && b%2===0)) {
      add([...opp,Math.floor(b/2),Math.ceil(b/2)],`Split ${b} → ${Math.floor(b/2)} + ${Math.ceil(b/2)}`);
    }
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
  const api={START,key,fromKey,moves,solve,bestMoves};
  if(typeof module!=='undefined' && module.exports) module.exports=api;
  else root.Chopsticks=api;
})(typeof window==='undefined'?globalThis:window);
