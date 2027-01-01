/* Original hand illustrations, drawn at runtime. No external images.
   Up to five fingers use a stylized anatomical hand; larger mathematical
   counts show five raised fingers plus a clearly labeled extra-finger badge. */
(function(root){
  'use strict';
  const skins={mint:{fill:'#64d6b3',shade:'#269a80',light:'#b8f5de'},peach:{fill:'#ffb38b',shade:'#cf694d',light:'#ffe0be'}};
  function draw(canvas,count,skin='mint',mirror=false){
    const c=canvas.getContext('2d');if(!c)return;
    const w=canvas.width,h=canvas.height; c.clearRect(0,0,w,h);c.save();c.scale(w/120,h/120);
    if(mirror){c.translate(120,0);c.scale(-1,1);}
    const p=skins[skin]||skins.mint;
    const ink='#293642';c.lineWidth=2.8;c.lineJoin='round';c.lineCap='round';
    function path(d,fill,stroke=ink){c.beginPath();d(c);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.stroke();}}
    function pill(x,y,w,h,r,fill){path(g=>{g.moveTo(x+r,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x+r,y+h);g.quadraticCurveTo(x,y+h,x,y+h-r);g.lineTo(x,y+r);g.quadraticCurveTo(x,y,x+r,y);g.closePath()},fill);}
    if(!count){
      c.globalAlpha=.55;c.setLineDash([4,4]);path(g=>{g.arc(60,58,32,0,Math.PI*2)},null,'#9b9d91');c.setLineDash([]);
      path(g=>{g.moveTo(51,49);g.lineTo(69,67);g.moveTo(69,49);g.lineTo(51,67)},null,'#9b9d91');c.restore();return;
    }
    const raised=Math.min(count,5);
    // Cuff, then raised digits (index through little finger), palm, folded digits, thumb.
    pill(42,91,41,20,7,p.shade);path(g=>{g.moveTo(48,103);g.lineTo(76,103)},null,p.light);
    const digits=[{x:33,y:18,h:58},{x:48,y:7,h:67},{x:63,y:13,h:62},{x:78,y:28,h:47}];
    for(let i=0;i<Math.min(raised,4);i++){const d=digits[i];pill(d.x,d.y,16,d.h,8,p.fill);path(g=>{g.moveTo(d.x+5,d.y+7);g.lineTo(d.x+5,d.y+17)},null,p.light);}
    path(g=>{g.moveTo(36,58);g.quadraticCurveTo(32,59,32,70);g.lineTo(34,84);g.quadraticCurveTo(38,97,51,98);g.lineTo(75,98);g.quadraticCurveTo(90,95,93,78);g.lineTo(94,59);g.quadraticCurveTo(86,52,76,53);g.lineTo(47,54);g.quadraticCurveTo(40,54,36,58);g.closePath()},p.fill);
    for(let i=Math.min(raised,4);i<4;i++){const d=digits[i];pill(d.x,53+(i===3?4:0),16,21,7,p.fill);path(g=>{g.moveTo(d.x+4,63+(i===3?4:0));g.lineTo(d.x+11,63+(i===3?4:0))},null,p.shade);}
    if(raised===5){
      path(g=>{g.moveTo(37,84);g.quadraticCurveTo(24,78,16,61);g.quadraticCurveTo(12,52,18,48);g.quadraticCurveTo(24,45,29,53);g.lineTo(43,68);g.quadraticCurveTo(47,76,42,82);g.closePath()},p.fill);
    }else{
      path(g=>{g.moveTo(38,84);g.quadraticCurveTo(27,79,27,70);g.quadraticCurveTo(27,63,34,62);g.quadraticCurveTo(43,62,54,72);g.quadraticCurveTo(60,79,54,84);g.quadraticCurveTo(48,88,41,84);g.closePath()},p.fill);
    }
    path(g=>{g.moveTo(62,88);g.quadraticCurveTo(76,86,81,77)},null,p.shade);
    c.restore();
    // Above five: numeric extension remains explicit, not anatomically misleading.
    if(count>5){c.save();c.scale(w/120,h/120);c.fillStyle='#293642';c.beginPath();c.arc(98,24,17,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.font='bold 14px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('+'+(count-5),98,24);c.restore();}
  }
  root.ChopsticksHands={draw};
})(window);
