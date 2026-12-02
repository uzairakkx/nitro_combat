const C=require('./config');
const cx=y=>Math.sin(y/700)*220+Math.sin(y/230)*60;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
function step(p,i,dt){
 p.t+=dt;const ok=p.stun<=0;
 const nit=ok&&p.emp<=0&&i.nitro&&p.nitro>2&&p.v>60;
 p.nitro=nit?Math.max(0,p.nitro-30*dt):Math.min(100,p.nitro+(i.nitro?4:12)*dt);
 p.boost=nit;
 const max=(nit?560:360)*(p.slow>0?.6:1)+(p.zone?140:0);
 if(ok&&i.up)p.v+=(nit?450:260)*dt;else if(ok&&i.down)p.v-=(p.v>0?480:160)*dt;
 p.v-=p.v*(ok&&i.up?.3:.9)*dt;
 if(p.v>max)p.v=Math.max(max,p.v-700*dt);
 p.v=Math.max(p.v,-110);
 if(ok){const s=(i.right?1:0)-(i.left?1:0);p.a+=s*(p.slip>0?-1.3:2.1)*dt*cl(p.v/160,-1,1)}
 if(p.slip>0)p.a+=Math.sin(p.t*14)*1.4*dt;
 p.a=cl(p.a,-1.2,1.2);
 p.x+=Math.sin(p.a)*p.v*dt;p.y-=Math.cos(p.a)*p.v*dt;
 const H=C.HALF-24,off=p.x-cx(p.y);
 if(Math.abs(off)>H){p.x=cx(p.y)+Math.sign(off)*H;p.v*=1-2.5*dt;p.a*=1-3*dt}
 p.y=Math.min(p.y,80);
}
module.exports={cx,step};
