import * as THREE from '../vendor/three.module.js';
import {wallState,createState,tickPlayer,jump as jumpPlayer,RADIUS,SIDES} from './pizza.js?v=ren-1';
import {mat,mesh,ball,pizzaToppings,makeWall,makeKid,makeKey,makeBurst} from './pizza-art.js?v=knots-1';
import {makeNoodleShow} from './noodle-show.js?v=knots-1';
import {TIE_SECONDS,SAVE_KEY,SPICE_URL,startBite,tieNoodle,startFlick,tickBite,freePlayer,savePizza,restorePizza} from './spaghetti.js?v=knots-1';
const $=s=>document.querySelector(s),canvas=$('#world');
const scene=new THREE.Scene();scene.background=new THREE.Color('#efa759');scene.fog=new THREE.Fog('#efa759',75,170);
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(error){$('#loading').innerHTML='<p>This pizza world needs WebGL.<br>Try a browser with hardware acceleration enabled.</p>';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
const camera=new THREE.PerspectiveCamera(48,innerWidth/innerHeight,.1,200);
scene.add(new THREE.HemisphereLight('#fff4d8','#a12c24',2));
const sun=new THREE.DirectionalLight('#fff4d5',2.8);sun.position.set(-16,40,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:100});sun.shadow.normalBias=.04;scene.add(sun);
const crust=mat('#de8f35'),toastCrust=mat('#b96528'),dough=mat('#f6c86c'),sauce=mat('#d5351e',{roughness:.23,metalness:.04}),cheese=mat('#ffe093'),herb=mat('#387c37');
let seed=193;const rand=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};const range=(a,b)=>a+rand()*(b-a);
// A complete, thick pizza sits on a broad pizzeria table.
mesh(new THREE.CylinderGeometry(29,29,.5,96),mat('#83a6a0',{metalness:.35}),scene,0,-1.8,0);
mesh(new THREE.CylinderGeometry(RADIUS,RADIUS-.4,1.2,96),dough,scene,0,-.8,0);
mesh(new THREE.CylinderGeometry(25.5,25.5,.16,96),sauce,scene,0,-.11,0);
const rim=mesh(new THREE.TorusGeometry(25.3,1.05,12,96),crust,scene,0,.05,0);rim.rotation.x=Math.PI/2;
for(let i=0;i<66;i++){const a=i/66*Math.PI*2,r=range(24.8,25.8);ball(scene,i%3?dough:toastCrust,Math.cos(a)*r,.55,Math.sin(a)*r,range(.18,.55),.11,range(.15,.35));}
const table=mesh(new THREE.PlaneGeometry(200,200),mat('#df7547'),scene,0,-2.2,0);table.rotation.x=-Math.PI/2;
// Large checkered squares read as a picnic cloth, even at the edge of the pizza.
const tiles=new THREE.InstancedMesh(new THREE.PlaneGeometry(5,5),mat('#f3b977'),400);const matrix=new THREE.Matrix4();let tile=0;
for(let x=-10;x<10;x++)for(let z=-10;z<10;z++)if((x+z)%2===0){matrix.compose(new THREE.Vector3(x*5,-2.18,z*5),new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,0)),new THREE.Vector3(1,1,1));tiles.setMatrixAt(tile++,matrix);}tiles.count=tile;scene.add(tiles);
const toppings=[];
for(let i=0;i<88;i++){
  const a=i*2.39996,r=Math.sqrt((i+1)/89)*23,x=Math.cos(a)*r,z=Math.sin(a)*r,size=range(.8,1.4);
  toppings.push({x,z,r:size});
}
pizzaToppings(scene,toppings);
// Small cheese islands and basil leaves sit between the many pepperonis.
for(let i=0;i<37;i++){const a=range(0,7),r=range(2,23),x=Math.cos(a)*r,z=Math.sin(a)*r;if(toppings.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+1))continue;ball(scene,cheese,x,.005,z,range(.4,1.1),.05,range(.3,.8));}
for(let i=0;i<20;i++){const a=range(0,7),r=range(7,23),leaf=ball(scene,herb,Math.cos(a)*r,.13,Math.sin(a)*r,.18,.055,.48);leaf.rotation.y=a;}
const state=createState();
const walls=SIDES.map((_,i)=>makeWall(scene,i));
const pickups=state.keys.map((_,i)=>makeKey(scene,i));
const boy=makeKid(scene,false),ren=makeKid(scene,true),burst=makeBurst(scene);
const nameTag=$('#ren-label'),tagPoint=new THREE.Vector3();
const defaultDistance=(extent=17)=>{
  const full=camera.aspect<.8?42:37;
  return full-(17-extent)*.86;
};
const keys=new Set(),pointers=new Map();
let yaw=0,pitch=.72,autoFrame=true,distance=defaultDistance(),drag=false,lastX=0,lastY=0,pinchDistance=0,joy={x:0,y:0},touchId=null;
let started=false,time=0,motion=0,uiTick=1,noticeUntil=3,grip=false,boyAngle=0;
function jump(){if(bite)return;started=true;jumpPlayer(state);}
function clearControls(){keys.clear();joy={x:0,y:0};drag=false;pointers.clear();touchId=null;$('#stick').style.transform='none';}
addEventListener('keydown',e=>{if($('#help-dialog').open||e.target.closest('summary,nav,a')||(e.code==='Space' && e.target.closest('button')))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.code==='Space'&&!e.repeat)jump();});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',clearControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls();});
canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const p=[...pointers.values()];pinchDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);autoFrame=false;distance=THREE.MathUtils.clamp(distance-(d-pinchDistance)*.055,18,64);pinchDistance=d;}else{yaw-=(e.clientX-lastX)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastY)*.003,.32,1.13);}lastX=e.clientX;lastY=e.clientY;});function releasePointer(e){pointers.delete(e.pointerId);const p=[...pointers.values()][0];drag=!!p;if(p){lastX=p.x;lastY=p.y;}}canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);canvas.addEventListener('wheel',e=>{e.preventDefault();autoFrame=false;distance=THREE.MathUtils.clamp(distance+e.deltaY*.02,18,64);},{passive:false});
$('#interact').onclick=$('#jump').onclick=jump;$('#reset-camera').onclick=()=>{yaw=0;pitch=.72;autoFrame=true;distance=defaultDistance(wallState(time).extent);};$('#help').onclick=()=>{clearControls();$('#help-dialog').showModal();};$('#close-help').onclick=$('#back').onclick=()=>$('#help-dialog').close();$('#help-dialog').addEventListener('click',e=>{if(e.target===$('#help-dialog'))$('#help-dialog').close();});
const joystick=$('#joystick');function moveJoy(e){const b=joystick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,l=Math.max(32,Math.hypot(x,y));joy={x:x/l,y:y/l};$('#stick').style.transform=`translate(${joy.x*29}px,${joy.y*29}px)`;}joystick.addEventListener('pointerdown',e=>{touchId=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoy(e);});joystick.addEventListener('pointermove',e=>{if(touchId===e.pointerId)moveJoy(e);});function resetJoy(){touchId=null;joy={x:0,y:0};$('#stick').style.transform='none';}joystick.addEventListener('pointerup',resetJoy);joystick.addEventListener('pointercancel',resetJoy);
const target=new THREE.Vector3(0,.7,4),desired=new THREE.Vector3(),clock=new THREE.Clock();
const map=$('#map'),ctx=map.getContext('2d');
function drawMap(extent){
  function dot(x,z,r,color,outline=false){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(110+x*3.6,110+z*3.6,r,0,Math.PI*2);ctx.fill();
    if(outline){ctx.lineWidth=2.5;ctx.strokeStyle='#fffddc';ctx.stroke();}
  }
  ctx.clearRect(0,0,220,220);
  ctx.save();
  ctx.translate(110,110);ctx.rotate(yaw);ctx.translate(-110,-110);
  dot(0,0,106,'#e5a448');
  dot(0,0,95,'#d94624');
  for(const p of toppings)dot(p.x,p.z,p.r*3.6,'#852b20');
  const r=extent*3.6;
  ctx.strokeStyle='#ffe8b0';ctx.lineWidth=5;
  ctx.strokeRect(110-r,110-r,2*r,2*r);
  SIDES.forEach(({axis,sign},i)=>{
    const x=axis==='x'?sign*r:0,y=axis==='z'?sign*r:0;
    ctx.fillStyle=state.open[i]?'#72f2bb':'#392537';
    ctx.fillRect(110+x-(x?4:9),110+y-(y?4:9),x?8:18,y?8:18);
  });
  for(const k of state.keys)if(!k.taken)dot(k.x,k.z,5.8,'#ffcd0b',true);
  dot(state.ren.x,state.ren.z,7,'#2149f4',true);
  dot(state.x,state.z,7,'#23d1b6',true);
  ctx.restore();
}

