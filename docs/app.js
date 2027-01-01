'use strict';
const E = window.Chopsticks;
const $ = id => document.getElementById(id);
let rules, solution, state, turn, history, stopped, hinted, timer, selected, graphView;
function name(n) { return n === 0 ? ($('mode').value === 'computer' ? 'You' : 'Player 1') : ($('mode').value === 'computer' ? 'Computer' : 'Player 2'); }
function computerTurn() { return $('mode').value === 'computer' && turn === 1; }
function done() { return stopped || state[1] === 0; }
function canPlay() { return !done() && !computerTurn(); }
function node(tag, cls, content) {
  const el = document.createElement(tag); if (cls) el.className = cls;
  if (content !== undefined) el.textContent = content; return el;
}
function player(id, n, best) {
  const el = $(id), own = turn === n, active = !done() && own;
  el.replaceChildren(); el.className = 'player' + (active ? ' active' : '');
  const title = node('div', 'player-title', name(n));
  if (active) title.append(node('span', 'active-label', 'Turn'));
  el.append(title);
  const hands = node('div','hands');
  state.slice(own ? 0 : 2, own ? 2 : 4).forEach((count,index)=>{
    const attack = !own && selected!==null ? E.attack(state,selected,index,rules) : null;
    const enabled = canPlay() && count>0 && (own || !!attack);
    const chosen = own && selected===index;
    const recommended = hinted && canPlay() && (own ?
      [0,1].some(j=>{const a=E.attack(state,index,j,rules);return a && best.has(a.next);}) :
      attack && best.has(attack.next));
    const hand = node('button','hand'+(!count?' dead':'')+(chosen?' selected':'')+(enabled&&!own?' target':'')+(recommended?' hinted':''));
    hand.type='button'; hand.disabled=!enabled;
    hand.setAttribute('aria-label', name(n)+' hand '+(index+1)+': '+count+' fingers'+(chosen?', selected':(!own&&enabled?', tap to attack':'')));
    if(own) hand.setAttribute('aria-pressed',String(chosen));
    const fingers = node('div','fingers'); fingers.setAttribute('aria-hidden','true');
    for(let i=0;i<count;i++) fingers.append(node('span','finger'));
    hand.append(node('strong','',String(count)), fingers, node('small','',!count?'Out':chosen?'Selected':enabled&&!own?'Tap to attack':'Living hand'));
    hand.onclick=()=>{
      if(!canPlay() || !count) return;
      if(own) {selected=selected===index?null:index;render();}
      else if(attack) apply(attack.next,attack.label);
    };
    hands.append(hand);
  });
  el.append(hands);
}
function apply(next, label) {
  if(done() || !solution.graph.get(E.key(state)).has(next)) return;
  history.push({state:state.slice(), turn, label: name(turn) + ': ' + label});
  state = E.fromKey(next); turn = 1-turn; selected=null; hinted=false; render(); schedule();
}
function render() {
  const disabled = !canPlay();
  const best = new Set(hinted && !disabled ? E.bestMoves(state,solution).map(([k])=>k) : []);
  player('opponent',1,best);player('human',0,best);
  $('status').textContent = stopped ? 'Game ended as a draw' : state[1]===0 ? name(1-turn) + (name(1-turn)==='You' ? ' win!' : ' wins!') : computerTurn() ? 'Computer is thinking…' : name(turn)==='You' ? 'Your turn' : name(turn)+'’s turn';
  $('turn-count').textContent = history.length + (history.length===1 ? ' move' : ' moves');
  $('instruction').textContent=disabled?'':selected===null?'Select one of your hands':'Tap an opposing hand';
  $('hint').disabled=disabled; $('draw').disabled=done(); $('undo').disabled=!history.length && !stopped;
  $('moves').replaceChildren(); $('hint-text').textContent='';
  if (!disabled) {
    const split=E.split(state,rules);
    if(split) {
      const button=node('button','move'+(best.has(split.next)?' hinted':''),split.label);
      button.onclick=()=>apply(split.next,split.label); $('moves').append(button);
    }
    if(hinted) {
      const v=solution.values.get(E.key(state));
      const messages={W:'The player to move can force a win in '+v.distance+' half-moves.', L:'The other player can force a win in '+v.distance+' half-moves; highlighted moves delay defeat.', D:'A draw can be guaranteed. Highlighted moves keep that option open.'};
      $('hint-text').textContent=messages[v.outcome] + (v.outcome==='W' ? ' Highlighted moves win fastest.' : '');
      const labels=E.bestMoves(state,solution).flatMap(([,a])=>a);
      $('hint-text').textContent+=' Best: '+labels.join('; ')+'.';
    }
  }
  const log=$('history');log.replaceChildren();
  if(!history.length) log.append(node('li','','No moves yet.'));
  for(const entry of history) log.append(node('li','',entry.label));
  log.scrollTop=log.scrollHeight;
  if(graphView) graphView.setCurrent(E.key(state));
}
function schedule() {
  clearTimeout(timer);
  if(!done() && computerTurn()) timer=setTimeout(()=>{
    const [next,labels]=E.bestMoves(state,solution)[0];apply(next,labels[0]);
  }, 450);
}
function reset() {
  clearTimeout(timer);
  rules={limit:Number($('limit').value), modular:$('attack').value==='modular', splits:$('splits').value};
  solution=E.solve(rules);state=E.START.slice();turn=0;history=[];stopped=false;hinted=false;selected=null;
  $('rule-text').textContent=rules.modular ? 'Add modulo '+rules.limit+'. A result of zero eliminates the hand.' : 'Add the fingers. A sum of '+rules.limit+' or more eliminates the hand.';
  $('split-text').textContent={balanced:'With one living hand, split it into two near-equal positive counts.', even:'With one living hand of even size, split it into two equal positive counts.',none:'Splitting is not allowed.'}[rules.splits];
  if(graphView) graphView.setSolution(solution,rules,E.key(state));
  render();
}
$('new').onclick=reset;
for(const id of ['mode','limit','attack','splits']) $(id).onchange=reset;
$('hint').onclick=()=>{hinted=!hinted;render();};
$('undo').onclick=()=>{
  clearTimeout(timer);
  if(stopped) stopped=false;
  else if(history.length) {
    do {const previous=history.pop();state=previous.state;turn=previous.turn;} while(computerTurn() && history.length);
  }
  selected=null;hinted=false;render();schedule();
};
$('draw').onclick=()=>{clearTimeout(timer);stopped=true;selected=null;hinted=false;render();};
$('graph-open').onclick=()=>{
  $('graph-panel').hidden=false;
  if(!graphView) {graphView=new window.ChopsticksGraph();graphView.setSolution(solution,rules,E.key(state));}
  graphView.fit();
  $('graph-panel').scrollIntoView({block:'start'});
};
$('graph-close').onclick=()=>{$('graph-panel').hidden=true;$('graph-open').focus();};
reset();
