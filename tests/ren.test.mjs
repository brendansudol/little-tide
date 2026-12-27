import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createState, tickPlayer, wallState, jump, RADIUS, SIDES} from '../dist/pepperoni/pizza.js';

const still={x:0,z:0};
const tick=(s,input=still,t=0)=>tickPlayer(s,1/60,t,input,[]);
function move(s,input,frames,t=0){
  for(let i=0;i<frames;i++)tick(s,input,t);
}
function place(s,x,z){
  Object.assign(s,{x,z,vx:0,vz:0});
}
function collect(s,i){
  const key=s.keys[i];
  place(s,key.x,key.z);
  tick(s);
  assert.ok(s.events.includes('key'));
}

test('each floating key can be picked up once and stays within reach at the tightest squeeze',()=>{
  const s=createState();
  for(let i=0;i<=28*60;i++){
    const t=i/60;
    tick(s,still,t);
    for(const key of s.keys){
      assert.ok(Math.max(Math.abs(key.x),Math.abs(key.z))<=wallState(t).extent-1.79);
    }
  }
  assert.equal(s.held,0);
  for(let i=0;i<4;i++){
    collect(s,i);
    tick(s);
    assert.equal(s.held,i+1);
    assert.ok(!s.events.includes('key'));
  }
  assert.equal(createState().held,0);
});

test('all four locks stop the player without a key, even when jumping',()=>{
  for(const {axis,sign} of SIDES){
    const s=createState();
    place(s,0,0);
    s[axis]=sign*15;
    jump(s);
    move(s,{...still,[axis]:sign},60);
    assert.equal(s.outside,false);
    assert.equal(s.needsKey,true);
    assert.ok(s[axis]*sign<=16.25);
    assert.ok(!s.open.some(Boolean));
  }
});

test('four keys open four distinct doors and a round trip never spends a second key',()=>{
  const s=createState();
  for(let i=0;i<4;i++)collect(s,i);
  for(const [i,{axis,sign}] of SIDES.entries()){
    place(s,0,0);
    s[axis]=sign*13;
    move(s,{...still,[axis]:sign},120);
    assert.equal(s.outside,true);
    assert.equal(s.open[i],true);
    assert.equal(s.held,3-i);
    assert.ok(s[axis]*sign>17.75);
    assert.ok(Math.hypot(s.x,s.z)<RADIUS);
    move(s,{...still,[axis]:-sign},160);
    assert.equal(s.outside,false);
    assert.equal(s.held,3-i);
    assert.equal(s.open.filter(Boolean).length,i+1);
  }
  assert.ok(s.open.every(Boolean));
  assert.ok(!createState().open.some(Boolean));
});

test('doors stay solid from outside until approached with a key',()=>{
  const s=createState();
  s.outside=true;
  place(s,-20,0);
  move(s,{x:1,z:0},90);
  assert.equal(s.needsKey,true);
  assert.equal(s.x,-17.75);
  assert.equal(s.outside,true);
  s.held=1;
  move(s,{x:1,z:0},60);
  assert.equal(s.outside,false);
  assert.equal(s.open[3],true);
  assert.equal(s.held,0);
});

test('a passing wall cannot take a key, and the solid part of an unlocked wall still bumps',()=>{
  const s=createState();
  collect(s,0);
  place(s,0,12);
  for(let i=0;i<16*60;i++)tick(s,still,i/60);
  assert.equal(s.held,1);
  assert.ok(!s.open.some(Boolean));
  s.open[0]=true;
  place(s,9,16);
  move(s,{x:0,z:1},100);
  assert.ok(s.z<=16.25);
  assert.equal(s.outside,false);
});

test('a moving open doorway passes over a stationary player in both directions',()=>{
  const s=createState();
  s.open[0]=true;
  place(s,0,12);
  let escapes=0;
  for(let i=0;i<28*60;i++){
    tick(s,still,i/60);
    if(s.events.includes('escape'))escapes++;
    assert.equal(s.z,12);
    assert.equal(s.outside,wallState(i/60).extent<12);
  }
  assert.equal(escapes,1);
  assert.equal(s.passage,null);
});

test('Ren chases, tags, dances, leaves the keys alone and gives the player space to run',()=>{
  const s=createState();
  collect(s,0);
  const startDistance=Math.hypot(s.x-s.ren.x,s.z-s.ren.z);
  move(s,still,95);
  assert.ok(Math.hypot(s.x-s.ren.x,s.z-s.ren.z)<startDistance);
  for(let i=0;i<240 && !s.ren.tags;i++)tick(s);
  assert.ok(s.events.includes('tag'));
  assert.equal(s.ren.tags,1);
  assert.equal(s.held,1);
  assert.ok(s.ren.rest>2);
  move(s,still,360);
  assert.equal(s.ren.tags,1);
  assert.ok(Math.hypot(s.x-s.ren.x,s.z-s.ren.z)>2);
  move(s,{x:1,z:0},75);
  move(s,still,360);
  assert.equal(s.ren.tags,2);
});

test('Ren cannot follow or tag a player on the crust, even when the walls change direction',()=>{
  const s=createState();
  s.outside=true;
  place(s,17.8,0);
  s.open[1]=true;
  Object.assign(s.ren,{x:16,z:0,headStart:0});
  for(let i=0;i<56*60;i++){
    const t=i/60;
    tick(s,still,t);
    assert.ok(Math.max(Math.abs(s.ren.x),Math.abs(s.ren.z))<wallState(t).extent);
    assert.equal(s.outside,true);
    assert.equal(s.ren.tags,0);
  }
});
