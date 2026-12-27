import * as THREE from '../vendor/three.module.js';
import {HALF_GATE} from './pizza.js?v=ren-1';

export const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...extra});
export function mesh(g,m,parent,x=0,y=0,z=0){
  const part=new THREE.Mesh(g,m);
  part.position.set(x,y,z);
  part.castShadow=part.receiveShadow=true;
  parent.add(part);
  return part;
}
export function group(parent,x=0,y=0,z=0){
  const part=new THREE.Group();
  parent.add(part);
  part.position.set(x,y,z);
  return part;
}
const sphere=new THREE.SphereGeometry(1,16,10),cube=new THREE.BoxGeometry();
export function ball(parent,m,x,y,z,sx,sy=sx,sz=sx){
  const o=mesh(sphere,m,parent,x,y,z);
  o.scale.set(sx,sy,sz);
  return o;
}
function box(parent,m,x,y,z,w,h,d){
  const o=mesh(cube,m,parent,x,y,z);
  o.scale.set(w,h,d);
  return o;
}
const gold=mat('#ffb413',{metalness:.22,roughness:.27,emissive:'#ba5400',emissiveIntensity:.26});
const lemon=mat('#fff184',{emissive:'#ffba19',emissiveIntensity:.55});
const cream=mat('#fff6d8'),blue=mat('#2249c6'),ink=mat('#222044'),mint=mat('#37f8bf',{emissive:'#10ac8a'});
const edge=mat('#791d18'),teal=mat('#117a81'),darkTeal=mat('#0a484e');

// Bake the toasted speckles into one texture shared by the moving walls,
// the toppings and the pepperoni in each key.
function pepperoniSkin(){
  const c=document.createElement('canvas');
  c.width=c.height=256;
  const ctx=c.getContext('2d');
  function dot(x,y,r,color){
    ctx.fillStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  dot(128,128,190,'#76231b');
  dot(128,128,121,'#c33a1e');
  dot(128,128,114,'#a92618');
  let seed=982;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let i=0;i<80;i++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand())*101;
    dot(128+Math.cos(a)*r,128+Math.sin(a)*r,(i<13?6:1)+rand()*4,
        i%3===0?'#ffb16e':i%3===1?'#7e1e17':'#d64627');
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;
  return mat('white',{map,roughness:.45});
}
export const sliceSkin=pepperoniSkin();
const disk=new THREE.CylinderGeometry(1,1,1,32);
const lipMap=sliceSkin.map.clone();
lipMap.wrapS=THREE.RepeatWrapping;
lipMap.repeat.x=9;
const flecked=mat('#fff3ec',{map:lipMap,roughness:.46,emissive:'#5a0b01'});
const crustRim=mat('#df4d28');
const mouthDark=mat('#440d24');
const claw=new THREE.ConeGeometry(.193,1.14,18);
const lip=new THREE.TorusGeometry(1,.13,14,80);

// The same tapered pepperoni fingers and speckled lips appear in the chase
// and the close-up, where the middle finger bends back for a big flick.
export function pepperoniHand(parent,side){
  const palm=group(parent),fingers=[];
  const slice=mesh(disk,sliceSkin,palm);
  slice.rotation.x=Math.PI/2;
  slice.scale.set(.64,.36,.63);
  for(let i=-1;i<=1;i++){
    const joint=group(palm,i*.33,.39-.09*Math.abs(i));
    const finger=mesh(claw,sliceSkin,joint,0,.51);
    joint.rotation.z=-i*.34;
    finger.scale.y=i===0?1.15:1;
    ball(joint,crustRim,0,0,0,.192,.15,.195);
    fingers.push(joint);
  }
  const thumb=mesh(claw,sliceSkin,palm,-side*.72,.02);
  thumb.scale.y=.72;
  thumb.rotation.z=side*1.26;
  return {palm,fingers};
}

