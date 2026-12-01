import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CatmullRomCurve3,Vector3} from '../dist/vendor/three.module.js';
import {HOLES,MILL,TOWER,GRAMPY_SPEED,TOWER_WALLS,insideTower,blockedByTower,START,tubePoints,createState,tickState,enterHole,canEnter,nextHole} from '../dist/golf/course.js';
const curves=HOLES.map((_,i)=>new CatmullRomCurve3(tubePoints(i).map(p=>new Vector3(...p))));
const sample=(i,t)=>curves[i].getPointAt(t);
function step(s,seconds,input={x:0,z:0},startTime=0){for(let t=0;t<seconds;t+=1/120)tickState(s,1/120,startTime+t,input,sample);}
for(let i=0;i<6;i++){
 const s=createState(),h=HOLES[i],next=HOLES[nextHole(i)];s.x=h.x;s.z=h.z;
 step(s,.02);assert.equal(s.mode,'tube',`Hole ${i+1} must trigger by walking into it`);
 assert.deepEqual([s.ride.from,s.ride.to],[i,nextHole(i)]);
 step(s,2);assert.ok(s.y< -2,'Avatar must descend into the underground tube');
 step(s,3.7);assert.equal(s.mode,'walk');assert.equal(s.rides,1);
 assert.ok(Math.abs(s.x-next.x)<.001&&Math.abs(s.z-(next.z+1.9))<.001,'Avatar must emerge beside the next cup');
 assert.ok(s.visited.has(next.id));step(s,2);assert.equal(s.rides,1,'Landing must not create an automatic ride loop');
 s.x=next.x;s.z=next.z;step(s,.02);assert.equal(s.mode,'tube','Walking back into the next cup must work');
}
const far=createState();assert.equal(canEnter({...far,mode:'flight'},0),false);assert.equal(enterHole({...far,mode:'tube'},0),false);
const mill=createState();mill.x=MILL.x;mill.z=MILL.z;let hitTime=0;
for(;hitTime<7&&mill.mode==='walk';hitTime+=1/120)tickState(mill,1/120,hitTime,{x:0,z:0},sample);
assert.equal(mill.mode,'flight','Standing in the actual club sweep must launch the player');assert.equal(mill.launches,1);
step(mill,1.55,undefined,hitTime);assert.ok(mill.y>11,'Windmill flight should visibly rise above the course');
step(mill,2,undefined,hitTime+1.55);assert.equal(mill.mode,'walk');assert.equal(mill.x,18);assert.equal(mill.z,12);assert.equal(mill.y,.08);assert.equal(mill.launches,1);
step(mill,5);assert.equal(mill.launches,1,'Landing should not accidentally retrigger the windmill');
const edge=createState();step(edge,120,{x:1,z:1});assert.ok((edge.x/29)**2+(edge.z/25)**2<=1.00001,'Walking stays on the island');
const jump=createState();jump.jumpV=5;step(jump,.3);assert.ok(jump.y>.7);step(jump,1.2);assert.equal(jump.y,.08);
assert.deepEqual([createState().x,createState().z],[START.x,START.z]);
console.log('PASS: all 6 automatic tube routes, 6→1 wrap, underground travel, safe exits and re-entry, rotating-club collision, cross-course flight and landing, walking boundary, and jump.');

