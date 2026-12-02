(()=>{
const $=s=>document.querySelector(s),cv=$('#c'),g=cv.getContext('2d'),LEN=6000,HALF=260;
const cx=y=>Math.sin(y/700)*220+Math.sin(y/230)*60;
const EV=[{bg:'#080018',rd:'#16112e',a:'#0ff',b:'#f0f',sc:'#25094f'},{bg:'#3b1d09',rd:'#52402c',a:'#ffb347',b:'#ff4d1a',sc:'#7b4a1c'},{bg:'#00150f',rd:'#07261e',a:'#3f8',b:'#af0',sc:'#05392a'}];
const WC={gun:['#ff0','G'],rocket:['#f84','R'],shock:['#8cf','S'],oil:['#aaa','O'],emp:['#48f','E'],mine:['#f33','M']};
const B=(window.BACKEND_URL||'').replace(/\/$/,'')||'http://localhost:3000';
let sock,view='menu',me=0,names=['',''],map=null,snaps=[],parts=[],shake=0,flash=0,cur={x:0,y:0},keys={},tk={},sent='',ac,eng,muted=false,mstep=0,W=0,H=0,dpr=1,lt=performance.now();
const msg=t=>$('#msg').textContent=t||'';
const show=id=>{document.querySelectorAll('.scr').forEach(e=>e.classList.toggle('on',e.id===id));document.body.classList.toggle('play',!id);view=id||'play'};
const fmt=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
if('ontouchstart' in window||navigator.maxTouchPoints>0)document.body.classList.add('touch');
function rs(){dpr=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr}addEventListener('resize',rs);rs();
$('#name').value=localStorage.nn||'';$('#env').value=localStorage.ev||'0';
$('#name').onchange=()=>localStorage.nn=$('#name').value;$('#env').onchange=()=>localStorage.ev=$('#env').value;
// ---------- audio (procedural) ----------
function au(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();eng=ac.createOscillator();const n=ac.createGain();n.gain.value=0;eng.type='sawtooth';eng.connect(n).connect(ac.destination);eng.start();eng.g=n.gain;setInterval(music,220)}if(ac.state==='suspended')ac.resume()}
function tone(f,d,t='square',v=.1,sl=0){if(!ac||muted)return;const o=ac.createOscillator(),n=ac.createGain(),c=ac.currentTime;o.type=t;o.frequency.setValueAtTime(f,c);if(sl)o.frequency.exponentialRampToValueAtTime(Math.max(20,f+sl),c+d);n.gain.setValueAtTime(v,c);n.gain.exponentialRampToValueAtTime(.001,c+d);o.connect(n).connect(ac.destination);o.start();o.stop(c+d)}
function music(){if(!ac||muted)return;tone([220,262,330,392,330,262][mstep++%6],.18,'triangle',.035);if(mstep%6===0)tone(110,.5,'sine',.06)}
// ---------- network ----------
const sc=document.createElement('script');sc.src=B+'/socket.io/socket.io.js';sc.onload=conn;sc.onerror=()=>msg('Cannot reach game server. Check BACKEND_URL.');document.head.appendChild(sc);
function conn(){
 sock=io(B,{transports:['websocket','polling'],reconnection:true});
 sock.on('connect',()=>{msg('');const r=JSON.parse(sessionStorage.nc||'null');if(r)sock.emit('rejoin',r)});
 sock.on('disconnect',()=>msg('Connection lost. Reconnecting…'));
 sock.on('connect_error',()=>msg('Cannot reach game server…'));
 sock.on('err',m=>msg(m));sock.on('queued',()=>msg('Searching for an opponent…'));
 sock.on('gone',()=>{delete sessionStorage.nc;if(view!=='menu')show('menu')});
 sock.on('joined',d=>{me=d.slot;sessionStorage.nc=JSON.stringify({code:d.code,token:d.token});msg('');if(view==='menu')show('lobby')});
 sock.on('room',room);
 sock.on('init',m=>{map=m;snaps=[];parts=[];sent='';show(null)});
 sock.on('count',n=>{au();const c=$('#count');c.textContent=n||'GO!';c.className='';void c.offsetWidth;c.className='show';tone(n?440:880,.25,'square',.15)});
 sock.on('snap',s=>{s.r=performance.now();snaps.push(s);if(snaps.length>12)snaps.shift();evs(s.ev)});
 sock.on('over',onOver);
}
function room(r){names=r.players.map(p=>p.name);$('#rc').textContent=r.code;
 $('#pls').innerHTML=[0,1].map(i=>{const p=r.players[i];return '<div class="pl"><b>P'+(i+1)+'</b> '+(p?p.name+(i===me?' (you)':'')+' <i class="'+(p.conn?'on':'off')+'">● '+(p.conn?'ONLINE':'OFFLINE')+'</i>'+(p.ready?'<em>READY</em>':''):'<span>waiting for player…</span>')+'</div>'}).join('');
 if(r.state==='lobby'&&view==='over')show('lobby')}
function onOver(r){show('over');const w=r.win===me,h=$('#win');h.textContent=w?'YOU WIN!':'YOU LOSE';h.className=w?'w':'l';
 $('#stats').textContent='Race time: '+fmt(r.time)+'\n\n'+r.st.map((s,i)=>(i===me?'YOU':'RIVAL')+' ('+s.n+')\n  Damage dealt: '+s.dmg+'\n  Total attacks: '+s.atk+'\n  Health left: '+s.hp).join('\n\n');
 [0,4,7,12].forEach((k,i)=>setTimeout(()=>tone(w?440*2**(k/12):200-i*35,.25,'square',.12),i*160))}
const nm=()=>$('#name').value||localStorage.nn||'Racer',env=()=>+$('#env').value;
const A={quick:()=>{au();sock.emit('quick',{name:nm()})},create:()=>{au();sock.emit('create',{name:nm(),env:env()})},join:()=>{au();sock.emit('join',{name:nm(),code:$('#code').value})},
 practice:()=>{au();sock.emit('practice',{name:nm(),env:env()})},settings:()=>show('settings'),how:()=>show('how'),back:()=>show('menu'),ready:()=>{au();sock.emit('ready')},
 leave:()=>{sock.emit('leave');delete sessionStorage.nc;show('menu')},copy:()=>navigator.clipboard&&navigator.clipboard.writeText($('#rc').textContent),
 mute:()=>{muted=!muted;$('#mute').textContent='SOUND: '+(muted?'OFF':'ON')}};
document.body.addEventListener('click',e=>{const a=e.target.dataset.a;if(a&&sock&&A[a])A[a]();else if(a&&!sock)msg('Server not reachable yet…')});
// ---------- input ----------
function push(){const o={up:keys.KeyW||keys.ArrowUp||tk.up,down:keys.KeyS||keys.ArrowDown||tk.down,left:keys.KeyA||keys.ArrowLeft||tk.left,right:keys.KeyD||keys.ArrowRight||tk.right,atk:keys.Space||keys.Enter||tk.atk,nitro:keys.ShiftLeft||keys.ShiftRight||tk.nitro};for(const k in o)o[k]=o[k]?1:0;const s=JSON.stringify(o);if(s!==sent&&view==='play'&&sock){sent=s;sock.emit('input',o)}}
addEventListener('keydown',e=>{if(view==='play'){e.preventDefault();au()}keys[e.code]=1;push()});
addEventListener('keyup',e=>{keys[e.code]=0;push()});addEventListener('blur',()=>{keys={};push()});
document.querySelectorAll('#touch button').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();au();tk[k]=1;push()},off=e=>{e.preventDefault();tk[k]=0;push()};
 b.addEventListener('touchstart',on,{passive:false});b.addEventListener('touchend',off,{passive:false});b.addEventListener('touchcancel',off);b.addEventListener('mousedown',on);b.addEventListener('mouseup',off);b.addEventListener('mouseleave',off)});