const toast=$('#toast');
const showText=(node,text)=>{if(node.textContent!==String(text))node.textContent=text;};
function tell(message,duration=2.3){
  showText(toast,message);
  toast.classList.add('show');
  noticeUntil=time+duration;
}
const bitePanel=$('#noodle-game'),targets=[...document.querySelectorAll('#noodles button')];
const pauseButton=$('#pause-bite');
let bite=null,show=null,leaving=false,swipe=null;

function beginBite(){
  clearControls();
  bite=startBite();
  show??=makeNoodleShow(targets);
  document.body.classList.add('in-bite');
  bitePanel.hidden=false;
  refreshBite();
}

function refreshBite(){
  const tying=bite.mode==='tie',playing=tying && !bite.paused;
  const left=bite.knots.filter(age=>age===null).length;
  const title=bite.paused?'Paused':tying?'Tie '+left+' '+(left===1?'knot':'knots')+' to escape!':
    bite.mode==='gulp'?'Ren’s got you!':bite.mode==='escape'?'You tied Ren in knots!':'Flying to Spice World!';
  showText($('#bite-title'),title);
  const hint=document.body.classList.contains('compact-hud')?'Tap or swipe across the spaghetti':'Tap the spaghetti or press 1, 2, 3';
  showText($('#bite-hint'),bite.paused?'Tap ▶ to keep playing':tying?hint:
    bite.mode==='gulp'?'Look for the spaghetti!':bite.mode==='escape'?'Back to the pizza!':'Ren’s big pepperoni flick!');
  $('#bite-timer').hidden=pauseButton.hidden=!tying;
  $('#take-flick').hidden=$('#noodles').hidden=!playing;
  pauseButton.setAttribute('aria-label',bite.paused?'Resume':'Pause');
  showText(pauseButton,bite.paused?'▶':'Ⅱ');
  targets.forEach((button,i)=>{
    const tied=bite.knots[i]!==null;
    showText(button,tied?'✓':i+1);
    button.setAttribute('aria-pressed',String(tied));
  });
}