// Grampy is activated by real walking through the doorway, never a test-only switch.
function enterTower(fps=60,phase=0){
 const s=createState();s.x=MILL.x;s.z=1.1;
 for(let i=0;i<fps*1.1&&s.mode==='walk'&&!s.grampy.active;i++)tickState(s,1/fps,phase+i/fps,{x:0,z:-1},sample);
 return s;
}
function wakeGrampy(fps=60){
 for(let phase=0;phase<2;phase+=.05){const s=enterTower(fps,phase);if(s.grampy.active)return s;}
 assert.fail('The player must be able to time a walk past the clubs');
}
test('Walking past the spinning clubs into the actual doorway wakes one Grampy at different frame rates',()=>{
 for(const fps of [30,60,120]){
  const s=wakeGrampy(fps);assert.equal(s.mode,'walk');assert.ok(insideTower(s));assert.equal(s.grampyWakes,1);assert.ok(s.grampy.active);assert.equal(s.launches,0);
  step(s,4);assert.equal(s.grampyWakes,1,'Staying in the room must not spawn another Grampy');
  let hits=0;for(let phase=0;phase<2;phase+=.1){const failed=enterTower(fps,phase);if(failed.mode==='flight'){hits++;assert.equal(failed.grampy.active,false);assert.equal(failed.grampyWakes,0);}}
  assert.ok(hits>0,'Badly timed attempts must still meet the swinging clubs');
 }
});
test('Tower walls are solid from either side and behind, even when jumping',()=>{
 for(const [x,z,dx,dz] of [[TOWER.x-4,TOWER.z,1,0],[TOWER.x+4,TOWER.z,-1,0],[TOWER.x,TOWER.back-3,0,1]]){
  const s=createState();s.x=x;s.z=z;s.jumpV=5;step(s,1.4,{x:dx,z:dz});assert.ok(!insideTower(s));assert.ok(!blockedByTower(s.x,s.z));assert.equal(s.grampyWakes,0);
 }
});
test('Grampy shuffles slowly out the doorway and around walls to reach a player behind the tower',()=>{
 assert.ok(GRAMPY_SPEED<4.8/6);
 for(const fps of [30,60,120]){
  const s=wakeGrampy(fps);s.x=TOWER.x;s.z=TOWER.back-4;s.grampy.pause=0;
  for(let i=0;i<fps*45;i++){
   const before={x:s.grampy.x,z:s.grampy.z};tickState(s,1/fps,3+i/fps,{x:0,z:0},sample);
   assert.ok(!blockedByTower(s.grampy.x,s.grampy.z),'Grampy must not walk through a wall');
   assert.ok(Math.hypot(s.grampy.x-before.x,s.grampy.z-before.z)<=GRAMPY_SPEED/fps+.00001,'Grampy never teleports or runs');
  }
  assert.ok(s.grampy.tags>0,'Grampy can eventually get around the tower');assert.ok(s.grampy.active);assert.equal(s.mode,'walk');
 }
});
test('Every hole makes Grampy disappear immediately, for walking and action-button entry',()=>{
 for(let i=0;i<6;i++)for(const automatic of [true,false]){
  const s=wakeGrampy();s.x=HOLES[i].x;s.z=HOLES[i].z;s.cooldown=0;
  if(automatic)tickState(s,.02,4,{x:0,z:0},sample);else assert.ok(enterHole(s,i));
  assert.equal(s.mode,'tube');assert.equal(s.grampy.active,false);assert.equal(s.grampyEscapes,1);assert.match(s.event,/Grampy disappeared/);
  step(s,6);assert.equal(s.mode,'walk');assert.equal(s.grampy.active,false);assert.equal(s.grampyEscapes,1);assert.equal(s.grampyWakes,1);
 }
});
test('Grampy stays during club flights and unsuccessful hole entries; a new tower visit can wake him again',()=>{
 const s=wakeGrampy();s.jumpY=1;assert.equal(enterHole(s,0),false);assert.ok(s.grampy.active);s.jumpY=0;s.cooldown=1;assert.equal(enterHole(s,0),false);assert.ok(s.grampy.active);
 s.x=MILL.x;s.z=MILL.z;s.cooldown=0;for(let i=0;i<600&&s.mode==='walk';i++)tickState(s,1/120,3+i/120,{x:0,z:0},sample);assert.equal(s.mode,'flight');assert.ok(s.grampy.active);step(s,3.3);assert.ok(s.grampy.active);
 s.cooldown=0;s.blockedHole=null;enterHole(s,4);step(s,6);assert.equal(s.grampy.active,false);
 s.x=TOWER.x;s.z=TOWER.front-.65;s.cooldown=0;s.blockedHole=null;tickState(s,.01,6,{x:0,z:0},sample);assert.equal(s.grampyWakes,2);assert.ok(s.grampy.active);
});
test('A friendly Grampy tag takes a breather without changing the player’s position or prizes',()=>{
 const s=wakeGrampy();s.x=5;s.z=3;Object.assign(s.grampy,{x:5,z:3.5,pause:0});const before={x:s.x,z:s.z};tickState(s,.02,5,{x:0,z:0},sample);
 assert.equal(s.grampy.tags,1);assert.equal(s.grampy.pause,3);assert.equal(s.mode,'walk');assert.deepEqual({x:s.x,z:s.z},before);assert.ok(s.visited.has(1));
 s.x=8;const gx=s.grampy.x;step(s,2);assert.equal(s.grampy.x,gx);step(s,2);assert.ok(s.grampy.x>gx);assert.ok(s.grampy.active);
});
