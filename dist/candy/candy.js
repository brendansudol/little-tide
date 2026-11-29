import * as THREE from '../vendor/three.module.js';
import { buildCastleHall } from './castle.js';
import { CASTLE_Z, HALL, createChase, inCastleGate, moveInHall, stepChase } from './rules.js';
const $=s=>document.querySelector(s),canvas=$('#world');
const scene=new THREE.Scene();scene.background=new THREE.Color('#f3c5d6');scene.fog=new THREE.FogExp2('#efc5d8',.014);
let renderer;try{renderer=new THREE.WebGLRenderer({canvas,antialias:true});}catch(error){$('#loading').innerHTML='<p>This candy world needs WebGL.<br>Try a browser with hardware acceleration enabled.</p>';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const camera=new THREE.PerspectiveCamera(46,innerWidth/innerHeight,.1,180);scene.add(new THREE.HemisphereLight('#fff0e8','#c899c1',2));const sun=new THREE.DirectionalLight('#ffefd0',2.7);sun.position.set(-20,35,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:110});sun.shadow.normalBias=.045;scene.add(sun);
const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.55,...extra});const cream=mat('#fff2cd'),pink=mat('#ec5b99'),mint=mat('#58c5b2'),purple=mat('#a278d7'),yellow=mat('#f6c747'),chocolate=mat('#734332'),biscuit=mat('#cb9454'),red=mat('#e45064');const candyMats=[pink,mint,purple,yellow,red];
function mesh(g,m,parent,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function ball(parent,m,x,y,z,sx,sy=sx,sz=sx){const o=mesh(new THREE.SphereGeometry(1,14,10),m,parent,x,y,z);o.scale.set(sx,sy,sz);return o;}
function line(points,color,parent){const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p))),new THREE.LineBasicMaterial({color}));parent.add(o);return o;}
let seed=83;const rand=()=>{seed=seed*16807%2147483647;return(seed-1)/2147483646;};const range=(a,b)=>a+rand()*(b-a);const colliders=[];const riverZ=x=>-10+Math.sin(x*.12)*2;const inRiver=(x,z)=>Math.abs(z-riverZ(x))<2.35;function ground(x,z){if(Math.abs(x)<2.25&&Math.abs(z+10)<3.8)return .48;if(inRiver(x,z))return-.35;return .04;}
const floor=mesh(new THREE.PlaneGeometry(180,180),mat('#f0b8ce'),scene);floor.rotation.x=-Math.PI/2;
// A vanilla trail winds through the candy garden and across a biscuit bridge.
function ribbon(points,width,material,y=.055){const vertices=[],indices=[];for(let i=0;i<points.length;i++){const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],dx=next[0]-prev[0],dz=next[1]-prev[1],len=Math.hypot(dx,dz)||1;vertices.push(points[i][0]-dz/len*width/2,y,points[i][1]+dx/len*width/2,points[i][0]+dz/len*width/2,y,points[i][1]-dx/len*width/2);if(i<points.length-1){const n=i*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();const o=mesh(g,material,scene);o.material.side=THREE.DoubleSide;return o;}
const trail=[];for(let z=27;z>=-29;z-=.45)trail.push([z>-5?Math.sin((z-5)*.13)*2.5:0,z]);ribbon(trail,3.6,cream);ribbon([[0,1],[4,0],[8,-1],[13,0],[20,3],[28,2]],2.5,cream);ribbon([[0,0],[-4,-2],[-8,-3],[-14,-2],[-21,-5],[-27,-6]],2.5,cream);ribbon([[0,-19],[5,-19],[10,-19],[15,-17],[23,-18]],2.5,cream);
const riverPoints=[];for(let x=-85;x<=85;x+=.5)riverPoints.push([x,riverZ(x)]);const river=ribbon(riverPoints,5,mat('#80452e',{roughness:.25,metalness:.1}),.095);const riverRipples=[];for(let j=0;j<7;j++){const points=[];for(let x=-60;x<60;x+=.6)points.push([x,.105,riverZ(x)-2+j*.65]);const l=line(points,j%2?'#a66840':'#955634',scene);l.material.transparent=true;l.material.opacity=.4;riverRipples.push(l);}
for(let i=0;i<12;i++){const z=-13.5+i*.64;mesh(new THREE.BoxGeometry(4.3,.42,.61),biscuit,scene,0,.27,z);for(let j=0;j<5;j++)ball(scene,chocolate,-1.6+j*.8,.49,z,.043,.017,.043);}for(const x of [-2,2]){for(let i=0;i<4;i++)mesh(new THREE.CylinderGeometry(.09,.09,1.2,8),cream,scene,x,.8,-13.3+i*2.2);const rail=mesh(new THREE.BoxGeometry(.11,.12,7.6),cream,scene,x,1.28,-10);}
function candyCane(x,z,h=4){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const pts=[];for(let y=0;y<h;y+=.1)pts.push(new THREE.Vector3(0,y,0));for(let i=0;i<=24;i++){const a=Math.PI-i/24*Math.PI;pts.push(new THREE.Vector3(.65+.65*Math.cos(a),h+.65*Math.sin(a),0));}const curve=new THREE.CatmullRomCurve3(pts);mesh(new THREE.TubeGeometry(curve,80,.19,10,false),cream,g);for(let i=0;i<34;i++){const t=i/34,p=curve.getPoint(t),tangent=curve.getTangent(t);const stripe=mesh(new THREE.CylinderGeometry(.197,.197,.13,10),red,g);stripe.position.copy(p);stripe.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),tangent);}g.rotation.y=range(-.6,.6);colliders.push({x,z,r:.35});}
function lollipop(x,z,h,index){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);mesh(new THREE.CylinderGeometry(.1,.13,h,10),cream,g,0,h/2,0);const candy=mesh(new THREE.CylinderGeometry(1.12,1.12,.34,36),candyMats[index%5],g,0,h+.5,0);candy.rotation.x=Math.PI/2;const spiral=[];for(let i=0;i<=150;i++){let t=i/150,a=t*Math.PI*5,r=t*1.02;spiral.push(new THREE.Vector3(Math.cos(a)*r,h+.5+Math.sin(a)*r,.19));}mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral),150,.07,6,false),cream,g);g.rotation.y=range(-.5,.6);colliders.push({x,z,r:.4});}
[[-7,3,4.4],[-11,-1,5.5],[-16,3,4.8],[-19,-5,6],[-24,4,5],[-9,12,4],[7,10,4.5],[21,8,5],[-16,-18,5],[10,-26,4],[-26,-23,5],[26,-26,5]].forEach((p,i)=>lollipop(...p,i));
[[-5,-5,3.3],[5,-5,3.3],[8,-16,4],[-8,-18,4.6],[-22,12,4],[25,14,4],[-5,-27,3.5],[5,-27,3.5]].forEach(p=>candyCane(...p));
function gumdrop(x,z,s,index){const m=candyMats[index%5],g=new THREE.Group();g.position.set(x,0,z);scene.add(g);mesh(new THREE.CylinderGeometry(s*.63,s,s*1.15,12),m,g,0,s*.58,0);ball(g,m,0,s*1.13,0,s*.63,s*.37,s*.63);for(let i=0;i<9;i++){const a=range(0,7),y=range(.3,1.25)*s,r=s*(1-y/s*.28);ball(g,cream,Math.cos(a)*r,y,Math.sin(a)*r,.024);}colliders.push({x,z,r:s*.85});}
for(let i=0;i<25;i++){const x=i<13?range(9,28):range(-31,31),z=i<13?range(-2,8):range(-29,25);if(Math.abs(x)<5||inRiver(x,z))continue;gumdrop(x,z,range(.5,1.25),i);}
const sprinkleGeo=new THREE.CapsuleGeometry(.035,.17,2,4);for(let i=0;i<240;i++){const x=range(-34,34),z=range(-31,29);if(inRiver(x,z)||Math.abs(x)<2)continue;const s=mesh(sprinkleGeo,candyMats[i%5],scene,x,.08,z);s.rotation.set(Math.PI/2,0,range(0,7));s.castShadow=false;}
function cupcake(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);scene.add(g);mesh(new THREE.CylinderGeometry(1.1,.8,1.35,20),biscuit,g,0,.68,0);for(let i=0;i<20;i++){const a=i*Math.PI/10;const stripe=mesh(new THREE.CylinderGeometry(.035,.025,1.24,5),cream,g,Math.cos(a)*.96,.7,Math.sin(a)*.96);stripe.rotation.z=-Math.cos(a)*.18;stripe.rotation.x=Math.sin(a)*.18;}for(let j=0;j<3;j++)ball(g,j%2?cream:pink,0,1.5+j*.35,0,1.2-j*.25,.45,1.2-j*.25);ball(g,red,0,2.65,0,.24);colliders.push({x,z,r:s*1.15});}
cupcake(15,-1,1.35);cupcake(22,4,.85);cupcake(-18,13,1.2);cupcake(21,-22,1.25);
// A sprinkled doughnut makes a walk-through arch on the trail.
const donut=new THREE.Group();donut.position.set(0,2.05,-3);scene.add(donut);mesh(new THREE.TorusGeometry(2,.52,14,48),biscuit,donut);const icing=mesh(new THREE.TorusGeometry(2,.4,12,48),pink,donut,0,0,.3);for(let i=0;i<48;i++){const a=range(0,Math.PI*2),r=range(1.77,2.22),s=mesh(new THREE.CapsuleGeometry(.035,.16,2,4),candyMats[i%5],donut,Math.cos(a)*r,Math.sin(a)*r,.67);s.rotation.z=range(0,7);}colliders.push({x:-2,z:-3,r:.5},{x:2,z:-3,r:.5});
// The ice-cream castle is a landmark with a real passage through its gate.
const castle=new THREE.Group();castle.position.set(0,0,CASTLE_Z);scene.add(castle);const castleMat=mat('#df90b6');mesh(new THREE.BoxGeometry(2.8,4.2,3.5),castleMat,castle,-3,2.1,0);mesh(new THREE.BoxGeometry(2.8,4.2,3.5),castleMat,castle,3,2.1,0);mesh(new THREE.BoxGeometry(3.4,1.4,3.5),cream,castle,0,4.1,0);
for(const x of [-4.5,4.5]){mesh(new THREE.CylinderGeometry(1.2,1.2,5.2,14),cream,castle,x,2.6,0);mesh(new THREE.ConeGeometry(1.65,2.7,16),mint,castle,x,6.55,0);ball(castle,pink,x,8,0,.28);colliders.push({x,z:-25,r:1.5});}
for(const x of [-3,3]){const win=mesh(new THREE.CapsuleGeometry(.28,.5,4,12),chocolate,castle,x,2.8,1.77);win.scale.z=.13;colliders.push({x,z:-25,r:2});}for(let x=-3.8;x<4;x+=.8)mesh(new THREE.BoxGeometry(.4,.65,.7),cream,castle,x,4.5,1.4);
// Cotton-candy clouds and hills frame the explorable area.
for(let i=0;i<18;i++){const a=i/18*Math.PI*2,x=Math.cos(a)*43,z=Math.sin(a)*43;ball(scene,candyMats[i%5],x,-.3,z,range(4,7),range(3,7),range(4,7));}const clouds=[];for(let i=0;i<10;i++){const g=new THREE.Group();g.position.set(range(-40,40),range(12,17),range(-39,-12));for(let j=0;j<5;j++)ball(g,i%2?cream:mat('#f4c9e3'),(j-2)*.8,Math.sin(j)*.35,0,.95,.65,.65);scene.add(g);clouds.push(g);}
const pads=[];for(const [x,z] of [[4,5],[-5,-15],[11,3],[0,-19]]){const p=mesh(new THREE.CylinderGeometry(.95,1.05,.5,20),cream,scene,x,.27,z);pads.push(p);const top=mesh(new THREE.TorusGeometry(.58,.035,6,24),pink,p,0,.26,0);top.rotation.x=Math.PI/2;}
const bears=[];function gummyBear(x,z,color){const g=new THREE.Group(),m=mat(color,{roughness:.2,metalness:.05});scene.add(g);g.position.set(x,0,z);ball(g,m,0,.7,0,.43,.61,.31);ball(g,m,0,1.43,0,.4,.37,.32);for(const side of [-1,1]){ball(g,m,side*.29,1.75,0,.16);ball(g,m,side*.44,.89,0,.2,.32,.21);ball(g,m,side*.23,.19,.12,.23,.23,.28);ball(g,chocolate,side*.12,1.49,.3,.037);}ball(g,cream,0,1.34,.3,.16,.11,.075);ball(g,chocolate,0,1.38,.38,.04);bears.push(g);colliders.push({x,z,r:.55});}gummyBear(3,1,'#eaad35');gummyBear(-12,-3,'#e264a0');gummyBear(6,-19,'#57c5a4');