// ---------- events / fx ----------
function boom(x,y){for(let i=0;i<34;i++){const a=Math.random()*6.3,s=60+Math.random()*320;parts.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:.4+Math.random()*.6,c:['#fa0','#f50','#ff0','#fff'][i%4]})}}
function evs(a){for(const e of a){const k=e[0];
 if(k==='boom'){boom(e[1],e[2]);tone(90,.5,'sawtooth',.25,-60);if(Math.hypot(e[1]-cur.x,e[2]-cur.y)<420)shake=Math.max(shake,14)}
 else if(k==='hit'){if(e[1]===me){shake=Math.max(shake,16);flash=1}tone(150,.12,'square',.14,-80)}
 else if(k==='pick'){if(e[1]===me)tone(500,.2,'sine',.15,500)}
 else if(k==='shot'){const w=e[2];if(w==='gun')tone(900,.05,'square',.04,-400);else if(w==='rocket')tone(180,.4,'sawtooth',.14,500);else tone(300,.2,'triangle',.1,200)}
 else if(k==='zap'||k==='emp'){tone(700,.4,'sawtooth',.12,-500)}else if(k==='col'){tone(80,.15,'square',.2,-40);shake=Math.max(shake,8)}}}
function sample(){const n=snaps.length;if(!n)return null;const t=performance.now()-80;let i=n-1;while(i>0&&snaps[i-1].r>t)i--;
 const A=snaps[Math.max(0,i-1)],Bn=snaps[i];let f=A===Bn?1:Math.max(0,Math.min(1,(t-A.r)/(Bn.r-A.r)));
 return{...Bn,p:Bn.p.map((q,j)=>{const p=A.p[j];return{...q,x:p.x+(q.x-p.x)*f,y:p.y+(q.y-p.y)*f,a:p.a+(q.a-p.a)*f}})}}
