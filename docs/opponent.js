/* Difficulty policy: the exact solver itself is independent of difficulty. */
(function(root){
  'use strict';
  function chooseMove(state,solution,E,difficulty,random=Math.random) {
    const all=[...solution.graph.get(E.key(state))];
    if(!all.length)return null;
    const best=E.bestMoves(state,solution);
    const pool=difficulty==='perfect'||difficulty==='medium'&&random()<0.65 ? best : all;
    return pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={chooseMove};
  else root.ChopsticksOpponent={chooseMove};
})(typeof window==='undefined'?globalThis:window);