const skin=mat('#d99563'),shirt=mat('#51bfc2'),shorts=mat('#7165a5'),hair=mat('#48382d'),eye=mat('#243f43');
// The boy: articulated arms and legs, soft rounded forms, and a little wind-swept fringe.
const boy=new THREE.Group();scene.add(boy);boy.position.set(0,ground(0,8),8);const body=new THREE.Group();boy.add(body);
mesh(new THREE.CylinderGeometry(.26,.29,.58,8),shirt,body,0,.92,0);ball(body,skin,0,1.53,0,.31,.35,.29);ball(body,hair,0,1.75,-.045,.325,.2,.3);ball(body,hair,-.14,1.76,.2,.2,.13,.1);ball(body,hair,.1,1.78,.19,.18,.11,.11);ball(body,skin,-.31,1.5,0,.067,.09,.065);ball(body,skin,.31,1.5,0,.067,.09,.065);ball(body,eye,-.105,1.55,.27,.025,.035,.018);ball(body,eye,.105,1.55,.27,.025,.035,.018);ball(body,skin,0,1.47,.291,.047,.044,.06);line([[-.055,1.4,.267],[0,1.39,.28],[.055,1.4,.267]],'#8f4a34',body);
const limbs={};for(const side of [-1,1]){let arm=new THREE.Group();arm.position.set(side*.32,1.13,0);body.add(arm);mesh(new THREE.CylinderGeometry(.105,.10,.22,8),shirt,arm,side*.02,-.07,0);mesh(new THREE.CylinderGeometry(.078,.085,.34,8),skin,arm,side*.035,-.30,0);ball(arm,skin,side*.035,-.47,0,.087);limbs[side===-1?'leftArm':'rightArm']=arm;let leg=new THREE.Group();leg.position.set(side*.15,.65,0);body.add(leg);mesh(new THREE.CylinderGeometry(.13,.125,.26,8),shorts,leg,0,-.1,0);mesh(new THREE.CylinderGeometry(.075,.09,.30,8),skin,leg,0,-.35,0);ball(leg,skin,0,-.53,.055,.1,.075,.17);limbs[side===-1?'leftLeg':'rightLeg']=leg;}
const hall = buildCastleHall({ mesh, ball, mat, cream, pink, mint, yellow, chocolate });
let chase = null;
let gateSide = 1;

