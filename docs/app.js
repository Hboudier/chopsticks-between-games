'use strict';
const E=window.Chopsticks, $=id=>document.getElementById(id);
const screens=['home','setup','arena','graph-panel'];
let screen='home', labReturn='home', game=null, selected=null, hinted=false, timer=null, pending=null, ghost=null, graphView=null;
let soundEnabled=false, hapticEnabled=false, audio=null;
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const mode=()=>game.mode, state=()=>game.state, turn=()=>game.turn;
const name=n=>mode()==='computer'?(n===0?'You':'Computer'):'Player '+(n+1);
const computerTurn=()=>mode()==='computer'&&turn()===1;
const done=()=>game.stopped||state()[1]===0;
const canPlay=()=>screen==='arena'&&!done()&&!computerTurn()&&!pending;
const node=(tag,cls,content)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(content!==undefined)el.textContent=content;return el;};
function getPref(key){try{return localStorage.getItem('chopsticks-'+key)==='true';}catch{return false;}}
function setPref(key,value){try{localStorage.setItem('chopsticks-'+key,String(value));}catch{}}
function audioReady(){
  if(!soundEnabled)return;
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;if(!audio)audio=new Audio();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}
}
function feedback(type){
  if(hapticEnabled&&navigator.vibrate)try{navigator.vibrate(type==='win'?[35,45,50]:type==='split'?22:12);}catch{}
  if(!soundEnabled||!audio||audio.state!=='running')return;
  try{
    // Brief non-musical UI clicks/pops; no background audio.
    const now=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
    osc.type=type==='win'?'triangle':'sine';
    osc.frequency.setValueAtTime(type==='split'?430:type==='win'?600:280,now);
    osc.frequency.exponentialRampToValueAtTime(type==='split'?230:type==='win'?350:120,now+.095);
    gain.gain.setValueAtTime(.065,now);gain.gain.exponentialRampToValueAtTime(.001,now+.12);
    osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+.13);
  }catch{}
}
function soundUI(){ $('sound').textContent=soundEnabled?'Sound on':'Sound off';$('sound').setAttribute('aria-label',soundEnabled?'Sound on':'Sound off');$('sound').setAttribute('aria-pressed',String(soundEnabled));}
function cancelMotion(){
  clearTimeout(timer);timer=null;
  if(pending){clearTimeout(pending.id);pending=null;}
  if(ghost){ghost.remove();ghost=null;}
  $('arena').classList.remove('moving');
}
function show(next){
  cancelMotion();selected=null;hinted=false;
  screen=next;for(const id of screens)$(id).hidden=id!==next;
  $('resume').hidden=!game||done();
  window.scrollTo(0,0);
  if(next==='arena'){render();schedule();}
}
function readRules(prefix=''){return {limit:Number($(prefix+'limit').value),modular:$(prefix+'attack').value==='modular',splits:$(prefix+'splits').value};}
function writeRules(r,prefix=''){ $(prefix+'limit').value=String(r.limit);$(prefix+'attack').value=r.modular?'modular':'overshoot';$(prefix+'splits').value=r.splits; }
function updateSetup(){const cpu=$('mode').value==='computer';$('difficulty-group').hidden=!cpu;$('setup-title').textContent=cpu?'Challenge the computer':'Play a friend';}
function openSetup(m){$('mode').value=m;updateSetup();show('setup');}
function startMatch(){
  audioReady();
  const rules=readRules(), difficulty=document.querySelector('input[name=difficulty]:checked').value;
  game={mode:$('mode').value,difficulty,rules,solution:E.solve(rules),state:E.START.slice(),turn:0,history:[],stopped:false};
  show('arena');
}
function rematch(){
  cancelMotion();
  game={...game,state:E.START.slice(),turn:0,history:[],stopped:false};
  show('arena');
}
function handElement(p,index){return $(p===0?'human':'opponent').querySelector('[data-index="'+index+'"]');}
function player(id,n,best,changed){
  const el=$(id),own=turn()===n,active=!done()&&own;
  const counts=state().slice(own?0:2,own?2:4),skin=n===0?'mint':'peach';
  el.replaceChildren();el.className='player p'+(n+1)+(active?' active':'')+(counts[1]===0?' defeated':'');
  const top=node('div','player-top'),identity=node('div','identity');
  identity.append(node('span','avatar',n===1&&mode()==='computer'?'CPU':'P'+(n+1)),node('strong','player-name',name(n)));
  const lives=node('div','life-pips');lives.setAttribute('aria-label',counts.filter(Boolean).length+' of 2 hands alive');
  counts.forEach(v=>lives.append(node('span',v?'alive':'lost')));
  top.append(identity,active?node('span','turn-tag',computerTurn()?'Thinking…':'TURN'):node('span','spacer-tag'),lives);el.append(top);
  const hands=node('div','hands'),split=own?E.split(state(),game.rules):null;
  counts.forEach((count,index)=>{
    const attack=!own&&selected!==null?E.attack(state(),selected,index,game.rules):null;
    const splitTarget=!!(own&&!count&&selected!==null&&counts[selected]>0&&split);
    const enabled=canPlay()&&((count>0&&own)||!!attack||splitTarget);
    const chosen=own&&selected===index;
    const recommended=hinted&&canPlay()&&(own?(count>0&&([0,1].some(j=>{const a=E.attack(state(),index,j,game.rules);return a&&best.has(a.next);})||split&&best.has(split.next)))||splitTarget&&best.has(split.next):attack&&best.has(attack.next));
    const h=node('button','hand'+(!count?' dead':'')+(chosen?' selected':'')+(enabled&&!own?' target':'')+(enabled&&splitTarget?' split-target':'')+(recommended?' hinted':'')+(changed&&changed[n]&&changed[n].includes(index)?' changed':''));
    h.type='button';h.disabled=!enabled;h.dataset.index=index;
    h.setAttribute('aria-label',name(n)+' hand '+(index+1)+': '+count+' fingers'+(chosen?', selected':splitTarget?', tap to split':!own&&enabled?', tap to attack':''));
    if(own&&count>0)h.setAttribute('aria-pressed',String(chosen));
    const art=node('canvas','hand-art');art.width=240;art.height=240;art.setAttribute('aria-hidden','true');
    window.ChopsticksHands.draw(art,count,skin,index===0);
    const tag=node('span','hand-count',String(count));
    const caption=node('small','hand-caption',splitTarget?'Split here':chosen?'Selected':enabled&&!own?'Tap to attack':!count?'Empty hand':enabled?'Tap to select':'');
    h.append(art,tag,caption);
    h.onclick=()=>{
      if(!canPlay()||!enabled)return;audioReady();
      if(splitTarget)animateMove(split,turn(),selected,turn(),index,'split');
      else if(own&&count){selected=selected===index?null:index;render();}
      else if(attack)animateMove(attack,turn(),selected,1-turn(),index,'attack');
    };
    hands.append(h);
  });el.append(hands);
}
function animateMove(action,from,source,to,target,type){
  if(pending||screen!=='arena'||done()||!game.solution.graph.get(E.key(state())).has(action.next))return;
  const g=game,old=state().slice(),outgoingTurn=turn();
  const start=handElement(from,source),end=handElement(to,target);
  const commit=()=>{
    pending=null; if(ghost){ghost.remove();ghost=null;}$('arena').classList.remove('moving');
    if(game!==g||screen!=='arena')return;
    game.history.push({state:old,turn:outgoingTurn,label:name(outgoingTurn)+': '+action.label});
    game.state=E.fromKey(action.next);game.turn=1-outgoingTurn;selected=null;hinted=false;
    const changed=[[],[]];
    for(let n=0;n<2;n++){
      const before=old.slice(n===outgoingTurn?0:2,n===outgoingTurn?2:4),after=state().slice(n===turn()?0:2,n===turn()?2:4);
      for(let j=0;j<2;j++)if(before[j]!==after[j])changed[n].push(j);
    }
    feedback(done()?'win':type);render(changed);schedule();
  };
  if(reduced()||!start||!end){commit();return;}
  const a=start.getBoundingClientRect(),b=end.getBoundingClientRect(),art=start.querySelector('canvas'),r=art.getBoundingClientRect();
  ghost=node('div','flight');const img=node('canvas');img.width=240;img.height=240;
  img.getContext('2d').drawImage(art,0,0);ghost.append(img);document.body.append(ghost);
  Object.assign(ghost.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',
    '--dx':(b.left+b.width/2-a.left-a.width/2)+'px','--dy':(b.top+b.height/2-a.top-a.height/2)+'px'});
  $('arena').classList.add('moving');$('undo').disabled=false;
  pending={id:setTimeout(commit,240)};
}
function render(changed){
  const disabled=!canPlay(),best=new Set(hinted&&!disabled?E.bestMoves(state(),game.solution).map(([k])=>k):[]);
  player('opponent',1,best,changed);player('human',0,best,changed);
  const winner=1-turn(), finished=done(), message=game.stopped?'Draw!':finished?(winner===0&&mode()==='computer'?'You win!':name(winner)+' wins!'):computerTurn()?'Computer is thinking…':name(turn())==='You'?'Your turn':name(turn())+'’s turn';
  $('status').textContent=message;
  $('turn-count').textContent=game.history.length+(game.history.length===1?' move':' moves');
  $('instruction').textContent=finished?'Match complete':computerTurn()?'Waiting for the computer…':selected===null?'Select one of your hands':E.split(state(),game.rules)?'Attack or tap your empty hand to split':'Tap an opposing hand';
  $('last-action').textContent=game.history.length?game.history[game.history.length-1].label:'VS';
  $('match-rule').textContent=(game.rules.modular?'Mod ':'Limit ')+game.rules.limit+' · '+({balanced:'Balanced',even:'Even',none:'No split'}[game.rules.splits])+(mode()==='computer'?' · '+game.difficulty:'');
  $('hint').disabled=disabled;$('hint').setAttribute('aria-pressed',String(hinted));$('draw').disabled=finished;$('graph-open').disabled=finished;$('undo').disabled=!game.history.length&&!game.stopped;
  $('hint-text').textContent='';
  if(hinted&&!disabled){
    const v=game.solution.values.get(E.key(state()));
    const messages={W:'You can force a win in '+v.distance+' half-moves.',L:'The other player can force a win in '+v.distance+' half-moves.',D:'A draw can be guaranteed.'};
    $('hint-text').textContent=messages[v.outcome]+' Best: '+E.bestMoves(state(),game.solution).flatMap(([,a])=>a).join('; ')+'.';
  }
  $('history').replaceChildren();if(!game.history.length)$('history').append(node('li','','No moves yet.'));
  for(const entry of game.history)$('history').append(node('li','',entry.label));
  $('result').hidden=!finished;
  if(finished){$('result-mark').textContent=game.stopped?'＝':winner===0||mode()==='local'?'★':'✦';$('result-title').textContent=message;$('result-detail').textContent=game.history.length+' moves · '+(game.stopped?'Match ended as a draw.':'Both opposing hands eliminated.');}
}
function schedule(){
  clearTimeout(timer);
  if(screen!=='arena'||done()||!computerTurn())return;
  timer=setTimeout(()=>{
    if(screen!=='arena'||done()||!computerTurn())return;
    const [next,labels]=window.ChopsticksOpponent.chooseMove(state(),game.solution,E,game.difficulty);
    const split=E.split(state(),game.rules);
    if(split&&split.next===next){animateMove(split,turn(),1,turn(),0,'split');return;}
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){
      const a=E.attack(state(),i,j,game.rules);if(a&&a.next===next){animateMove(a,turn(),i,1-turn(),j,'attack');return;}
    }
    // Every solver edge is one of the attacks or the split above.
    throw new Error('Unmatched legal move: '+labels.join(', '));
  },450);
}
function undo(){
  if(!game)return;
  const wasPending=!!pending;cancelMotion();
  if(wasPending&&!computerTurn()){selected=null;hinted=false;render();return;}
  if(game.stopped)game.stopped=false;
  else if(game.history.length){do{const previous=game.history.pop();game.state=previous.state;game.turn=previous.turn;}while(computerTurn()&&game.history.length);}
  selected=null;hinted=false;render();schedule();
}
function sameRules(a,b){return a.limit===b.limit&&a.modular===b.modular&&a.splits===b.splits;}
function rebuildLab(){
  const rules=readRules('lab-'),match=labReturn==='arena'&&game&&sameRules(rules,game.rules);
  const solution=match?game.solution:E.solve(rules),start=E.key(E.START),current=match?E.key(state()):start;
  if(!graphView)graphView=new window.ChopsticksGraph();
  graphView.setSolution(solution,rules,current);
  const v=solution.values.get(start);
  $('lab-result').textContent='Starting position: '+({W:'first player can force a win',L:'second player can force a win',D:'draw under perfect play'}[v.outcome])+'.';
  $('graph-current').textContent=match?'Current position':'Starting position';
  $('lab-match').hidden=labReturn!=='arena'||match;
}
function openLab(from){
  labReturn=from;writeRules(from==='arena'?game.rules:readRules(),'lab-');show('graph-panel');rebuildLab();
}
for(const prefix of ['','lab-'])for(let n=2;n<=10;n++){const opt=node('option','',String(n));opt.value=n;$(prefix+'limit').append(opt);} 
$('limit').value='5';$('lab-limit').value='5';
soundEnabled=getPref('sound');hapticEnabled=getPref('haptics')&&typeof navigator.vibrate==='function';$('haptics').checked=hapticEnabled;
if(typeof navigator.vibrate!=='function'){$('haptics').disabled=true;$('haptic-note').textContent='Not supported on this device';}
soundUI();
$('sound').onclick=()=>{soundEnabled=!soundEnabled;setPref('sound',soundEnabled);soundUI();audioReady();if(soundEnabled)feedback('attack');};
$('haptics').onchange=()=>{hapticEnabled=$('haptics').checked;setPref('haptics',hapticEnabled);};
$('brand').onclick=()=>show('home');$('play-friend').onclick=()=>openSetup('local');$('play-computer').onclick=()=>openSetup('computer');
$('setup-back').onclick=()=>show('home');$('arena-home').onclick=()=>show('home');$('result-home').onclick=()=>show('home');$('resume').onclick=()=>{audioReady();show('arena');};
$('mode').onchange=updateSetup;$('new').onclick=startMatch;$('rematch').onclick=rematch;$('undo').onclick=undo;
$('hint').onclick=()=>{if(canPlay()){hinted=!hinted;render();}};
$('draw').onclick=()=>{if(!game||done()||pending)return;cancelMotion();game.stopped=true;selected=null;hinted=false;render();};
$('open-lab').onclick=()=>openLab('home');$('graph-open').onclick=()=>{if(!pending)openLab('arena');};$('graph-close').onclick=()=>show(labReturn);
for(const id of ['lab-limit','lab-attack','lab-splits'])$(id).onchange=rebuildLab;
$('lab-match').onclick=()=>{writeRules(game.rules,'lab-');rebuildLab();};
window.ChopsticksHands.draw($('hero-one'),2,'mint',true);window.ChopsticksHands.draw($('hero-two'),3,'peach',false);
show('home');