// ---------- drawing ----------
const bar=(x,y,w,h,f,c)=>{g.fillStyle='#0008';g.fillRect(x,y,w,h);g.fillStyle=c;g.fillRect(x,y,w*Math.max(0,Math.min(1,f)),h);g.strokeStyle=c;g.lineWidth=1;g.strokeRect(x,y,w,h)};
const tx=(t,x,y,c='#fff',s=14,al='left')=>{g.fillStyle=c;g.font='bold '+s+'px Orbitron,system-ui';g.textAlign=al;g.fillText(t,x,y)};
function car(p,i){g.save();g.translate(p.x,p.y);g.rotate(p.a);const c=i?'#f0f':'#0ff';
 if(p.b){g.fillStyle='#fb0';g.shadowColor='#f80';g.shadowBlur=22;g.beginPath();g.moveTo(-9,26);g.lineTo(0,56+Math.random()*22);g.lineTo(9,26);g.fill()}
 g.shadowColor=c;g.shadowBlur=14;g.fillStyle=c;g.beginPath();g.moveTo(0,-30);g.lineTo(15,-8);g.lineTo(15,26);g.lineTo(-15,26);g.lineTo(-15,-8);g.closePath();g.fill();
 g.shadowBlur=0;g.fillStyle='#012';g.fillRect(-8,-8,16,14);g.fillStyle='#fff8';g.fillRect(-12,-4,3,10);g.restore();
 if(p.s){g.strokeStyle='#ff0';g.lineWidth=2;g.beginPath();for(let k=0;k<4;k++){g.moveTo(p.x+(Math.random()-.5)*50,p.y+(Math.random()-.5)*50);g.lineTo(p.x+(Math.random()-.5)*50,p.y+(Math.random()-.5)*50)}g.stroke()}
 if(p.e){g.strokeStyle='#48f';g.lineWidth=3;g.beginPath();g.arc(p.x,p.y,40,0,7);g.stroke()}
 tx(names[i]||'',p.x,p.y-42,c,11,'center')}