function enterHall() {
  gateSide = boy.position.z >= CASTLE_Z ? 1 : -1;
  if (gateSide < 0) yaw += Math.PI;
  chase = createChase();
  hall.scene.add(boy);
  boy.position.set(0, 0.04, HALL.halfDepth - 3);
  boy.rotation.y = Math.PI;
  jumpV = jumpY = 0;
  target.set(0, 0.75, 1);
  visited.add('Candy Castle hall');
  $('.map-label').textContent = 'CANDY CASTLE';
  map.setAttribute('aria-label', 'Castle map showing you, Sugarella and the mint exit');
  toast('Sugarella is chasing you! Run for the mint arch!');
}

function leaveHall() {
  if (gateSide < 0) yaw += Math.PI;
  chase = null;
  scene.add(boy);
  boy.position.set(0, 0.04, CASTLE_Z + gateSide * 2.8);
  boy.rotation.y = gateSide > 0 ? 0 : Math.PI;
  jumpV = jumpY = 0;
  target.set(boy.position.x, 0.45, boy.position.z - 3.7);
  $('.map-label').textContent = 'CANDY WORLD';
  map.setAttribute('aria-label', 'Candy world map showing your position, paths, and chocolate river');
  toast('You escaped Sugarella!');
}

const keys=new Set(),pointers=new Map();let yaw=.18,pitch=.65,distance=25,drag=false,lastX=0,lastY=0,pinchDistance=0,jumpV=0,jumpY=0,bounceCooldown=0,joy={x:0,y:0},touchId=null,toastTimer,riverToast=false;
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3200);}
function jump(){if(jumpY<=.001)jumpV=5;}
function bounce(){jumpV=9;jumpY=.04;bounceCooldown=1.3;toast('Boing! Marshmallows make the best trampolines.');}
function clearControls(){keys.clear();joy={x:0,y:0};drag=false;pointers.clear();touchId=null;$('#stick').style.transform='none';}
addEventListener('keydown',e=>{if($('#help-dialog').open)return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();keys.add(e.key.toLowerCase());if(e.code==='Space'&&!e.repeat)jump();});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',clearControls);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearControls();});
canvas.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const p=[...pointers.values()];pinchDistance=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}drag=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(!drag)return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);distance=THREE.MathUtils.clamp(distance-(d-pinchDistance)*.055,10,38);pinchDistance=d;}else{yaw-=(e.clientX-lastX)*.006;pitch=THREE.MathUtils.clamp(pitch+(e.clientY-lastY)*.003,.32,1.13);}lastX=e.clientX;lastY=e.clientY;});function releasePointer(e){pointers.delete(e.pointerId);const p=[...pointers.values()][0];drag=!!p;if(p){lastX=p.x;lastY=p.y;}}canvas.addEventListener('pointerup',releasePointer);canvas.addEventListener('pointercancel',releasePointer);canvas.addEventListener('wheel',e=>{e.preventDefault();distance=THREE.MathUtils.clamp(distance+e.deltaY*.02,10,38);},{passive:false});
$('#interact').onclick=$('#jump').onclick=jump;$('#reset-camera').onclick=()=>{yaw=.18;pitch=.65;distance=25;};$('#help').onclick=()=>{clearControls();$('#help-dialog').showModal();};$('#close-help').onclick=$('#back').onclick=()=>$('#help-dialog').close();$('#help-dialog').addEventListener('click',e=>{if(e.target===$('#help-dialog'))$('#help-dialog').close();});
const joystick=$('#joystick');function moveJoy(e){const b=joystick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,l=Math.max(32,Math.hypot(x,y));joy={x:x/l,y:y/l};$('#stick').style.transform=`translate(${joy.x*29}px,${joy.y*29}px)`;}joystick.addEventListener('pointerdown',e=>{touchId=e.pointerId;joystick.setPointerCapture(e.pointerId);moveJoy(e);});joystick.addEventListener('pointermove',e=>{if(touchId===e.pointerId)moveJoy(e);});function resetJoy(){touchId=null;joy={x:0,y:0};$('#stick').style.transform='none';}joystick.addEventListener('pointerup',resetJoy);joystick.addEventListener('pointercancel',resetJoy);
function location(){if(chase)return 'Candy Castle hall';const{x,z}=boy.position;if(Math.abs(z+25)<6&&Math.abs(x)<8)return'Ice-cream castle';if(inRiver(x,z))return Math.abs(x)<2.25?'Biscuit bridge':'Chocolate river';if(x<-6)return'Lollipop grove';if(x>8&&z>-7)return'Gumdrop garden';if(Math.abs(z+3)<3&&Math.abs(x)<5)return'Doughnut arch';return'Sugar trail';}
const map=$('#map'),ctx=map.getContext('2d');function drawHallMap() {
  const scale = 11;
  const left = 110 - HALL.halfWidth * scale, top = 110 - HALL.halfDepth * scale;
  ctx.fillStyle = '#ba86ab';
  ctx.fillRect(0, 0, 220, 220);
  ctx.fillStyle = '#fff0d6';
  ctx.fillRect(left, top, 220 - left * 2, 220 - top * 2);
  ctx.fillStyle = '#50b5a5';
  ctx.fillRect(110 - HALL.doorHalfWidth * scale, 220 - top - 4, 2 * HALL.doorHalfWidth * scale, 8);
  for (const [position, color] of [[chase, '#954183'], [boy.position, '#4ba9b0']]) {
    ctx.beginPath();
    ctx.arc(110 + position.x * scale, 110 + position.z * scale, 6, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
function drawMap(){if(chase){drawHallMap();return;}ctx.fillStyle='#eab1cd';ctx.fillRect(0,0,220,220);ctx.strokeStyle='#a46a45';ctx.lineWidth=15;ctx.beginPath();for(let x=-36;x<=36;x++)ctx.lineTo(110+x*3,110+riverZ(x)*3);ctx.stroke();ctx.strokeStyle='#fff2cd';ctx.lineWidth=10;ctx.beginPath();for(const p of trail)ctx.lineTo(110+p[0]*3,110+p[1]*3);ctx.stroke();ctx.fillStyle='#bc699f';ctx.fillRect(98,28,24,14);for(const pad of pads){ctx.fillStyle='#fffaf0';ctx.beginPath();ctx.arc(110+pad.position.x*3,110+pad.position.z*3,3,0,7);ctx.fill();}ctx.fillStyle='#4ba9b0';ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(110+boy.position.x*3,110+boy.position.z*3,6,0,7);ctx.fill();ctx.stroke();}
function movePlayer(dx, dz) {
  if (chase) {
    if (moveInHall(boy.position, dx, dz)) leaveHall();
    return;
  }
  let x = THREE.MathUtils.clamp(boy.position.x + dx, -33, 33);
  let z = THREE.MathUtils.clamp(boy.position.z + dz, -32, 29);
  for (const obstacle of colliders) {
    const distance = Math.hypot(x - obstacle.x, z - obstacle.z);
    const clearance = obstacle.r + 0.27;
    if (distance < clearance && distance > 0.001) {
      x = obstacle.x + (x - obstacle.x) * clearance / distance;
      z = obstacle.z + (z - obstacle.z) * clearance / distance;
    }
  }
  boy.position.x = x;
  boy.position.z = z;
  if (inCastleGate(x, z)) enterHall();
}
const clock=new THREE.Clock(),target=new THREE.Vector3(0,0,4),desired=new THREE.Vector3();let uiTick=0,bounceCount=0;const visited=new Set(['Sugar trail']);
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04),t=clock.elapsedTime;let sx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x,sy=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;if($('#help-dialog').open)sx=sy=0;const mag=Math.hypot(sx,sy),moving=mag>.08,sticky=!chase&&inRiver(boy.position.x,boy.position.z)&&Math.abs(boy.position.x)>2.25;
if(moving){sx/=Math.max(1,mag);sy/=Math.max(1,mag);const vx=sx*Math.cos(yaw)+sy*Math.sin(yaw),vz=-sx*Math.sin(yaw)+sy*Math.cos(yaw),speed=(keys.has('shift')?6.5:4.5)*(sticky?.55:1);movePlayer(vx*dt*speed,vz*dt*speed);const angle=Math.atan2(vx,vz);boy.rotation.y+=Math.atan2(Math.sin(angle-boy.rotation.y),Math.cos(angle-boy.rotation.y))*Math.min(1,dt*12);}
bounceCooldown=Math.max(0,bounceCooldown-dt);const nearPad=!chase&&pads.find(p=>Math.hypot(p.position.x-boy.position.x,p.position.z-boy.position.z)<1);if(nearPad&&jumpY<.12&&bounceCooldown===0){bounce();bounceCount++;}if(jumpV!==0||jumpY>0){jumpY+=jumpV*dt;jumpV-=13*dt;if(jumpY<0){jumpY=0;jumpV=0;}}boy.position.y=(chase ? 0.04 : ground(boy.position.x,boy.position.z))+jumpY;const step=moving?Math.sin(t*(keys.has('shift')?14:10))*.65:Math.sin(t*2)*.025;limbs.leftLeg.rotation.x=step;limbs.rightLeg.rotation.x=-step;limbs.leftArm.rotation.x=-step*.8;limbs.rightArm.rotation.x=step*.8;limbs.leftArm.rotation.z=jumpY>1?.5:0;limbs.rightArm.rotation.z=jumpY>1?-.5:0;body.position.y=moving?Math.abs(Math.sin(t*10))*.045:0;
bears.forEach((bear,i)=>{bear.position.y=Math.abs(Math.sin(t*1.5+i))*.09;bear.rotation.y=Math.sin(t*.8+i)*.2;});pads.forEach(p=>{p.scale.y=nearPad===p&&bounceCooldown>1?.72:1;});clouds.forEach((c,i)=>c.position.x+=Math.sin(t*.08+i)*dt*.1);riverRipples.forEach((r,i)=>r.position.z=Math.sin(t*.8+i)*.08);
if (chase && !$('#help-dialog').open && stepChase(chase, boy.position, jumpY, dt)) {
  hall.sprinkleTag(boy.position, t);
  jumpV = 6;
  jumpY = 0.04;
  toast('Sprinkle tag! Sugarella gives you a bounce.');
}
if (chase) {
  desired.set(boy.position.x * 0.45, 0.75, boy.position.z * 0.45);
} else {
  desired.set(boy.position.x, 0.45, boy.position.z - 3.7);
}
target.lerp(desired, 1 - Math.exp(-dt * 4));
const orbit = chase ? Math.min(distance, 19) : distance;
camera.position.set(target.x + Math.sin(yaw) * orbit * Math.cos(pitch),
  target.y + Math.sin(pitch) * orbit, target.z + Math.cos(yaw) * orbit * Math.cos(pitch));
camera.lookAt(target);
if (chase) hall.update(chase, t, camera);

if ((uiTick += dt) > 0.1) {
  uiTick = 0;
  const place = location();
  visited.add(place);
  $('#zone').textContent = place;
  const action = $('#interact');
  action.classList.toggle('ready', !!nearPad);
  let title = 'A world made of sweets', hint = 'Jump, wander, and see what’s around the corner';
  if (chase) {
    title = 'Sugarella is chasing you!';
    hint = 'The mint arch leads back outside';
  } else if (nearPad) {
    title = 'A little extra bounce!';
    hint = 'Walk onto a marshmallow to bounce';
  } else if (sticky) {
    title = 'A very chocolatey shortcut';
    hint = 'The biscuit bridge is a quicker way across';
    if (!riverToast) {
      riverToast = true;
      toast('Sticky chocolate! Take the biscuit bridge for a quicker crossing.');
    }
  } else if (place === 'Ice-cream castle') {
    title = 'Candy Castle';
    hint = 'Walk through the gate to meet Sugarella';
  } else if (place === 'Biscuit bridge') {
    title = 'Across the biscuit bridge';
  } else if (place === 'Doughnut arch') {
    title = 'Through the doughnut!';
  }
  action.querySelector('strong').textContent = title;
  action.querySelector('small').textContent = hint;
  drawMap();
}
renderer.render(chase ? hall.scene : scene, camera);
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,2));});
const readState = () => ({
  position: { x: Math.round(boy.position.x * 100) / 100, z: Math.round(boy.position.z * 100) / 100 },
  location: location(),
  sugarella: chase ? { x: chase.x, z: chase.z, tags: chase.tags } : null,
  visited: [...visited],
  bounces: bounceCount,
  jumpHeight: Math.round(jumpY * 100) / 100,
});
if(document.modelContext?.registerTool){const lifecycle=new AbortController();const register=tool=>{try{Promise.resolve(document.modelContext.registerTool(tool,{signal:lifecycle.signal})).catch(()=>{});}catch{}};register({name:'read_candy_world_state',description:'Read the boy’s position, current candy landmark, visited places, marshmallow bounces, and Sugarella during a castle chase.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:true},execute:readState});register({name:'walk_in_candy_world',description:'Walk using the same camera-relative controls as WASD, for 0.1 to 3 seconds.',inputSchema:{type:'object',properties:{direction:{type:'string',enum:['forward','back','left','right']},seconds:{type:'number',minimum:.1,maximum:3}},required:['direction','seconds'],additionalProperties:false},annotations:{readOnlyHint:false},async execute(input){const mapping={forward:'w',back:'s',left:'a',right:'d'};if(!input||!Object.hasOwn(mapping,input.direction)||!Number.isFinite(input.seconds)||input.seconds<.1||input.seconds>3)throw new Error('Choose a direction and a duration from 0.1 to 3 seconds.');if($('#help-dialog').open)throw new Error('Close the controls panel before walking.');const key=mapping[input.direction];keys.add(key);try{await new Promise(resolve=>setTimeout(resolve,input.seconds*1000));}finally{keys.delete(key);}return readState();}});register({name:'jump_in_candy_world',description:'Make the boy jump using the same action as the jump button.',inputSchema:{type:'object',properties:{},additionalProperties:false},annotations:{readOnlyHint:false},async execute(){jump();await new Promise(resolve=>requestAnimationFrame(resolve));return readState();}});addEventListener('pagehide',()=>lifecycle.abort(),{once:true});}
animate();$('#loading').style.opacity='0';setTimeout(()=>$('#loading').remove(),600);
