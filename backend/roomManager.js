const rooms=new Map(),AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=()=>{let c;do{c=Array.from({length:6},()=>AL[Math.floor(Math.random()*AL.length)]).join('')}while(rooms.has(c));return c};
function make(env,practice){const r={code:code(),env,practice:!!practice,players:[],state:'lobby',game:null,last:Date.now()};rooms.set(r.code,r);return r}
function add(r,s,name){if(r.players.length>=2)return null;const p={sid:s.id,name,ready:false,conn:true,token:Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2)};r.players.push(p);r.last=Date.now();return p}
const pub=r=>({code:r.code,state:r.state,practice:r.practice,players:r.players.map(p=>({name:p.name,ready:!!(p.ready||p.bot),conn:p.conn}))});
function sweep(){const n=Date.now();for(const[c,r]of rooms)if(!r.players.some(p=>p.conn&&!p.bot)||n-r.last>6e5)rooms.delete(c)}
setInterval(sweep,30000).unref();
module.exports={rooms,make,add,pub,sweep};
