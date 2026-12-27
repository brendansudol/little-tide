import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createState,tickPlayer} from '../dist/pepperoni/pizza.js';
import {
  startBite,tickBite,tieNoodle,startFlick,freePlayer,savePizza,restorePizza,
  SPICE_URL,GULP_SECONDS,TIE_SECONDS,ESCAPE_SECONDS,FLICK_SECONDS
} from '../dist/pepperoni/spaghetti.js';

function caught(){
  const bite=startBite();
  assert.equal(bite.mode,'gulp');
  assert.equal(tieNoodle(bite,0),false);
  tickBite(bite,GULP_SECONDS);
  assert.equal(bite.mode,'tie');
  assert.equal(bite.remaining,TIE_SECONDS);
  return bite;
}

test('a tag starts the challenge, three different knots release the player with a head start',()=>{
  const s=createState();
  s.ren.x=s.x;
  s.ren.z=s.z-1;
  s.ren.headStart=0;
  s.held=1;
  s.keys[0].taken=true;
  tickPlayer(s,1/60,0,{x:1,z:0},[]);
  assert.ok(s.events.includes('tag'));
  const bite=caught();
  assert.equal(tieNoodle(bite,2),true);
  tickBite(bite,.68);
  assert.equal(tieNoodle(bite,2),false);
  assert.equal(tieNoodle(bite,-1),false);
  assert.equal(tieNoodle(bite,1),true);
  assert.equal(bite.mode,'tie');
  assert.equal(tieNoodle(bite,0),true);
  assert.equal(bite.mode,'escape');
  startFlick(bite);
  tickBite(bite,ESCAPE_SECONDS);
  assert.equal(bite.mode,'free');
  freePlayer(s);
  assert.equal(s.vx,0);
  assert.deepEqual(s.events,[]);
  assert.equal(s.held,1);
  assert.equal(s.ren.rest,5);
  for(let i=0;i<235;i++)tickPlayer(s,1/60,i/60,{x:0,z:0},[]);
  assert.equal(s.ren.tags,1);
});

test('pause freezes the clock and the knot animation and ignores both endings',()=>{
  const bite=caught();
  tieNoodle(bite,0);
  bite.paused=true;
  const paused=structuredClone(bite);
  tickBite(bite,60);
  assert.equal(tieNoodle(bite,1),false);
  startFlick(bite);
  assert.deepEqual(bite,paused);
  bite.paused=false;
  tickBite(bite,1);
  assert.equal(bite.remaining,TIE_SECONDS-1);
  assert.equal(bite.knots[0],1);
});

test('even a last-moment third knot wins and never travels to Spice World',()=>{
  const bite=caught();
  tieNoodle(bite,0);
  tieNoodle(bite,1);
  tickBite(bite,TIE_SECONDS-.001);
  tieNoodle(bite,2);
  tickBite(bite,.05);
  assert.equal(bite.mode,'escape');
  tickBite(bite,10);
  assert.equal(bite.mode,'free');
});

test('timeout and choosing a flick both wait for the whole flight before travelling',()=>{
  for(const fps of [30,60,120]){
    for(const voluntary of [false,true]){
      const bite=caught();
      tieNoodle(bite,1);
      tieNoodle(bite,2);
      if(voluntary)startFlick(bite);
      else {
        for(let i=0;i<TIE_SECONDS*fps-1;i++)tickBite(bite,1/fps);
        assert.equal(bite.mode,'tie');
        tickBite(bite,1/fps+.00001);
      }
      assert.equal(bite.mode,'flick');
      assert.equal(tieNoodle(bite,0),false);
      tickBite(bite,FLICK_SECONDS-.01);
      assert.equal(bite.mode,'flick');
      tickBite(bite,.02);
      assert.equal(bite.mode,'travel');
    }
  }
  const route=new URL(SPICE_URL,'https://example.org/little-tide/pepperoni/');
  assert.equal(route.pathname,'/little-tide/spice/');
  assert.equal(route.searchParams.get('from'),'pepperoni');
});

test('the return trip keeps open doors, available keys and spent keys distinct',()=>{
  const original=createState();
  original.keys[0].taken=original.keys[2].taken=original.keys[3].taken=true;
  original.open[1]=original.open[3]=true;
  original.held=1;
  original.ren.tags=4;
  const s=createState();
  assert.ok(restorePizza(s,JSON.parse(JSON.stringify(savePizza(original)))));
  assert.deepEqual(s.open,[false,true,false,true]);
  assert.deepEqual(s.keys.map(k=>k.taken),[true,false,true,true]);
  assert.equal(s.held,1);
  assert.ok(s.ren.headStart>1);
  assert.equal(s.ren.tags,0);
  assert.equal(s.outside,false);
});

test('invalid saved progress cannot grant free keys or lock out a door',()=>{
  const s=createState();
  for(const bad of [null,{}, {open:[true]}, {open:[true,false,true,false],taken:[true,false,false,false]},
    {open:[false,false,false,false],taken:[true,0,55,false]}]){
    assert.equal(restorePizza(s,bad),false);
    assert.deepEqual(s,createState());
  }
});