export function pepperoniMouth(parent){
  const mouth=group(parent);
  ball(mouth,mouthDark,0,0,0,1.02,1.04,.1);
  mesh(lip,flecked,mouth,0,0,.025);
  for(const x of [-.69,-.25,.25,.69]){
    ball(mouth,cream,x,Math.sqrt(1-x*x)*.843,.025,.117,.138,.095);
  }
  return mouth;
}
export function pizzaToppings(parent,toppings){
  const slices=new THREE.InstancedMesh(disk,sliceSkin,toppings.length);
  const transform=new THREE.Object3D();
  toppings.forEach(({x,z,r},i)=>{
    transform.position.set(x,.1,z);
    transform.scale.set(r,.22*r,r);
    transform.rotation.y=i*2.39996;
    transform.updateMatrix();
    slices.setMatrixAt(i,transform.matrix);
  });
  slices.receiveShadow=slices.castShadow=true;
  parent.add(slices);
}

export function makeKid(scene,isRen){
  const root=group(scene), body=group(root);
  const skin=mat(isRen?'#b96b45':'#e19b67'),hair=mat(isRen?'#301c23':'#533329');
  const shorts=isRen?ink:teal,shirt=isRen?blue:cream;
  const arms=[],legs=[];
  mesh(new THREE.CylinderGeometry(.29,.32,.64,12),shirt,body,0,.98,0);
  ball(body,skin,0,1.65,0,.385,.41,.37);
  ball(body,hair,0,1.85,-.055,.405,.265,.386);
  for(const sign of [-1,1]){
    ball(body,skin,sign*.38,1.6,0,.079,.1,.085);
    ball(body,ink,sign*.143,1.67,.346,.035,.052,.026);
    ball(body,hair,sign*.15,1.92,.25,.22,.146,.123);
    const arm=group(body,sign*.35,1.22);
    mesh(new THREE.CylinderGeometry(.115,.105,.27,10),isRen?gold:shirt,arm,0,-.09);
    mesh(new THREE.CylinderGeometry(.09,.089,.35,10),skin,arm,0,-.35);
    if(isRen){
      const {palm}=pepperoniHand(arm,sign);
      palm.position.y=-.53;
      palm.rotation.z=Math.PI;
      palm.scale.setScalar(.32);
    }else ball(arm,skin,0,-.53,0,.11);
    arms.push(arm);
    const leg=group(body,sign*.17,.7);
    mesh(new THREE.CylinderGeometry(.15,.14,.32,10),shorts,leg,0,-.12);
    mesh(new THREE.CylinderGeometry(.09,.1,.3,10),skin,leg,0,-.39);
    ball(leg,cream,0,-.59,.055,.14,.103,.215);
    ball(leg,isRen?gold:teal,0,-.555,.086,.137,.1,.188);
    legs.push(leg);
  }
  ball(body,skin,0,1.57,.37,.047,.044,.05);
  let mouth;
  if(isRen){
    mouth=pepperoniMouth(body);
    mouth.position.set(0,1.429,.347);
    mouth.scale.set(.242,.12,.66);
    ball(body,blue,0,1.97,0,.434,.27,.438);
    ball(body,gold,0,1.968,.356,.39,.053,.29);
    ball(body,gold,0,2.242,0,.073,.04,.073);
    ball(body,cream,0,2.09,.395,.091,.087,.025);
    mesh(new THREE.CylinderGeometry(.32,.32,.077,16),gold,body,0,.82);
  }else{
    const smile=mesh(new THREE.TorusGeometry(.071,.014,6,12,Math.PI*.78),ink,body,0,1.52,.34);
    smile.rotation.z=-Math.PI*.89;
  }
  const ring=mesh(new THREE.RingGeometry(.56,.64,40),new THREE.MeshBasicMaterial({
    color:isRen?'#819fff':'#afffed',transparent:true,opacity:.9,depthWrite:false
  }),scene);
  ring.rotation.x=-Math.PI/2;
  ring.castShadow=false;
  root.scale.setScalar(1.29);
  function pose(x,y,z,angle,speed,time,dt,wave=false,celebrate=0){
    root.position.set(x,y,z);
    ring.position.set(x,.28,z);
    const turn=angle-root.rotation.y;
    root.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*Math.min(1,dt*11);
    const stride=Math.min(speed/4,1),step=Math.sin(time*11)*stride;
    if(mouth)mouth.scale.y=.114+.026*Math.sin(time*7)+stride*.028;
    body.position.y=.07*Math.abs(step)+.025*Math.sin(time*3);
    body.rotation.x=stride*.16;
    body.rotation.y=celebrate*Math.PI*2;
    for(let i=0;i<2;i++){
      const sign=i?1:-1;
      legs[i].rotation.x=sign*step*.74;
      arms[i].rotation.x=-sign*step*.77;
      arms[i].rotation.z=sign*(wave && i===1 ? 2.5+.32*Math.sin(time*9) : .24+stride*.38);
    }
  }
  return {root,ring,pose};
}

