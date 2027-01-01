const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../docs/engine.js');

test('overshoot and modulo differ; split rules are distinct', () => {
  const rules = {limit:5, modular:true, splits:'balanced'};
  assert(E.moves([0,3,0,3],rules).has('0,1,0,3'));
  assert(E.moves([0,3,0,3],{...rules,modular:false}).has('0,0,0,3'));
  assert(E.moves([0,3,0,3],rules).has('0,3,1,2'));
  assert(!E.moves([0,3,0,3],{...rules,splits:'even'}).has('0,3,1,2'));
  assert(E.moves([0,4,0,3],{...rules,splits:'even'}).has('0,3,2,2'));
  assert(!E.moves([0,4,0,3],{...rules,splits:'none'}).has('0,3,2,2'));
});

test('known starting outcomes', () => {
  for(const [limit,modular,splits,expected] of [
    [2,true,'balanced','W'],[3,true,'none','L'],[4,true,'even','W'],
    [4,true,'balanced','D'],[5,true,'balanced','D'],[5,false,'balanced','D']
  ]) assert.equal(E.solve({limit,modular,splits}).values.get(E.key(E.START)).outcome,expected);
});

test('complete outcome and distance recurrences for all browser rules', () => {
  for(let limit=2;limit<=10;limit++) for(const modular of [false,true]) for(const splits of ['balanced','even','none']) {
    const solution=E.solve({limit,modular,splits});
    for(const [s,edges] of solution.graph) {
      const v=solution.values.get(s), children=[...edges.keys()].map(k=>solution.values.get(k));
      if(!children.length) {assert.deepEqual(v,{outcome:'L',distance:0});continue;}
      const losses=children.filter(x=>x.outcome==='L');
      if(losses.length) assert.deepEqual(v,{outcome:'W',distance:1+Math.min(...losses.map(x=>x.distance))});
      else if(children.every(x=>x.outcome==='W')) assert.deepEqual(v,{outcome:'L',distance:1+Math.max(...children.map(x=>x.distance))});
      else assert.deepEqual(v,{outcome:'D',distance:null});
      assert(E.bestMoves(E.fromKey(s),solution).length>0);
    }
  }
});

test('hand selections and splits reproduce every legal graph edge', () => {
  for(let limit=2;limit<=10;limit++) for(const modular of [false,true]) for(const splits of ['balanced','even','none']) {
    const rules={limit,modular,splits}, sol=E.solve(rules);
    const reachable=E.reachable(sol), seen=new Set(reachable.nodes);
    assert.equal(seen.size,reachable.nodes.length);
    assert(seen.has(E.key(E.START)));
    assert.equal(reachable.edges.length,new Set(reachable.edges.map(e=>e.join('|'))).size);
    assert.equal(reachable.edges.length,reachable.nodes.reduce((n,k)=>n+sol.graph.get(k).size,0));
    for(const k of reachable.nodes){
      const s=E.fromKey(k), legal=sol.graph.get(k), actions=[];
      for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
        const a=E.attack(s,i,j,rules);
        if(a){assert(s[i]>0 && s[2+j]>0 && s[1] && s[3]);actions.push(a);}
      }
      const split=E.split(s,rules);if(split)actions.push(split);
      assert.deepEqual(new Set(actions.map(a=>a.next)),new Set(legal.keys()));
      for(const a of actions){assert(legal.get(a.next).includes(a.label));assert(seen.has(a.next));}
    }
  }
});

test('all difficulty policies choose legal moves; perfect always preserves exact outcome', () => {
  const {chooseMove}=require('../docs/opponent.js');
  const sol=E.solve({limit:5,modular:true,splits:'balanced'});
  let differing=0;
  for(const [k,edges] of sol.graph){
    const s=E.fromKey(k);
    if(!edges.size){assert.equal(chooseMove(s,sol,E,'perfect'),null);continue;}
    const best=E.bestMoves(s,sol), optimal=new Set(best.map(([next])=>next));
    if(best.length<edges.size)differing++;
    for(const random of [()=>0,()=>.5,()=>.99]){
      for(const difficulty of ['easy','medium','perfect']){
        const [next]=chooseMove(s,sol,E,difficulty,random);
        assert(edges.has(next));
        if(difficulty==='perfect'||difficulty==='medium'&&random()<.65)assert(optimal.has(next));
      }
    }
  }
  assert(differing>0);
});