function pauseBite(){
  if(bite?.mode!=='tie')return;
  bite.paused=!bite.paused;
  swipe=null;
  refreshBite();
}
function tie(index){
  if(bite && tieNoodle(bite,index))refreshBite();
}
pauseButton.onclick=pauseBite;
$('#take-flick').onclick=()=>{startFlick(bite);refreshBite();};
targets.forEach((button,i)=>{
  button.onclick=()=>tie(i);
  button.onpointerdown=e=>{
    swipe=e.pointerId;
    tie(i);
  };
});
bitePanel.addEventListener('pointermove',e=>{
  if(e.pointerId!==swipe)return;
  const i=targets.indexOf(document.elementFromPoint(e.clientX,e.clientY));
  if(i!==-1)tie(i);
});
for(const event of ['pointerup','pointercancel']){
  bitePanel.addEventListener(event,()=>{swipe=null;});
}
addEventListener('keydown',event=>{
  if(!bite)return;
  event.stopImmediatePropagation();
  if(event.repeat)return;
  if(event.key==='Escape')pauseBite();
  if(['1','2','3'].includes(event.key))tie(Number(event.key)-1);
  if(event.code==='Space'){
    event.preventDefault();
    if(bite.paused)pauseBite();
    else tie(bite.knots.indexOf(null));
  }
},true);