function makeLock(parent,face){
  const lock=group(parent,0,1.87,.46*face);
  lock.rotation.y=face===1?0:Math.PI;
  mesh(new THREE.TorusGeometry(.53,.14,10,32),lemon,lock,0,.47);
  box(lock,gold,0,-.21,0,1.65,1.24,.4);
  box(lock,lemon,0,.34,.21,1.54,.1,.025);
  ball(lock,ink,0,-.1,.21,.206,.206,.045);
  box(lock,ink,0,-.34,.22,.197,.42,.05);
  return lock;
}

export function makeWall(scene,side){
  const wall=group(scene);
  wall.rotation.y=side*Math.PI/2;
  const panels=[],posts=[],gates=[],locks=[makeLock(wall,-1),makeLock(wall,1)];
  const height=3.4;
  for(const sign of [-1,1]){
    const panel=box(wall,edge,0,height/2,0,1,height,.46);
    panels.push({panel,sign});
    const post=group(wall,sign*(HALF_GATE+.19));
    box(post,cream,0,1.94,0,.49,3.88,1.12);
    for(let i=0;i<4;i++)box(post,edge,0,.65+i*.84,0,.51,.32,1.14);
    box(post,darkTeal,0,3.87,0,.74,.27,1.32);
    posts.push(ball(post,gold,0,4.2,0,.36));
    const gate=group(wall);
    gates.push({gate,sign});
    box(gate,darkTeal,0,1.85,0,HALF_GATE,3.7,.55);
    for(let j=-1;j<=1;j++)box(gate,teal,j*.805,1.84,0,.75,3.5,.62);
    for(const y of [.33,3.38]){
      box(gate,darkTeal,0,y,0,HALF_GATE,.23,.68);
      for(const dx of [-.9,.9])ball(gate,gold,dx,y,0,.09,.09,.386);
    }
  }
  const slices=new THREE.InstancedMesh(disk,sliceSkin,30);
  slices.castShadow=slices.receiveShadow=true;
  slices.frustumCulled=false;
  wall.add(slices);
  const transform=new THREE.Object3D();
  let previousExtent=0,progress=0;
  function update(extent,unlocked,dt,cutaway){
    wall.scale.y=THREE.MathUtils.damp(wall.scale.y,cutaway?.33:1,13,dt);
    progress=unlocked?Math.min(1,progress+dt*4.6):0;
    for(const {gate,sign} of gates){
      gate.visible=progress<1;
      gate.scale.x=Math.max(.001,1-progress);
      gate.position.x=sign*HALF_GATE*(1+progress)/2;
    }
    for(const lock of locks){
      lock.visible=progress<.55;
      lock.scale.setScalar(Math.max(.001,1-progress*2));
    }
    for(const post of posts)post.material=unlocked?mint:gold;
    if(previousExtent===extent)return;
    previousExtent=extent;
    wall.position.set(Math.sin(wall.rotation.y)*extent,0,Math.cos(wall.rotation.y)*extent);
    const width=extent-HALF_GATE;
    let count=0;
    for(const {panel,sign} of panels){
      panel.scale.x=width;
      panel.position.x=sign*(extent+HALF_GATE)/2;
      for(let row=0;row<2;row++){
        for(let i=0;i*2.18<width-.1;i++){
          const w=Math.min(2.18,width-i*2.18);
          transform.position.set(sign*(HALF_GATE+i*2.18+w/2),row?2.69:1.12,0);
          transform.rotation.set(Math.PI/2,i+sign*row,0);
          const radius=Math.min(w*.55,row?.97:1.17);
          transform.scale.set(radius,row?.88:1.02,radius);
          transform.updateMatrix();
          slices.setMatrixAt(count++,transform.matrix);
        }
      }
    }
    slices.count=count;
    slices.instanceMatrix.needsUpdate=true;
  }
  return update;
}

