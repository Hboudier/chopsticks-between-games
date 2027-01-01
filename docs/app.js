'use strict';
const E = window.Chopsticks;
const $ = id => document.getElementById(id);
let rules, solution, state, turn, history, stopped, hinted, timer;
function name(n) { return n === 0 ? ($('mode').value === 'computer' ? 'You' : 'Player 1') : ($('mode').value === 'computer' ? 'Computer' : 'Player 2'); }
function computerTurn() { return $('mode').value === 'computer' && turn === 1; }
function done() { return stopped || state[1] === 0; }
function node(tag, cls, content) {
  const el = document.createElement(tag); if (cls) el.className = cls;
  if (content !== undefined) el.textContent = content; return el;
}
function player(id, n) {
  const el = $(id), active = !done() && turn === n;
  el.replaceChildren(); el.className = 'player' + (active ? ' active' : '');
  const title = node('div', 'player-title', name(n));
  if (active) title.append(node('span', 'active-label', 'Turn'));
  el.append(title);
  const hands = node('div','hands');
  for (const count of state.slice(turn === n ? 0 : 2, turn === n ? 2 : 4)) {
    const hand = node('div', 'hand' + (!count ? ' dead' : ''));
    const fingers = node('div','fingers'); fingers.setAttribute('aria-hidden','true');
    for(let i=0;i<count;i++) fingers.append(node('span','finger'));
    hand.append(node('strong','',String(count)), fingers, node('small','',count ? 'Living hand' : 'Out'));
    hands.append(hand);
  }
  el.append(hands);
}
function apply(next, label) {
  if(done() || !solution.graph.get(E.key(state)).has(next)) return;
  history.push({state:state.slice(), turn, label: name(turn) + ': ' + label});
  state = E.fromKey(next); turn = 1-turn; hinted=false; render(); schedule();
}
function render() {
  player('opponent',1);player('human',0);
  $('status').textContent = stopped ? 'Game ended as a draw' : state[1]===0 ? name(1-turn) + (name(1-turn)==='You' ? ' win!' : ' wins!') : computerTurn() ? 'Computer is thinking…' : name(turn)==='You' ? 'Your turn' : name(turn)+'’s turn';
  $('turn-count').textContent = history.length + (history.length===1 ? ' move' : ' moves');
  const disabled = done() || computerTurn();
  $('hint').disabled=disabled; $('draw').disabled=done(); $('undo').disabled=!history.length && !stopped;
  const best = new Set(hinted && !disabled ? E.bestMoves(state,solution).map(([k])=>k) : []);
  $('moves').replaceChildren(); $('hint-text').textContent='';
  if (!disabled) {
    for(const [next,labels] of solution.graph.get(E.key(state))) {
      const button=node('button','move'+(best.has(next)?' hinted':''),labels.join(' / '));
      button.onclick=()=>apply(next,labels[0]); $('moves').append(button);
    }
    if(hinted) {
      const v=solution.values.get(E.key(state));
      const messages={W:'You can force a win in '+v.distance+' half-moves.', L:'Your opponent can force a win in '+v.distance+' half-moves; highlighted moves delay defeat.', D:'A draw can be guaranteed. Highlighted moves keep that option open.'};
      $('hint-text').textContent=messages[v.outcome] + (v.outcome==='W' ? ' Highlighted moves win fastest.' : '');
    }
  }
  const log=$('history');log.replaceChildren();
  if(!history.length) log.append(node('li','','No moves yet.'));
  for(const entry of history) log.append(node('li','',entry.label));
  log.scrollTop=log.scrollHeight;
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
  solution=E.solve(rules);state=E.START.slice();turn=0;history=[];stopped=false;hinted=false;
  $('rule-text').textContent=rules.modular ? 'Add modulo '+rules.limit+'. A result of zero eliminates the hand.' : 'Add the fingers. A sum of '+rules.limit+' or more eliminates the hand.';
  $('split-text').textContent={balanced:'With one living hand, split it into two near-equal positive counts.', even:'With one living hand of even size, split it into two equal positive counts.',none:'Splitting is not allowed.'}[rules.splits];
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
  hinted=false;render();schedule();
};
$('draw').onclick=()=>{clearTimeout(timer);stopped=true;hinted=false;render();};
reset();
