/* Canvas graph explorer. Each coordinate is a sorted hand pair; every reachable
   state has one node, and every distinct legal successor has one directed edge. */
(function(root){
  'use strict';
  const E=root.Chopsticks, $=id=>document.getElementById(id);
  const colors={W:'#187b50',L:'#b3483d',D:'#ad761b'};
  const names={W:'Winning',L:'Losing',D:'Draw'};
  const label=k=>{const [a,b,c,d]=E.fromKey(k);return a+','+b+' | '+c+','+d;};
  class Graph {
    constructor(){
      this.canvas=$('graph-canvas');this.ctx=this.canvas.getContext('2d');
      this.pointers=new Map();this.scale=1;this.x=0;this.y=0;this.moved=false;
      $('zoom-in').onclick=()=>this.zoom(1.35);
      $('zoom-out').onclick=()=>this.zoom(1/1.35);
      $('graph-fit').onclick=()=>this.fit();
      $('graph-current').onclick=()=>{this.inspect(this.current,true);};
      $('graph-select').onchange=()=>this.inspect($('graph-select').value,true);
      if(!this.ctx)return;
      this.canvas.addEventListener('pointerdown',e=>this.down(e));
      this.canvas.addEventListener('pointermove',e=>this.move(e));
      this.canvas.addEventListener('pointerup',e=>this.up(e));
      this.canvas.addEventListener('pointercancel',e=>{this.pointers.delete(e.pointerId);this.moved=true;});
      this.canvas.addEventListener('wheel',e=>{e.preventDefault();const p=this.point(e);this.zoom(Math.exp(-e.deltaY*.002),p.x,p.y);},{passive:false});
      this.canvas.addEventListener('keydown',e=>{
        const moves={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50]};
        if(moves[e.key]){e.preventDefault();this.x+=moves[e.key][0];this.y+=moves[e.key][1];this.draw();}
        else if(['+','=','-'].includes(e.key)){e.preventDefault();this.zoom(e.key==='-'?1/1.35:1.35);}
      });
      window.addEventListener('resize',()=>{if(!$('graph-panel').hidden)this.fit();});
    }
    setSolution(solution,rules,current){
      this.solution=solution;this.current=current;
      const reachable=E.reachable(solution);
      this.nodes=reachable.nodes;this.edges=reachable.edges;this.points=new Map();
      const pairs=[];for(let a=0;a<rules.limit;a++)for(let b=a;b<rules.limit;b++)pairs.push(a+','+b);
      const indices=new Map(pairs.map((p,i)=>[p,i]));
      for(const k of this.nodes){
        const s=E.fromKey(k);
        this.points.set(k,{x:indices.get(s.slice(2).join(','))*108,y:indices.get(s.slice(0,2).join(','))*62});
      }
      const xs=[...this.points.values()].map(p=>p.x),ys=[...this.points.values()].map(p=>p.y);
      this.bounds={left:Math.min(...xs)-52,right:Math.max(...xs)+52,top:Math.min(...ys)-34,bottom:Math.max(...ys)+34};
      const counts={W:0,L:0,D:0};for(const k of this.nodes)counts[solution.values.get(k).outcome]++;
      $('graph-stats').textContent=this.nodes.length+' positions · '+this.edges.length+' directed moves · '+counts.W+' W / '+counts.L+' L / '+counts.D+' D';
      const options=document.createDocumentFragment();
      for(const k of this.nodes.slice().sort((a,b)=>{const x=E.fromKey(a),y=E.fromKey(b);for(let i=0;i<4;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;})){
        const opt=document.createElement('option');opt.value=k;opt.textContent=label(k)+' · '+solution.values.get(k).outcome;options.append(opt);
      }
      $('graph-select').replaceChildren(options);
      this.inspect(current,false);this.fit();
    }
    setCurrent(k){
      if(this.current===k)return;
      const follow=this.selected===this.current;
      this.current=k;
      if(follow)this.inspect(k,false);else this.draw();
    }
    inspect(k,center){
      if(!this.points.has(k))return;
      this.selected=k;$('graph-select').value=k;
      const v=this.solution.values.get(k);
      $('graph-outcome').textContent=label(k)+' — '+names[v.outcome]+' for the player to move'+(v.distance===null?'':v.distance===0?' · terminal':' · '+v.distance+' half-moves to finish')+(k===this.current?' · current position':'');
      const list=$('graph-moves');list.replaceChildren();
      for(const [next,labels] of this.solution.graph.get(k)){
        const li=document.createElement('li'),b=document.createElement('button');b.textContent=labels.join(' / ')+' → '+label(next)+' ('+this.solution.values.get(next).outcome+')';
        b.onclick=()=>this.inspect(next,true);li.append(b);list.append(li);
      }
      if(!list.children.length){const li=document.createElement('li');li.textContent='No legal moves — terminal loss.';list.append(li);}
      if(center&&this.ctx&&!$('graph-panel').hidden){
        const p=this.points.get(k);this.scale=Math.max(this.scale,0.8);
        this.x=this.width/2-p.x*this.scale;this.y=this.height/2-p.y*this.scale;
      }
      this.draw();
    }
    fit(){
      if(!this.ctx||!this.bounds||$('graph-panel').hidden)return;
      const r=this.canvas.getBoundingClientRect();this.width=r.width;this.height=r.height;
      if(!this.width||!this.height)return;
      this.dpr=Math.min(window.devicePixelRatio||1,2);
      this.canvas.width=Math.round(this.width*this.dpr);this.canvas.height=Math.round(this.height*this.dpr);
      const b=this.bounds;this.scale=Math.min(1.5,(this.width-24)/(b.right-b.left),(this.height-24)/(b.bottom-b.top));
      this.minimum=this.scale*.5;
      this.x=this.width/2-(b.left+b.right)/2*this.scale;this.y=this.height/2-(b.top+b.bottom)/2*this.scale;
      this.draw();
    }
    zoom(factor,x=this.width/2,y=this.height/2){
      if(!this.ctx||!this.width)return;
      const next=Math.max(this.minimum||.02,Math.min(3,this.scale*factor)),ratio=next/this.scale;
      this.x=x-(x-this.x)*ratio;this.y=y-(y-this.y)*ratio;this.scale=next;this.draw();
    }
    point(e){const r=this.canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
    down(e){
      if(e.button!==0&&e.pointerType==='mouse')return;
      this.canvas.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId,this.point(e));
      if(this.pointers.size===1){this.start=this.point(e);this.moved=false;}else this.moved=true;
    }
    move(e){
      if(!this.pointers.has(e.pointerId))return;
      const previous=this.pointers.get(e.pointerId),p=this.point(e);
      if(this.pointers.size===1){
        if(Math.hypot(p.x-this.start.x,p.y-this.start.y)>5)this.moved=true;
        this.x+=p.x-previous.x;this.y+=p.y-previous.y;this.pointers.set(e.pointerId,p);this.draw();
      }else if(this.pointers.size===2){
        const other=[...this.pointers.entries()].find(([id])=>id!==e.pointerId)[1];
        const oldDistance=Math.hypot(previous.x-other.x,previous.y-other.y),newDistance=Math.hypot(p.x-other.x,p.y-other.y);
        this.x+=(p.x-previous.x)/2;this.y+=(p.y-previous.y)/2;
        this.pointers.set(e.pointerId,p);
        if(oldDistance>0)this.zoom(newDistance/oldDistance,(p.x+other.x)/2,(p.y+other.y)/2);
      }
    }
    up(e){
      if(!this.pointers.has(e.pointerId))return;
      this.pointers.delete(e.pointerId);
      if(this.pointers.size||this.moved)return;
      const p=this.point(e),px=(p.x-this.x)/this.scale,py=(p.y-this.y)/this.scale;
      let nearest=null,distance=Infinity;
      for(const [k,q] of this.points){const d=Math.hypot(px-q.x,py-q.y);if(d<distance){nearest=k;distance=d;}}
      if(nearest&&distance<=Math.max(28,14/this.scale))this.inspect(nearest,false);
    }
    draw(){
      if(!this.ctx||!this.width||!this.points||$('graph-panel').hidden)return;
      const c=this.ctx,s=this.scale; c.setTransform(this.dpr,0,0,this.dpr,0,0);c.clearRect(0,0,this.width,this.height);c.translate(this.x,this.y);c.scale(s,s);
      // Paint all edges, then selected edges on top. Arrowheads at the target
      // boundary remain visible when zoomed in; inspection exposes every label.
      const edge=(from,to,highlight)=>{
        const a=this.points.get(from),b=this.points.get(to);const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
        if(!len)return;
        const ux=dx/len,uy=dy/len;
        const r=Math.min(39/Math.max(Math.abs(ux),.01),17/Math.max(Math.abs(uy),.01),len*.4);
        const sx=a.x+ux*r,sy=a.y+uy*r,ex=b.x-ux*r,ey=b.y-uy*r;
        const bend=Math.min(23,len*.10),mx=(sx+ex)/2-uy*bend,my=(sy+ey)/2+ux*bend;
        c.strokeStyle=highlight?'#173f43':'rgba(65,84,86,.23)';c.lineWidth=(highlight?1.8:0.65)/Math.sqrt(s);
        c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(mx,my,ex,ey);c.stroke();
        const angle=Math.atan2(ey-my,ex-mx),size=highlight?8:5;
        c.fillStyle=c.strokeStyle;c.beginPath();c.moveTo(ex,ey);c.lineTo(ex-size*Math.cos(angle-.45),ey-size*Math.sin(angle-.45));c.lineTo(ex-size*Math.cos(angle+.45),ey-size*Math.sin(angle+.45));c.closePath();c.fill();
      };
      for(const [a,b] of this.edges)edge(a,b,false);
      for(const [a,b] of this.edges)if(a===this.selected||b===this.selected)edge(a,b,true);
      for(const [k,p] of this.points){
        const v=this.solution.values.get(k);
        c.fillStyle=colors[v.outcome];c.fillRect(p.x-39,p.y-17,78,34);
        if(k===this.current||k===this.selected){c.strokeStyle=k===this.current?'#172b35':'#fff';c.lineWidth=3/Math.sqrt(s);c.strokeRect(p.x-41,p.y-19,82,38);}
        if(s>=.26){c.fillStyle='#fff';c.font='bold 11px system-ui, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label(k),p.x,p.y);}
      }
    }
  }
  root.ChopsticksGraph=Graph;
})(window);