const shine=new THREE.MeshBasicMaterial({color:'#fffccd'});
export function makeKey(scene,index){
  const pickup=group(scene);
  const halo=mesh(new THREE.RingGeometry(.92,1,48),lemon,pickup,0,.29);
  halo.rotation.x=-Math.PI/2;
  halo.castShadow=false;
  const key=group(pickup);
  // Ring, pepperoni center, shaft, and the two little teeth of a skeleton key.
  mesh(new THREE.TorusGeometry(.57,.151,10,32),gold,key,0,.67);
  const center=mesh(disk,sliceSkin,key,0,.67);
  center.scale.set(.49,.24,.49);
  center.rotation.x=Math.PI/2;
  box(key,gold,0,-.67,0,.31,1.55,.31);
  box(key,lemon,-.08,-.67,.16,.079,1.49,.012);
  box(key,gold,.25,-1.28,0,.63,.32,.31);
  box(key,gold,.195,-.78,0,.52,.22,.31);
  const sparkles=[];
  for(const side of [-1,1]){
    const star=group(pickup);
    ball(star,shine,0,0,0,.069,.28,.063);
    ball(star,shine,0,0,0,.21,.063,.063);
    sparkles.push(star);
  }
  return (item,camera,time)=>{
    pickup.visible=!item.taken;
    if(item.taken)return;
    pickup.position.set(item.x,0,item.z);
    const t=time*2.4+index;
    key.position.y=1.7+Math.sin(t)*.16;
    key.quaternion.copy(camera.quaternion);
    key.rotateZ(-.74+.11*Math.sin(t));
    key.rotateY(.4*Math.cos(t));
    for(let i=0;i<2;i++){
      const star=sparkles[i],phase=t+i*Math.PI;
      star.position.set(i?1.23:-1.23,1.89+.56*Math.sin(phase),.1);
      star.quaternion.copy(camera.quaternion);
      star.scale.setScalar(.59+.4*Math.sin(phase*3+i));
    }
  };
}

// A short shower of cheese, basil and confetti for pickups, tags and unlocks.
export function makeBurst(scene){
  const bits=new THREE.InstancedMesh(cube,cream,42);
  const transform=new THREE.Object3D();
  const colors=['#ffc321','#fff89f','#46ffbf','#ff7a45','#68bdff'];
  for(let i=0;i<bits.count;i++)bits.setColorAt(i,new THREE.Color(colors[i%colors.length]));
  bits.visible=false;
  bits.frustumCulled=false;
  scene.add(bits);
  let age=1;
  function pop(x,z,big){
    bits.position.set(x,0,z);
    bits.count=big?42:18;
    age=0;
  }
  function update(dt){
    bits.visible=age<1;
    if(!bits.visible)return;
    age+=dt;
    for(let i=0;i<bits.count;i++){
      const a=i*2.4,d=age*(1.44+i%5*.72);
      transform.position.set(d*Math.cos(a),1.3+age*(5+i%6)-10*age*age,d*Math.sin(a));
      transform.rotation.set(a+age*7,i+age*9,age*4);
      transform.scale.set(.21,.12,.072).multiplyScalar(Math.max(0,1-age*age));
      transform.updateMatrix();
      bits.setMatrixAt(i,transform.matrix);
    }
    bits.instanceMatrix.needsUpdate=true;
  }
  return {pop,update};
}
