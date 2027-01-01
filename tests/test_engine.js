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
