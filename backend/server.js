const express=require('express'),http=require('http'),{Server}=require('socket.io');
const C=require('./config'),R=require('./roomManager'),{Game}=require('./gameEngine');
const app=express();app.disable('x-powered-by');
app.get('/',(q,s)=>s.json({ok:true,game:'nitro-combat'}));app.get('/health',(q,s)=>s.send('ok'));
const srv=http.createServer(app);
const io=new Server(srv,{cors:{origin:C.ORIGIN==='*'?'*':C.ORIGIN.split(',').map(s=>s.trim()),methods:['GET','POST']},maxHttpBufferSize:2000,pingInterval:10000,pingTimeout:8000});
const send=r=>io.to(r.code).emit('room',R.pub(r));
const nm=v=>String(v||'').replace(/[^\w ]/g,'').trim().slice(0,12)||'Racer',ev=v=>[0,1,2].includes(+v)?+v:0;
let queue=[];
function finish(r){r.state='over';io.to(r.code).emit('over',r.game.result())}
function forfeit(r,i){if(r.state!=='play')return;r.game.end(1-i);finish(r)}
function start(r){
 r.state='count';r.game=new Game(r.env);r.players.forEach((p,i)=>r.game.addPlayer(i,p.name,!!p.bot));
 io.to(r.code).emit('init',r.game.init());io.to(r.code).emit('snap',r.game.snap());
 let n=3;const tk=()=>{if(r.state!=='count')return;io.to(r.code).emit('count',n);if(n--===0)r.state='play';else setTimeout(tk,1000)};tk();
}
function join(s,r,name){
 const p=R.add(r,s,name);if(!p)return s.emit('err','Room is full');
 s.join(r.code);Object.assign(s.data,{code:r.code,slot:r.players.indexOf(p)});
 s.emit('joined',{slot:s.data.slot,code:r.code,token:p.token});send(r);return p;
}
function leave(s){
 const r=R.rooms.get(s.data.code);if(!r)return;const i=s.data.slot,p=r.players[i];s.leave(r.code);s.data={};
 if(!p)return;
 if(r.state==='play'||r.state==='count'){
  if(r.practice){R.rooms.delete(r.code);return}
  p.conn=false;p.sid=null;send(r);
  setTimeout(()=>{if(R.rooms.has(r.code)&&!p.conn)forfeit(r,i)},10000);
 }else{
  r.players.splice(i,1);
  if(r.practice||!r.players.length){R.rooms.delete(r.code);return}
  r.state='lobby';r.players.forEach((q,j)=>{q.ready=false;const t=io.sockets.sockets.get(q.sid);if(t){t.data.slot=j;t.emit('joined',{slot:j,code:r.code,token:q.token})}});send(r);
 }
}
io.on('connection',s=>{
 let n=0,t=Date.now();
 s.use((_,next)=>{if(Date.now()-t>1000){t=Date.now();n=0}if(++n>90)return next(new Error('rate limit'));next()});
 s.on('error',()=>{});
 s.on('create',d=>{if(s.data.code)return;join(s,R.make(ev(d&&d.env)),nm(d&&d.name))});
 s.on('join',d=>{if(s.data.code)return;const r=R.rooms.get(String(d&&d.code||'').toUpperCase().slice(0,6));
  if(!r||r.practice||r.state!=='lobby'||r.players.length>1)return s.emit('err','Room not found or already full');join(s,r,nm(d&&d.name))});
 s.on('quick',d=>{if(s.data.code)return;queue=queue.filter(x=>x.connected&&!x.data.code&&x!==s);const o=queue.shift();
  if(o){const r=R.make(Math.floor(Math.random()*3));join(o,r,o.data.qn);join(s,r,nm(d&&d.name))}else{s.data.qn=nm(d&&d.name);queue.push(s);s.emit('queued')}});
 s.on('practice',d=>{if(s.data.code)return;const r=R.make(ev(d&&d.env),true);const p=join(s,r,nm(d&&d.name));r.players.push({name:'BOT',bot:true,ready:true,conn:true});p.ready=true;start(r)});
 s.on('ready',()=>{const r=R.rooms.get(s.data.code);if(!r)return;
  if(r.state==='over'){r.state='lobby';r.players.forEach(p=>p.ready=!!p.bot)}
  if(r.state!=='lobby')return;r.players[s.data.slot].ready=true;r.last=Date.now();send(r);
  if(r.players.length===2&&r.players.every(p=>p.ready&&p.conn))start(r)});
 s.on('input',d=>{const r=R.rooms.get(s.data.code);if(!r||r.state!=='play'||!d||typeof d!=='object')return;r.last=Date.now();
  r.game.pl[s.data.slot].in={up:!!d.up,down:!!d.down,left:!!d.left,right:!!d.right,atk:!!d.atk,nitro:!!d.nitro}});
 s.on('rejoin',d=>{const r=R.rooms.get(String(d&&d.code||''));const i=r?r.players.findIndex(p=>p.token===(d&&d.token)&&!p.conn):-1;
  if(i<0)return s.emit('gone');const p=r.players[i];p.conn=true;p.sid=s.id;s.join(r.code);Object.assign(s.data,{code:r.code,slot:i});
  s.emit('joined',{slot:i,code:r.code,token:p.token});if(r.game)s.emit('init',r.game.init());send(r)});
 s.on('leave',()=>leave(s));
 s.on('disconnect',()=>leave(s));
});
setInterval(()=>{for(const r of R.rooms.values()){if(r.state!=='play')continue;const g=r.game;g.update(1/C.TICK);io.to(r.code).emit('snap',g.snap());if(g.over)finish(r)}},1000/C.TICK);
srv.listen(C.PORT,()=>console.log('Nitro Combat server on :'+C.PORT));