function returnToPizza(){
  bite=null;
  swipe=null;
  leaving=false;
  clearControls();
  freePlayer(state);
  document.body.classList.remove('in-bite');
  bitePanel.hidden=true;
  burst.pop(state.x,state.z,true);
  tell(state.held?'You escaped! Run for a door.':'You escaped! Quick, run!',3);
}
function runBite(dt){
  const mode=bite.mode;
  if(bite.paused)dt=0;
  tickBite(bite,dt);
  if(bite.mode==='free'){
    returnToPizza();
    return;
  }
  if(bite.mode==='travel'){
    if(!leaving){
      leaving=true;
      try{sessionStorage.setItem(SAVE_KEY,JSON.stringify(savePizza(state)));}catch{}
      location.assign(new URL(SPICE_URL,location.href).href);
    }
    return;
  }
  if(bite.mode!==mode)refreshBite();
  $('#time-left').style.transform='scaleX('+bite.remaining/TIE_SECONDS+')';
  bitePanel.classList.toggle('urgent',bite.remaining<4);
  show.render(renderer,bite,motion,dt);
}

// Browser Back can revive the actual flight frame from the page cache.
addEventListener('pageshow',e=>{
  if(e.persisted && leaving){
    returnToPizza();
    tell('Back on the pizza!');
  }
});
const arrival=new URL(location.href);
if(arrival.searchParams.get('from')==='spice'){
  try{
    const saved=JSON.parse(sessionStorage.getItem(SAVE_KEY));
    if(restorePizza(state,saved))tell('Back from Spice World!',4);
  }catch{}
  arrival.searchParams.delete('from');
  history.replaceState(null,'',arrival.pathname+arrival.search+arrival.hash);
}