function draw(){
 const now=performance.now(),dt=Math.min(.05,(now-lt)/1000);lt=now;
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const V=sample();
 if(eng)eng.g.value=(view==='play'&&!muted)?.025:0;
 if(view!=='play'||!V||!map)return;
 const E=EV[map.env],P=V.p[me],O=V.p[1-me];cur=P;if(eng)eng.frequency.value=45+Math.abs(P.v)*.22+(P.b?40:0);
 g.fillStyle=E.bg;g.fillRect(0,0,W,H);
 const sc=Math.min(W,H)/560,ox=shake>0?(Math.random()-.5)*shake:0,oy=shake>0?(Math.random()-.5)*shake:0;shake=Math.max(0,shake-60*dt);flash=Math.max(0,flash-2.5*dt);
 g.save();g.translate(W/2+ox,H*.7+oy);g.scale(sc,sc);g.translate(-P.x,-P.y);
 const y0=Math.floor((P.y-H*.75/sc-60)/110)*110,y1=P.y+H*.4/sc+60;
 for(let y=y0;y<y1;y+=110)for(const sd of[-1,1]){const h=Math.abs(Math.sin(y*12.9+sd*7.7)*43758)%1,x=cx(y)+sd*(HALF+70+h*170),s=24+h*50;
  g.fillStyle=E.sc;g.strokeStyle=E.b;g.lineWidth=2;g.beginPath();
  if(map.env===0)g.rect(x-s/2,y-s,s,s*2);else if(map.env===1){g.moveTo(x-s,y+s/2);g.lineTo(x,y-s);g.lineTo(x+s,y+s/2)}else{g.moveTo(x,y-s);g.lineTo(x+s,y);g.lineTo(x,y+s);g.lineTo(x-s,y)}g.closePath();g.fill();g.stroke()}
 const ys=[];for(let y=Math.floor((P.y-H*.75/sc-60)/40)*40;y<=y1;y+=40)ys.push(y);
 const path=o=>{g.beginPath();ys.forEach((y,i)=>{const x=cx(y)+o;i?g.lineTo(x,y):g.moveTo(x,y)})};
 g.fillStyle=E.rd;g.beginPath();ys.forEach((y,i)=>{const x=cx(y)-HALF;i?g.lineTo(x,y):g.moveTo(x,y)});for(let i=ys.length-1;i>=0;i--)g.lineTo(cx(ys[i])+HALF,ys[i]);g.fill();
 for(const z of map.zones){g.fillStyle='rgba(255,220,0,.2)';for(let yy=z.y;yy>z.y-z.h;yy-=20)if(yy>ys[0]&&yy<y1)g.fillRect(cx(yy)-HALF,yy-20,HALF*2,18)}
 g.lineWidth=7;g.shadowBlur=18;g.shadowColor=E.a;g.strokeStyle=E.a;path(-HALF);g.stroke();g.shadowColor=E.b;g.strokeStyle=E.b;path(HALF);g.stroke();g.shadowBlur=0;
 g.lineWidth=3;g.strokeStyle='#fff3';g.setLineDash([30,30]);path(0);g.stroke();g.setLineDash([]);
 for(let i=0;i<20;i++)for(let r=0;r<2;r++){g.fillStyle=(i+r)%2?'#fff':'#000';g.fillRect(cx(-LEN)-HALF+i*26,-LEN-r*26,26,26)}
 map.bar.forEach((b,i)=>{if(V.bd[i])return;g.fillStyle='#d22';g.shadowColor='#f40';g.shadowBlur=14;g.beginPath();g.arc(b[0],b[1],17,0,7);g.fill();g.shadowBlur=0;tx('!',b[0],b[1]+5,'#fff',14,'center')});
 map.pk.forEach((k,i)=>{const t=V.pk[i];if(!t)return;const c=WC[t];g.shadowColor=c[0];g.shadowBlur=18;g.fillStyle=c[0]+'55';g.strokeStyle=c[0];g.lineWidth=3;g.beginPath();g.arc(k[0],k[1],18+Math.sin(now/200+i)*2,0,7);g.fill();g.stroke();g.shadowBlur=0;tx(c[1],k[0],k[1]+5,'#fff',14,'center')});
 for(const h of V.hz){if(h[1]==='oil'){g.fillStyle='#000c';g.strokeStyle='#8cf6';g.beginPath();g.ellipse(h[2],h[3],55,38,0,0,7);g.fill();g.stroke()}else{g.fillStyle=Math.floor(now/250)%2?'#f33':'#600';g.shadowColor='#f00';g.shadowBlur=10;g.beginPath();g.arc(h[2],h[3],11,0,7);g.fill();g.shadowBlur=0}}
 for(const q of V.pr){if(q[1]==='b'){g.fillStyle='#ff0';g.fillRect(q[2]-2,q[3]-5,4,10)}else{g.fillStyle='#f84';g.shadowColor='#f50';g.shadowBlur=14;g.beginPath();g.arc(q[2],q[3],7,0,7);g.fill();g.shadowBlur=0;parts.push({x:q[2],y:q[3],vx:0,vy:0,l:.3,c:'#fa0'})}}
 V.p.forEach((p,i)=>{if(p.b)parts.push({x:p.x-Math.sin(p.a)*30,y:p.y+Math.cos(p.a)*30,vx:0,vy:0,l:.5,c:'#0ff'})});
 car(O,1-me);car(P,me);
 parts=parts.filter(p=>(p.l-=dt)>0);for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;g.globalAlpha=Math.min(1,p.l*2);g.fillStyle=p.c;g.fillRect(p.x-3,p.y-3,6,6)}g.globalAlpha=1;
 g.restore();
 // HUD
 const bw=Math.min(210,W*.3);
 bar(12,12,bw,14,P.h/100,'#3f8');tx('YOU '+P.h,12,42,'#3f8',11);
 bar(12,48,bw,10,P.n/100,'#fd0');tx('NITRO',12,74,'#fd0',11);
 tx('WEAPON '+P.w.toUpperCase(),12,92,WC[P.w][0],11);bar(12,98,bw,6,1-Math.min(1,P.c/1.6),'#fff');
 bar(W-12-bw,12,bw,14,O.h/100,'#f35');tx('RIVAL '+O.h,W-12,42,'#f35',11,'right');
 tx(Math.round(P.v/3)+' KM/H',W-12,72,'#0ff',18,'right');
 const pw=Math.min(260,W*.25),px=W/2-pw/2;g.fillStyle='#fff3';g.fillRect(px,20,pw,6);
 [[O,me?'#0ff':'#f0f'],[P,me?'#f0f':'#0ff']].forEach(([q,c])=>{g.fillStyle=c;g.beginPath();g.arc(px+pw*Math.max(0,Math.min(1,-q.y/LEN)),23,6,0,7);g.fill()});
 tx(fmt(V.t),W/2,50,'#fff',16,'center');tx('POS '+(O.y<P.y?2:1)+'/2',W/2,70,'#fd0',13,'center');
 const st=P.s?'STUNNED':P.e?'EMP: WEAPONS OFF':P.l?'SLIPPING':'';if(st)tx(st,W/2,H*.3,'#f35',26,'center');
 if(flash>0){g.fillStyle='rgba(255,0,0,'+flash*.3+')';g.fillRect(0,0,W,H)}
}
(function loop(){requestAnimationFrame(loop);draw()})();
})();
