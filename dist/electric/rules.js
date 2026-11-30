export const TAU=Math.PI*2, MAX_POWER=6, TOUR_SECONDS=28;
export const HOME={x:0,z:24}, WIRES={x:-14,z:11}, DODGE={x:14,z:-5}, TOUR={x:0,z:31}, HENRY={x:-15,z:-16};
export const RELAYS=[{x:-9,z:-24,name:'Star lamp'},{x:21,z:17,name:'Moon lamp'},{x:12,z:-22,name:'Rainbow lamp'}];
export const TOWERS=[{x:-25,z:-8,r:1.7},{x:26,z:-9,r:1.7},{x:-24,z:14,r:1.7}];
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>a+(b-a)*t;
export function rampHeight(x,z){const r=Math.hypot(x,z);return r>=29.4&&r<=32.6?4*(1-Math.cos(Math.atan2(x,z))):0;}
export function tourPose(time){const a=clamp(time/TOUR_SECONDS,0,1)*TAU;return{x:31*Math.sin(a),z:31*Math.cos(a),y:4*(1-Math.cos(a))+.18,yaw:a+Math.PI/2};}
export function createState(saved={}){return{
 ...HOME,y:0,vy:0,yaw:Math.PI,time:0,mode:'explore',power:Number.isInteger(saved.power)?clamp(saved.power,0,MAX_POWER):0,
 badges:{wires:!!saved.badges?.wires,dodge:!!saved.badges?.dodge,tour:!!saved.badges?.tour,lamps:!!saved.badges?.lamps},
 relays:RELAYS.map((_,i)=>!!saved.relays?.[i]),wires:0,catches:0,dodges:0,hits:0,throws:0,
 lighty:{x:1,y:0,z:-5,yaw:0,stun:0,chasing:false},henry:{...HENRY,cooldown:3,stun:0},
 shield:5,catchTime:0,catchCooldown:0,throwCooldown:0,shot:null,bolts:[],serial:0,game:null,ride:null,flight:null,travelReady:false,event:'',effect:null,
};}
export function saveProgress(s){return{power:s.power,badges:s.badges,relays:s.relays};}
function say(s,text,effect=null){s.event=text;s.effect=effect;}
export function nearby(s){
 if(s.mode!=='explore')return null;
 if(dist(s,TOUR)<3.5)return{kind:'tour',name:'Ride the electric tour',detail:'A full loop above the glowing world'};
 if(dist(s,WIRES)<7.7)return{kind:'wires',name:'Play Catch the Wires',detail:'Run under 6 falling wires to power up'};
 if(dist(s,DODGE)<7.7)return{kind:'dodge',name:'Play Dodge Electro',detail:'Dodge or catch 8 electric balls'};
 return null;
}
export function act(s){
 const near=nearby(s);if(!near)return false;
 s.bolts=[];s.shot=null;s.vy=0;s.catchTime=0;s.lighty.chasing=false;
 if(near.kind==='tour'){s.mode='tour';s.ride={time:0};Object.assign(s,tourPose(0));say(s,'All aboard! The electric skyway goes all the way around.','tour');}
 else{const center=near.kind==='wires'?WIRES:DODGE;Object.assign(s,{...center,y:0,mode:near.kind,shield:0});s.game={time:0,spawnIn:1.3,spawned:0,score:0,missed:0,wire:null};say(s,near.kind==='wires'?'CATCH THE WIRES! Follow each glowing landing circle.':'DODGE ELECTRO! Move away, jump, or tap Catch just before a ball lands.','start');}
 return true;
}
export function leave(s){
 if(!['wires','dodge','tour'].includes(s.mode))return false;
 if(s.mode==='tour')Object.assign(s,{...TOUR,y:0});
 s.mode='explore';s.game=null;s.ride=null;s.bolts=[];s.shot=null;s.shield=5;s.vy=0;s.catchTime=0;say(s,'Take a breather. Your prizes and power are safe.');return true;
}
export function home(s){
 if(s.mode==='flick')return false;
 leave(s);Object.assign(s,{...HOME,y:0,vy:0,yaw:Math.PI,mode:'explore',bolts:[],shot:null,shield:5});say(s,'Home at the safe charging pad. Lighty waits outside.');return true;
}
export function jump(s){if(!['explore','wires','dodge'].includes(s.mode)||s.y>rampHeight(s.x,s.z)+.05)return false;s.vy=9;s.y+=.04;return true;}
export function catchBall(s){
 if(!['explore','dodge'].includes(s.mode)||s.catchCooldown>0)return false;
 s.catchTime=.9;s.catchCooldown=1.35;say(s,'Catch bubble OPEN!','catch-open');return true;
}
export function aim(s){
 if(s.mode!=='explore')return null;
 const targets=[];
 if(s.lighty.stun===0&&dist(s,s.lighty)<17)targets.push({kind:'lighty',...s.lighty});
 if(s.henry.stun===0&&dist(s,HENRY)<19)targets.push({kind:'henry',...HENRY});
 RELAYS.forEach((p,i)=>{if(!s.relays[i]&&dist(s,p)<19)targets.push({kind:'relay',index:i,...p});});
 return targets.sort((a,b)=>dist(s,a)-dist(s,b))[0]||null;
}
export function throwBall(s){
 if(s.mode!=='explore'||s.shot||s.throwCooldown>0)return false;
 if(s.power===0){say(s,'Out of sparks! Catch wires or catch Henry’s ball to power up.');return false;}
 const target=aim(s);if(!target){say(s,'Get closer to a monster or an unlit star lamp.');return false;}
 s.power--;s.throws++;s.throwCooldown=.7;s.yaw=Math.atan2(target.x-s.x,target.z-s.z);s.shot={age:0,from:{x:s.x,y:s.y+1.4,z:s.z},target};say(s,'ZIIIIP!','throw');return true;
}
export function move(s,dx,dz){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));
 for(let i=0;i<steps;i++){
  let x=s.x+dx/steps,z=s.z+dz/steps;const r=Math.hypot(x,z);if(r>35){x*=35/r;z*=35/r;}
  if(TOWERS.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.45))continue;
  const floor=rampHeight(x,z);if(floor>s.y+.65)continue;
  s.x=x;s.z=z;
 }
}
function spawnBolt(s,from,target,source){s.bolts.push({id:++s.serial,age:0,from:{...from,y:3},target:{...target,y:1},source});}
export function boltPose(b){const u=clamp((b.age-.65)/1.05,0,1);return{x:lerp(b.from.x,b.target.x,u),z:lerp(b.from.z,b.target.z,u),y:lerp(b.from.y,b.target.y,u)+Math.sin(u*Math.PI)*2};}
export function playerShotPose(shot){const u=clamp(shot.age/.5,0,1);return{x:lerp(shot.from.x,shot.target.x,u),z:lerp(shot.from.z,shot.target.z,u),y:lerp(shot.from.y,2,u)+Math.sin(u*Math.PI)};}
function finishGame(s,won){
 const kind=s.mode,score=s.game.score;s.mode='explore';s.game=null;s.bolts=[];s.shield=6;s.catchTime=0;
 if(won){s.badges[kind]=true;say(s,kind==='wires'?'WIRE WHIZ! Six wires caught. Your powers are charged!':'ELECTRO CHAMP! Eight balls handled. Brilliant!','win');}
 else say(s,kind==='wires'?`${score} wires caught! Keep that power and try again.`:'POWER OUT! All your sparks are gone. Catch wires to recharge, or try again.','power-out');
}
function tickBolts(s,dt){
 const landed=[];
 for(const b of s.bolts){b.age+=dt;if(b.age<1.7)continue;landed.push(b.id);
  const close=dist(s,b.target)<1.65&&s.y<1.8;
  if(close&&s.catchTime>0){s.catches++;s.power=Math.min(MAX_POWER,s.power+2);s.catchTime=0;if(s.mode==='dodge')s.game.score++;say(s,'GOT IT! Two sparks for your pocket.','catch');}
  else if(close&&s.shield===0){s.hits++;s.power=0;s.shield=2.5;if(s.mode==='dodge'){finishGame(s,false);return;}say(s,'BZZT! Henry drained your powers. Catch wires to recharge!','power-out');}
  else{if(s.mode==='dodge')s.game.score++;s.dodges++;say(s,'WHOOSH! Nice dodge.','dodge');}
 }
 s.bolts=s.bolts.filter(b=>!landed.includes(b.id));
 if(s.mode==='dodge'&&s.game.score>=8)finishGame(s,true);
}
function tickGame(s,dt){
 const g=s.game;g.time+=dt;g.spawnIn-=dt;
 if(s.mode==='wires'){
  if(g.spawnIn<=0&&!g.wire){const a=g.spawned*2.399,r=2.3+(g.spawned%3)*1.1;g.wire={x:WIRES.x+Math.sin(a)*r,z:WIRES.z+Math.cos(a)*r,age:0,id:g.spawned++};g.spawnIn=2.7;say(s,'A wire is falling! Run into its glowing circle.','wire-drop');}
  if(g.wire){g.wire.age+=dt;if(g.wire.age>=2.3){if(dist(s,g.wire)<1.9&&s.y<2){g.score++;s.wires++;s.power=Math.min(MAX_POWER,s.power+1);say(s,`Wire caught! ${g.score} / 6. One more spark!`,'wire');}else{g.missed++;say(s,'That wire bounced away. Follow the next circle!');}g.wire=null;}}
  if(g.score>=6)finishGame(s,true);else if(g.time>=30)finishGame(s,false);
 }else if(g.spawnIn<=0&&g.spawned<8){
  const a=g.spawned*TAU/4;spawnBolt(s,{x:DODGE.x+Math.sin(a)*8,z:DODGE.z+Math.cos(a)*8},{x:s.x,z:s.z},'electro');g.spawned++;g.spawnIn=2.8;say(s,`Ball ${g.spawned} / 8! Dodge the circle or time your catch.`,'aim');
 }
}
function tickShot(s,dt){
 const shot=s.shot;if(!shot)return;shot.age+=dt;
 if(shot.target.kind==='lighty')Object.assign(shot.target,{x:s.lighty.x,z:s.lighty.z});
 if(shot.age<.5)return;
 if(shot.target.kind==='lighty'){s.lighty.stun=4.5;s.lighty.chasing=false;say(s,'Lighty is all tickly! Run while he giggles.','zap');}
 else if(shot.target.kind==='henry'){s.henry.stun=5;s.henry.cooldown=5;s.bolts=s.bolts.filter(b=>b.source!=='henry');say(s,'Henry’s storm cloud is taking a sparkly nap.','zap');}
 else{s.relays[shot.target.index]=true;say(s,`${RELAYS[shot.target.index].name} is glowing!`,'lamp');if(s.relays.every(Boolean)){s.badges.lamps=true;say(s,'ALL THREE LAMPS! The whole island is sparkling!','win');}}
 s.shot=null;
}
export function flickPose(f){const u=clamp(f.time/3,0,1),e=u*u*(3-2*u);return{x:lerp(f.start.x,58,e),z:lerp(f.start.z,0,e),y:lerp(f.start.y,10,e)+Math.sin(u*Math.PI)*24,yaw:u*TAU*2};}
function tickMonsters(s,dt){
 const l=s.lighty,safe=dist(s,HOME)<4.7||dist(s,TOUR)<3.8||rampHeight(s.x,s.z)>1;
 l.chasing=!safe&&l.stun===0;
 if(l.chasing){const d=dist(s,l);if(d>1){const speed=3.7*dt;move(l,(s.x-l.x)/d*speed,(s.z-l.z)/d*speed);}l.yaw=Math.atan2(s.x-l.x,s.z-l.z);
  if(dist(s,l)<1.55&&s.shield===0&&s.y<2.5){s.mode='flick';s.flight={time:0,start:{x:s.x,y:s.y,z:s.z}};s.bolts=[];s.shot=null;say(s,'LIGHTY GOT YOU! Next stop… SPICE WORLD!','flick');return;}
 }
 const h=s.henry;h.cooldown=Math.max(0,h.cooldown-dt);
 if(!safe&&h.stun===0&&h.cooldown===0&&dist(s,HENRY)<18&&s.shield===0){spawnBolt(s,HENRY,s,'henry');h.cooldown=4;say(s,'Henry has a lightning ball! Dodge or tap Catch as it lands.','aim');}
}
export function tick(s,dt,input={x:0,z:0}){
 s.time+=dt;s.event='';s.effect=null;
 for(const key of ['shield','catchTime','catchCooldown','throwCooldown'])s[key]=Math.max(0,s[key]-dt);
 s.lighty.stun=Math.max(0,s.lighty.stun-dt);s.henry.stun=Math.max(0,s.henry.stun-dt);
 if(s.mode==='flick'){s.flight.time+=dt;Object.assign(s,flickPose(s.flight));if(s.flight.time>=3)s.travelReady=true;return;}
 if(s.mode==='tour'){s.ride.time+=dt;Object.assign(s,tourPose(s.ride.time));if(s.ride.time>=TOUR_SECONDS){leave(s);s.badges.tour=true;say(s,'ONE SPARK-TACULAR LAP! You earned the Skyway Star.','win');}return;}
 const amount=Math.hypot(input.x||0,input.z||0);
 if(amount>.01){const k=8*dt/Math.max(1,amount);move(s,(input.x||0)*k,(input.z||0)*k);s.yaw=Math.atan2(input.x||0,input.z||0);}
 if(['wires','dodge'].includes(s.mode)){const c=s.mode==='wires'?WIRES:DODGE,d=dist(s,c);if(d>6.4){s.x=c.x+(s.x-c.x)/d*6.4;s.z=c.z+(s.z-c.z)/d*6.4;}}
 const floor=rampHeight(s.x,s.z);s.y=Math.max(floor,s.y+s.vy*dt);s.vy=s.y>floor?s.vy-18*dt:0;
 if(s.game)tickGame(s,dt);
 tickBolts(s,dt);tickShot(s,dt);
 if(s.mode==='explore')tickMonsters(s,dt);
}
