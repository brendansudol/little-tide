import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TAU,MAX_POWER,TOUR_SECONDS,HOME,WIRES,DODGE,TOUR,HENRY,RELAYS,TOWERS,createState,saveProgress,nearby,act,leave,home,jump,catchBall,throwBall,aim,tick,boltPose,playerShotPose,tourPose,flickPose,move,rampHeight,dist} from '../dist/electric/rules.js';
const place=(s,p)=>Object.assign(s,{...p,y:0,vy:0});
const step=(s,seconds,input={x:0,z:0},fps=60)=>{for(let i=0;i<Math.ceil(seconds*fps);i++)tick(s,1/fps,input);};
function walkToward(s,p,dt){const d=dist(s,p),k=d?Math.min(1,d/(8*dt))/d:0;tick(s,dt,{x:(p.x-s.x)*k,z:(p.z-s.z)*k});}
function game(kind){const s=createState();place(s,kind==='wires'?WIRES:DODGE);assert.ok(act(s));assert.equal(s.mode,kind);return s;}
function winWires(s,fps=60){for(let i=0;i<fps*32&&s.mode==='wires';i++)walkToward(s,s.game.wire||WIRES,1/fps);}
test('Home is safe, landmarks start the right activities, and controls respect their modes',()=>{
 const s=createState();step(s,30);assert.equal(s.mode,'explore');assert.equal(s.hits,0);assert.equal(s.power,0);assert.equal(s.lighty.chasing,false);assert.equal(act(s),false);
 for(const [p,kind] of [[WIRES,'wires'],[DODGE,'dodge'],[TOUR,'tour']]){place(s,p);assert.equal(nearby(s).kind,kind);assert.ok(act(s));assert.equal(s.mode,kind);assert.equal(act(s),false);assert.equal(throwBall(s),false);assert.ok(leave(s));assert.equal(s.mode,'explore');assert.ok(s.shield>0);}
});
test('Catch the Wires is winnable by walking to real landing targets at 30, 60 and 120 fps',()=>{
 for(const fps of [30,60,120]){const s=game('wires');winWires(s,fps);assert.equal(s.mode,'explore');assert.equal(s.wires,6);assert.equal(s.power,MAX_POWER);assert.ok(s.badges.wires);assert.equal(s.hits,0);assert.equal(s.bolts.length,0);step(s,3,undefined,fps);assert.equal(s.wires,6);}
});
test('Missed wires never grant power; partial progress is kept when a round times out or is left',()=>{
 const s=game('wires');step(s,31);assert.equal(s.mode,'explore');assert.equal(s.wires,0);assert.equal(s.power,0);assert.equal(s.badges.wires,false);
 const partial=game('wires');for(let i=0;i<600&&partial.wires<2;i++)walkToward(partial,partial.game.wire||WIRES,1/60);assert.equal(partial.wires,2);leave(partial);assert.equal(partial.power,2);assert.equal(partial.game,null);assert.equal(partial.badges.wires,false);
});
test('Eight well-timed catches win Dodge Electro and recharge an empty battery',()=>{
 for(const fps of [30,60,120]){const s=game('dodge');for(let i=0;i<fps*28&&s.mode==='dodge';i++){if(s.bolts.some(b=>b.age>1)&&s.catchCooldown===0)catchBall(s);tick(s,1/fps);}assert.equal(s.mode,'explore');assert.equal(s.catches,8);assert.equal(s.hits,0);assert.equal(s.power,MAX_POWER);assert.ok(s.badges.dodge);}
});
test('Moving away and jumping dodge balls, while an unblocked hit drains ALL power and ends the round',()=>{
 for(const fps of [30,60,120]){const s=game('dodge');for(let i=0;i<fps*28&&s.mode==='dodge';i++){const b=s.bolts[0];walkToward(s,b?{x:DODGE.x+(b.target.x>DODGE.x?-4:4),z:DODGE.z}:s,1/fps);}assert.equal(s.hits,0);assert.ok(s.badges.dodge);assert.equal(s.dodges,8);}
 const hit=game('dodge');hit.power=6;step(hit,3.2);assert.equal(hit.hits,1);assert.equal(hit.power,0);assert.equal(hit.mode,'explore');assert.equal(hit.badges.dodge,false);assert.ok(act(hit));assert.equal(hit.mode,'dodge');assert.equal(hit.power,0);
 const jumper=game('dodge');step(jumper,2.55);assert.ok(jump(jumper));step(jumper,.6);assert.equal(jumper.hits,0);assert.equal(jumper.dodges,1);
});
test('Catch bubble needs timing, cannot be spammed, and a successful catch resolves only once',()=>{
 const s=game('dodge');step(s,1.4);assert.ok(catchBall(s));assert.equal(catchBall(s),false);step(s,1.8);assert.equal(s.hits,1);assert.equal(s.catches,0);
 const caught=game('dodge');step(caught,2.4);assert.ok(catchBall(caught));step(caught,.7);assert.equal(caught.catches,1);assert.equal(caught.power,2);step(caught,.3);assert.equal(caught.catches,1);
});
test('Henry telegraphs a fixed target, can be caught, and drains power on a hit',()=>{
 for(const fps of [30,60,120]){const s=createState();place(s,{x:HENRY.x+5,z:HENRY.z});s.shield=0;s.henry.cooldown=0;s.lighty.stun=100;tick(s,1/fps);assert.equal(s.bolts.length,1);const b=s.bolts[0],target={...b.target};step(s,1,undefined,fps);catchBall(s);step(s,.8,undefined,fps);assert.equal(s.catches,1);assert.equal(s.power,2);assert.equal(s.hits,0);assert.deepEqual(b.target,target);s.henry.cooldown=0;step(s,1.8,undefined,fps);assert.equal(s.power,0);assert.equal(s.hits,1);assert.equal(s.mode,'explore');}
});
test('Thrown balls use power, travel visibly, stun each monster, and cannot be thrown empty',()=>{
 const s=createState();assert.equal(throwBall(s),false);s.power=3;place(s,{x:1,z:1});assert.equal(aim(s).kind,'lighty');assert.ok(throwBall(s));assert.equal(s.power,2);assert.equal(throwBall(s),false);assert.equal(s.lighty.stun,0);step(s,.25);assert.ok(s.shot);step(s,.3);assert.equal(s.shot,null);assert.ok(s.lighty.stun>4);assert.equal(s.lighty.chasing,false);
 place(s,{x:HENRY.x+2,z:HENRY.z+1});s.throwCooldown=0;assert.equal(aim(s).kind,'henry');assert.ok(throwBall(s));step(s,.6);assert.ok(s.henry.stun>4);assert.equal(s.power,1);assert.equal(s.bolts.length,0);
 place(s,HOME);s.throwCooldown=0;s.power=0;assert.equal(throwBall(s),false);assert.equal(s.power,0);
});
test('All three lamps can be powered with aimed throws and award one persistent prize',()=>{
 const s=createState();s.power=6;s.lighty.stun=s.henry.stun=100;
 for(const [i,p] of RELAYS.entries()){place(s,{x:p.x,z:p.z+2});s.throwCooldown=0;assert.equal(aim(s).kind,'relay');assert.ok(throwBall(s));step(s,.55);assert.equal(s.relays[i],true);}
 assert.equal(s.power,3);assert.ok(s.badges.lamps);const restored=createState(saveProgress(s));assert.equal(restored.power,3);assert.deepEqual(restored.relays,[true,true,true]);assert.ok(restored.badges.lamps);assert.deepEqual({x:restored.x,z:restored.z},HOME);
});
test('Lighty chases, catches, and flicks to Spice World only after a continuous flight',()=>{
 for(const fps of [30,60,120]){const s=createState();place(s,{x:1,z:0});s.shield=0;step(s,1.5,undefined,fps);assert.equal(s.mode,'flick');assert.equal(home(s),false);assert.equal(jump(s),false);assert.equal(leave(s),false);assert.equal(s.travelReady,false);const f=s.flight;const start=flickPose({...f,time:0}),end=flickPose({...f,time:3});assert.equal(dist(start,f.start),0);assert.ok(dist(end,{x:58,z:0})<.001);step(s,3.1,undefined,fps);assert.equal(s.travelReady,true);assert.ok(Math.abs(s.y-10)<.001);}
 const safe=createState();place(safe,HOME);Object.assign(safe.lighty,{...HOME});safe.shield=0;step(safe,3);assert.equal(safe.mode,'explore');assert.equal(safe.travelReady,false);place(safe,TOUR);Object.assign(safe.lighty,{...TOUR});step(safe,10);assert.equal(safe.mode,'explore');assert.equal(safe.lighty.chasing,false);
});
test('Tour visits all four sides, follows the ramp, protects the player and awards only a completed lap',()=>{
 for(const fps of [30,60,120]){const s=createState();place(s,TOUR);act(s);for(const t of [7,14,21,28]){const p=tourPose(t);assert.ok(Math.abs(Math.hypot(p.x,p.z)-31)<.001);assert.ok(Math.abs(p.y-rampHeight(p.x,p.z)-.18)<.001);}step(s,TOUR_SECONDS+.1,{x:1,z:1},fps);assert.equal(s.mode,'explore');assert.ok(s.badges.tour);assert.equal(s.hits,0);assert.equal(s.travelReady,false);assert.ok(dist(s,TOUR)<2);}
 const partial=createState();place(partial,TOUR);act(partial);step(partial,12);leave(partial);assert.equal(partial.badges.tour,false);assert.equal(partial.y,0);assert.equal(dist(partial,TOUR),0);
});
test('Floor boundaries and towers collide, and the elevated skyway can be walked from its low entrance',()=>{
 const s=createState();s.shield=1000;move(s,100,100);assert.ok(Math.hypot(s.x,s.z)<=35.001);const p=TOWERS[0];place(s,{x:p.x-4,z:p.z});move(s,8,0);assert.ok(s.x<p.x-p.r-.4);
 place(s,TOUR);for(let i=1;i<=360;i++){const a=i/360*TAU,target={x:31*Math.sin(a),z:31*Math.cos(a)};move(s,target.x-s.x,target.z-s.z);s.y=rampHeight(s.x,s.z);assert.ok(dist(s,target)<.001);}assert.ok(dist(s,TOUR)<.001);
 place(s,{x:28,z:0});move(s,3,0);assert.ok(s.x<29.4,'A tall ramp side cannot teleport you upward');
});
test('Games suspend the chase, home and leaving preserve rewards, and saved power is bounded',()=>{
 const s=game('wires');Object.assign(s.lighty,{...WIRES});step(s,10);assert.equal(s.mode,'wires');assert.equal(s.travelReady,false);s.power=4;s.badges.tour=true;home(s);assert.equal(s.mode,'explore');assert.equal(s.power,4);assert.ok(s.badges.tour);assert.equal(s.bolts.length,0);
 assert.equal(createState({power:99}).power,6);assert.equal(createState({power:-3}).power,0);assert.equal(createState({power:'6'}).power,0);
 const b={age:.65,from:{x:2,y:3,z:4},target:{x:7,y:1,z:8}};assert.equal(dist(boltPose(b),b.from),0);assert.ok(dist(boltPose({...b,age:1.7}),b.target)<.001);const q={age:.5,from:{x:0,y:1,z:0},target:{x:10,z:10}};assert.equal(dist(playerShotPose(q),q.target),0);
});