function playEvents(){
  if(!state.events.length)return;
  const opened=state.open.filter(Boolean).length;
  for(const event of state.events){
    if(event==='tag'){beginBite();return;}
    if(event==='key')tell('Pepperoni key! Head for a lock.');
    if(event==='unlock')tell(opened===4?'All four doors are open!':'Click! The door is open.');
    if(event==='escape' && opened!==4)tell('Made it! Ren stays inside.');
  }
  burst.pop(state.x,state.z,opened===4 && state.events.includes('unlock'));
  uiTick=1;
}
function updateUI(wall){
  showText($('#key-count'),state.held);
  showText($('#door-count'),state.open.filter(Boolean).length);
  showText($('#wall-label'),state.outside?'Safe on the crust':wall.label);
  $('#squeeze-fill').style.width=((17-wall.extent)/12*100)+'%';
  showText($('#zone'),grip?'Pepperoni slices help you slow down':'Watch out for slippery sauce');
  if(time>=noticeUntil){
    if(state.needsKey)tell('Locked! Find a pepperoni key.',.2);
    else if(state.outside && !state.held && state.keys.some(k=>!k.taken))tell('Head back inside for more keys.',.2);
    else toast.classList.remove('show');
  }
  drawMap(wall.extent);
}
function updateScene(dt,wall){
  const speed=Math.hypot(state.vx,state.vz),r=state.ren;
  if(speed>.15)boyAngle=Math.atan2(state.vx,state.vz);
  const rimDistance=Math.min(0,Math.hypot(state.x,state.z)-25.3);
  const ground=Math.max(.21,.05+Math.sqrt(Math.max(0,1.05**2-rimDistance**2)));
  boy.pose(state.x,ground+state.jumpY,state.z,boyAngle,speed,motion,dt);
  const celebrating=THREE.MathUtils.clamp((r.rest-4.26)/.74,0,1);
  ren.pose(r.x,.21+Math.sin(celebrating*Math.PI)*.72,r.z,
    Math.atan2(state.x-r.x,state.z-r.z),r.speed,motion,dt,!started||r.rest>0||state.outside,celebrating);

  if(autoFrame)distance=THREE.MathUtils.damp(distance,defaultDistance(wall.extent),3,dt);
  const follow=THREE.MathUtils.clamp(1-distance*.0065*Math.min(1,camera.aspect),.68,.97);
  desired.set(state.x*follow,.7,state.z*follow);
  target.lerp(desired,1-Math.exp(-dt*6));
  const dirX=Math.sin(yaw),dirZ=Math.cos(yaw);
  camera.position.set(target.x+dirX*distance*Math.cos(pitch),target.y+Math.sin(pitch)*distance,target.z+dirZ*distance*Math.cos(pitch));
  camera.lookAt(target);
  camera.updateMatrixWorld();
  tagPoint.set(r.x,ren.root.position.y+3.31,r.z).project(camera);
  nameTag.style.transform='translate(-50%,-100%) translate('+Math.round((tagPoint.x+1)*innerWidth/2)+'px,'+Math.round((1-tagPoint.y)*innerHeight/2)+'px)';
  nameTag.hidden=tagPoint.z>1 || Math.abs(tagPoint.x)>1 || Math.abs(tagPoint.y)>1;

  // Lower a foreground wall when it would hide the player, on either side.
  SIDES.forEach(({axis,cross,sign},i)=>{
    const dir=axis==='x'?dirX:dirZ,crossDir=axis==='x'?dirZ:dirX;
    const d=dir?(sign*wall.extent-state[axis])/dir:Infinity;
    const obscured=d>0 && d<4.1/Math.tan(pitch) && Math.abs(state[cross]+d*crossDir)<wall.extent+.4;
    walls[i](wall.extent,state.open[i],dt,obscured);
  });
  pickups.forEach((update,i)=>update(state.keys[i],camera,motion));
  burst.update(dt);
}
function animate(){
  requestAnimationFrame(animate);
  const paused=$('#help-dialog').open||$('.world-menu').open||document.hidden;
  const dt=paused?0:Math.min(clock.getDelta(),.035);
  const sx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))+joy.x;
  const sy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))+joy.y;
  if(!paused && (sx || sy))started=true;
  if(!bite?.paused)motion+=dt;
  if(bite){
    runBite(dt);
    return;
  }
  if(started && !paused){
    time+=dt;
    const input={x:sx*Math.cos(yaw)+sy*Math.sin(yaw),z:-sx*Math.sin(yaw)+sy*Math.cos(yaw)};
    grip=tickPlayer(state,dt,time,input,toppings);
    playEvents();
    if(bite){runBite(0);return;}
  }
  const wall=wallState(time);
  updateScene(dt,wall);
  if((uiTick+=dt)>.1){uiTick=0;updateUI(wall);}
  renderer.render(scene,camera);
}
addEventListener('resize',()=>{
  show?.resize();
  if(bite)refreshBite();
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth,innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
});
const readState=()=>({
  position:{x:state.x,z:state.z},velocity:{x:state.vx,z:state.vz},jumpHeight:state.jumpY,
  walls:wallState(time),time,ren:{...state.ren},keysHeld:state.held,
  pepperoniKeys:state.keys.filter(k=>!k.taken).map(({x,z})=>({x,z})),
  doors:SIDES.map(({axis,sign},i)=>({axis,sign,open:state.open[i]})),
  outside:state.outside,needsKey:state.needsKey,
  mode:bite?.mode??'explore',spaghetti:bite && {secondsLeft:bite.remaining,tied:bite.knots.map(a=>a!==null),paused:bite.paused}
});
if(document.modelContext?.registerTool){const lifecycle=new AbortController();const register=tool=>{try{Promise.resolve(document.modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}};
register({name:'read_pepperoni_world_state',description:'Read position, sliding velocity, jump height, walls, Ren, pepperoni keys, open doors, spaghetti knots and escape status.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:readState});
register({name:'walk_in_pepperoni_world',description:'Move across the pizza with the same controls as WASD for up to three seconds.',inputSchema:{type:'object',properties:{direction:{type:'string',enum:['forward','back','left','right']},seconds:{type:'number',minimum:.1,maximum:3}},required:['direction','seconds'],additionalProperties:false},annotations:{readOnlyHint:false},async execute(input){const mapping={forward:'w',back:'s',left:'a',right:'d'};if(!input||!Object.hasOwn(mapping,input.direction)||!Number.isFinite(input.seconds)||input.seconds<.1||input.seconds>3)throw new Error('Choose a direction and duration from 0.1 to 3 seconds.');if($('#help-dialog').open||bite)throw new Error('Finish the escape game and close help first.');const key=mapping[input.direction];keys.add(key);try{await new Promise(r=>setTimeout(r,input.seconds*1000));}finally{keys.delete(key);}return readState();}});
register({name:'jump_in_pepperoni_world',description:'Jump using the same action as the jump button.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false},execute(){jump();return readState();}});addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}
animate();$('#loading').style.opacity='0';setTimeout(()=>$('#loading').remove(),600);
