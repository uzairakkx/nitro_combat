const C=require('./config'),P=require('./physics');
const W=['gun','rocket','shock','oil','emp','mine'],CD={gun:.12,rocket:1.3,shock:1.6,oil:1,emp:2.2,mine:1};
const R=(a,b)=>a+Math.random()*(b-a),r1=v=>Math.round(v*10)/10,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
class Game{
 constructor(env){Object.assign(this,{env,t:0,n:0,ev:[],over:false,win:-1,bar:[],pk:[],zones:[],haz:[],pr:[],pl:[]});
  for(let y=-600;y>-C.LEN+400;y-=360)this.bar.push({x:r1(P.cx(y)+R(-170,170)),y,dead:false});
  for(let y=-420;y>-C.LEN+400;y-=420)this.pk.push({x:r1(P.cx(y)+R(-190,190)),y,type:this.rw(),t:0,on:true});
  for(let y=-800;y>-C.LEN;y-=1000)this.zones.push({y,h:200});}
 rw(){return W[Math.floor(Math.random()*W.length)]}
 addPlayer(slot,name,bot){this.pl[slot]={slot,name,bot,x:P.cx(60)+(slot?60:-60),y:60,a:0,v:0,hp:100,nitro:100,w:'gun',stun:0,emp:0,slip:0,slow:0,cd:0,t:0,in:{},dmg:0,atk:0,fin:null,boost:false,zone:false}}
 init(){return{env:this.env,bar:this.bar.map(b=>[b.x,b.y]),pk:this.pk.map(k=>[k.x,k.y]),zones:this.zones}}
 hurt(p,d,from=-1){p.hp=Math.max(0,p.hp-d);if(from>=0&&from!==p.slot)this.pl[from].dmg+=d;this.ev.push(['hit',p.slot]);p.v*=.6}
 boom(x,y,own,dmg){this.ev.push(['boom',r1(x),r1(y)]);for(const p of this.pl)if(Math.hypot(p.x-x,p.y-y)<95){this.hurt(p,dmg,own);p.v*=.4;p.stun=Math.max(p.stun,.25)}}
 fire(p){
  if(p.emp>0)return;
  const w=p.w,o=this.pl[1-p.slot],s=Math.sin(p.a),c=-Math.cos(p.a);
  p.cd=CD[w];p.atk++;this.ev.push(['shot',p.slot,w]);
  if(w==='gun'||w==='rocket'){const sp=(w==='gun'?850:600)+Math.max(0,p.v);this.pr.push({id:++this.n,k:w==='gun'?'b':'r',x:p.x+s*30,y:p.y+c*30,vx:s*sp,vy:c*sp,own:p.slot,life:w==='gun'?.9:2.5})}
  else if(w==='shock'){const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy)||1;if(d<520&&(dx*s+dy*c)/d>.85){o.stun=1.4;this.hurt(o,5,p.slot);this.ev.push(['zap',o.slot])}}
  else if(w==='emp'){if(Math.hypot(o.x-p.x,o.y-p.y)<600){o.emp=4;this.ev.push(['emp',o.slot])}}
  else this.haz.push({id:++this.n,k:w,x:r1(p.x-s*55),y:r1(p.y-c*55),own:p.slot,life:w==='oil'?12:25});
  if(w!=='gun')p.w='gun';
 }
 ai(p){const o=this.pl[1-p.slot],i=p.in,ta=cl((P.cx(p.y-260)-p.x)/160,-.7,.7);
  i.up=p.v<330;i.down=false;i.left=p.a>ta+.06;i.right=p.a<ta-.06;
  i.nitro=p.nitro>60&&Math.abs(p.a)<.2&&(p.zone||p.nitro>90);
  const dx=o.x-p.x,dy=o.y-p.y,d=Math.hypot(dx,dy);
  i.atk=(d<650&&Math.abs(dx)<110&&dy<0)||(dy>0&&dy<250&&(p.w==='oil'||p.w==='mine'))||Math.random()<.01}
 end(w){this.over=true;this.win=w}
 update(dt){
  if(this.over)return;this.t+=dt;
  for(const p of this.pl){
   if(p.bot)this.ai(p);
   P.step(p,p.in,dt);
   p.zone=this.zones.some(z=>p.y<z.y&&p.y>z.y-z.h);
   if(p.in.atk&&p.cd<=0&&p.stun<=0)this.fire(p);
   for(const k of['stun','emp','slip','slow','cd'])p[k]=Math.max(0,p[k]-dt);
   for(const k of this.pk)if(k.on&&Math.hypot(k.x-p.x,k.y-p.y)<42){k.on=false;k.t=8;p.w=k.type;this.ev.push(['pick',p.slot])}
   for(const b of this.bar)if(!b.dead&&Math.hypot(b.x-p.x,b.y-p.y)<36){b.dead=true;this.boom(b.x,b.y,-1,18)}
  }
  const[a,b]=this.pl,dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
  if(d<44){const nx=dx/d,ny=dy/d,m=(44-d)/2;a.x-=nx*m;a.y-=ny*m;b.x+=nx*m;b.y+=ny*m;if(Math.abs(a.v-b.v)>80){this.hurt(a,3);this.hurt(b,3);this.ev.push(['col'])}a.v*=.92;b.v*=.92}
  for(const k of this.pk)if(!k.on&&(k.t-=dt)<=0){k.on=true;k.type=this.rw()}
  for(const q of this.pr){
   const o=this.pl[1-q.own];q.life-=dt;
   if(q.k==='r'){const sp=Math.hypot(q.vx,q.vy),h0=Math.atan2(q.vx,-q.vy),th=Math.atan2(o.x-q.x,-(o.y-q.y)),df=((th-h0+Math.PI*3)%(Math.PI*2))-Math.PI,h=h0+cl(df,-1.2*dt,1.2*dt);q.vx=Math.sin(h)*sp;q.vy=-Math.cos(h)*sp}
   q.x+=q.vx*dt;q.y+=q.vy*dt;
   if(Math.hypot(o.x-q.x,o.y-q.y)<30){q.life=0;if(q.k==='b')this.hurt(o,4,q.own);else this.boom(q.x,q.y,q.own,28)}
   else if(q.k==='r')for(const br of this.bar)if(!br.dead&&Math.hypot(br.x-q.x,br.y-q.y)<30){br.dead=true;q.life=0;this.boom(br.x,br.y,q.own,18)}
  }
  this.pr=this.pr.filter(q=>q.life>0);
  for(const h of this.haz){h.life-=dt;for(const p of this.pl)if(p.slot!==h.own&&Math.hypot(p.x-h.x,p.y-h.y)<(h.k==='oil'?55:32)){if(h.k==='oil')p.slip=2;else{h.life=0;this.boom(h.x,h.y,h.own,30)}}}
  this.haz=this.haz.filter(h=>h.life>0);
  if(a.hp<=0||b.hp<=0)this.end(a.hp<=0&&b.hp<=0?(a.y<b.y?0:1):(a.hp<=0?1:0));
  else for(const p of this.pl)if(p.y<=-C.LEN&&!this.over){p.fin=this.t;this.end(p.slot)}
  if(!this.over&&this.t>240)this.end(a.y<b.y?0:1);
 }
 snap(){const e=this.ev;this.ev=[];return{t:+this.t.toFixed(2),p:this.pl.map(p=>({x:r1(p.x),y:r1(p.y),a:+p.a.toFixed(3),v:Math.round(p.v),h:Math.round(p.hp),n:Math.round(p.nitro),w:p.w,s:p.stun>0?1:0,e:p.emp>0?1:0,l:p.slip>0?1:0,b:p.boost?1:0,c:+p.cd.toFixed(2)})),pr:this.pr.map(q=>[q.id,q.k,r1(q.x),r1(q.y)]),hz:this.haz.map(h=>[h.id,h.k,h.x,h.y]),pk:this.pk.map(k=>k.on?k.type:0),bd:this.bar.map(b=>b.dead?1:0),ev:e}}
 result(){return{win:this.win,time:+this.t.toFixed(1),st:this.pl.map(p=>({n:p.name,dmg:Math.round(p.dmg),atk:p.atk,hp:Math.round(p.hp)}))}}
}
module.exports={Game};
