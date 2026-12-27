import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startLoop,traceLoop,setupLoops} from '../dist/pepperoni/noodle-loops.js';
import {startBite,tickBite,GULP_SECONDS,tieNoodle} from '../dist/pepperoni/spaghetti.js';

const guide={x:160,y:240,radius:28,index:1};
function circle(g,turns=1,steps=40,offset=.27){
  return Array.from({length:steps+1},(_,i)=>{
    const a=offset+2*Math.PI*turns*i/steps;
    return [g.x+g.radius*Math.cos(a),g.y+g.radius*Math.sin(a)];
  });
}
function trace(points){
  const stroke=startLoop([guide]);
  for(const p of points){
    const hit=traceLoop(stroke,...p);
    if(hit>=0)return hit;
  }
  return -1;
}

test('finger loops work in either direction from any side, including sparse and lopsided drawings',()=>{
  for(const direction of [-1,1]){
    for(const start of [.1,1.7,3.2,5.9]){
      assert.equal(trace(circle(guide,direction,6,start)),1);
      const oval=circle(guide,direction*.94,60,start).map(([x,y],i)=>
        [Math.round(x+4+Math.sin(i*2)*2),Math.round(240+(y-240)*.68-3)]);
      assert.equal(trace(oval),1);
    }
  }
});

test('no knot for a tap, swipe, shortcut across the center, repeated arc or off-target circle',()=>{
  const half=circle(guide,.5),outAndBack=[...half,...half.toReversed()];
  const line=Array.from({length:60},(_,i)=>[100+i*2,240]);
  for(const path of [
    [[160,240]],[[188,240],[188,240]],line,[...line,...line.toReversed()],
    [...half,half[0]],circle(guide,.8),[...outAndBack,...outAndBack],
    circle({...guide,radius:6},3),circle({...guide,x:200}),circle({...guide,radius:90})
  ])assert.equal(trace(path),-1);
});

test('a loop may start on a tomato and only earns the one it surrounds',()=>{
  const guides=[0,1,2].map(index=>({...guide,index,x:80+index*80}));
  for(const target of guides){
    const stroke=startLoop(guides);
    traceLoop(stroke,target.x,target.y);
    const hits=circle(target).map(p=>traceLoop(stroke,...p)).filter(i=>i!==-1);
    assert.deepEqual([...new Set(hits)],[target.index]);
  }
});

// Exercise the same pointer capture, cancellation and keyboard handlers as
// the game with CSS-pixel samples at phone and desktop scales.
function game(radius){
  const bite=startBite();
  tickBite(bite,GULP_SECONDS);
  const guides=[0,1,2].map(index=>({index,x:(index+1)*radius*2.5,y:230,radius}));
  const targets=guides.map(({x,y,index})=>({
    getBoundingClientRect:()=>({x:x-radius,y:y-radius,width:2*radius}),
    classList:{contains:()=>bite.knots[index]!==null}
  }));
  const panel=new EventTarget();
  panel.querySelector=()=>({setAttribute(){}});
  panel.setPointerCapture=()=>{};
  panel.ownerDocument={defaultView:new EventTarget()};
  const controls=setupLoops(panel,targets,i=>tieNoodle(bite,i),()=>{});
  function send(type,[clientX,clientY],pointerId=4,coalesced=[]){
    const e=Object.assign(new Event(type),{clientX,clientY,pointerId,button:0,isPrimary:true});
    e.getCoalescedEvents=()=>coalesced.map(([x,y])=>({clientX:x,clientY:y}));
    panel.dispatchEvent(e);
  }
  return {bite,guides,controls,send};
}

test('touch input needs a separate loop for every knot and discards cancelled paths',()=>{
  for(const radius of [22,28,50,72]){
    const {bite,guides,send}=game(radius);
    const arc=circle(guides[0],.6);
    send('pointerdown',arc[0]);
    for(const p of arc)send('pointermove',p);
    send('pointercancel',arc.at(-1));
    for(const p of circle(guides[0],1))send('pointermove',p);
    assert.deepEqual(bite.knots,[null,null,null]);
    for(const index of [2,1,0]){
      const points=circle(guides[index],index===1?-1:1);
      send('pointerdown',points[0]);
      for(const p of points.slice(1))send('pointermove',p);
      for(const p of circle(guides[0]))send('pointermove',p);
      send('pointerup',points.at(-1));
      assert.equal(bite.knots.filter(age=>age===0).length,3-index);
    }
    assert.equal(bite.mode,'escape');
  }
});

test('a quick loop starting in the middle can finish in one batch of touch samples',()=>{
  const {bite,guides,send}=game(28);
  const g=guides[1],center=[g.x,g.y];
  const points=circle({...g,radius:38},1.05,30,0);
  send('pointerdown',center);
  send('pointermove',[g.x+8,g.y]);
  send('pointermove',points.at(-1),9,points);
  assert.deepEqual(bite.knots,[null,null,null]);
  send('pointermove',points.at(-1),4,points);
  send('pointerup',points.at(-1));
  assert.deepEqual(bite.knots,[null,0,null]);
});

test('keyboard strokes need a full turn too, with no single-key shortcuts',()=>{
  const {bite,controls}=game(32);
  for(const key of ['1','2','3',' ','ArrowUp','ArrowRight','ArrowUp','ArrowRight'])controls.arrow(key);
  assert.deepEqual(bite.knots,[null,null,null]);
  controls.clear();
  for(let i=0;i<3;i++){
    const cycle=['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];
    if(i===1)cycle.reverse();
    for(const key of cycle.slice(0,4))controls.arrow(key);
    assert.equal(bite.knots[i],null);
    controls.arrow(cycle.at(-1));
    assert.equal(bite.knots[i],0);
  }
  assert.equal(bite.mode,'escape');
});
