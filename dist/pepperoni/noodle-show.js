import * as THREE from '../vendor/three.module.js';
import {ball,group,mat,mesh,makeKid,pepperoniHand,pepperoniMouth,sliceSkin} from './pizza-art.js?v=knots-1';
import {GULP_SECONDS,ESCAPE_SECONDS,FLICK_SECONDS,TIE_SECONDS} from './spaghetti.js?v=knots-1';

const tau=2*Math.PI;
const ease=(x,start=0,end=1)=>THREE.MathUtils.smoothstep(x,start,end);
const mix=THREE.MathUtils.lerp;
const pasta=mat('#ffc035',{roughness:.4,emissive:'#662900'});
const gold=mat('#ffb219'),cream=mat('#fff6d6'),cap=mat('#1943d5');
const skin=mat('#c97b51'),freckle=mat('#ac4c2d'),hair=mat('#3d211e');
const ink=mat('#231934'),basil=mat('#70b62f'),tomato=mat('#ee341d',{roughness:.34});
const bright=new THREE.MeshBasicMaterial({color:'#fff7b9'});
const elbow=new THREE.CylinderGeometry(.45,.53,1,16);
const round=new THREE.SphereGeometry(1,56,36);

function oval(parent,m,x,y,z,w,h,d){
  const o=mesh(round,m,parent,x,y,z);
  o.scale.set(w,h,d);
  return o;
}

function tube(points,radius){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve,72,radius,9,false);
}

// The strand actually loops over, under and back through itself. Interpolate
// two matching tubes on the GPU so a knot never needs new geometry per frame.
function makeStrand(parent,i){
  const side=i-1;
  const strand=group(parent,side*2.31,side?-.48:0,3.3);
  const loose=tube([[0,1.26,0],[-.4,.99,0],[-.47,.62,0],[.35,.21,0],
    [.43,-.23,0],[-.31,-.71,0],[0,-1.22,0]],.116);
  const tied=tube([[0,1.26,0],[-.17,.89,0],[-.62,.27,-.18],[-.57,-.21,-.13],
    [0,-.51,.19],[.62,-.31,.21],[.76,.19,.08],[.45,.5,-.12],
    [-.28,.52,.17],[-.76,.2,.19],[-.68,-.25,.17],[-.23,-.57,-.12],
    [.34,-.32,-.21],[.36,.22,.17],[.15,.36,.26],[-.08,.23,.27],[0,-.95,.27]],.133);
  for(const attribute of ['position','normal'])loose.morphAttributes[attribute]=[tied.attributes[attribute]];
  const noodle=mesh(loose,pasta,strand);
  const end=group(strand,0,-1.22,.28);
  const fruit=oval(end,tomato,0,0,0,.524,.48,.44);
  const halo=mesh(new THREE.TorusGeometry(.537,.043,8,42),bright,end);
  for(const sign of [-1,1]){
    ball(end,basil,.121*sign,.466,.13,.203,.085,.09).rotation.z=sign*.46;
  }
  return {strand,end,update(age,t){
    const u=age===null?0:ease(age,0,.52);
    const pull=Math.sin(u*Math.PI);
    noodle.morphTargetInfluences[0]=u;
    strand.rotation.y=pull*.49;
    strand.rotation.z=(1-u)*Math.sin(3*t+i*1.78)*.094;
    end.position.set(0,mix(-1.22,-.95,u),mix(0,.27,u)+.09);
    end.rotation.y=-strand.rotation.y;
    end.scale.setScalar(1+.2*pull-.31*u);
    fruit.material=u>.5?basil:tomato;
    halo.scale.setScalar(1+.057*Math.sin(t*6+i)*(1-u));
  }};
}

function makeRen(scene){
  const head=group(scene);
  oval(head,cap,0,-6.45,-1,4.15,3.9,1.1);
  oval(head,gold,0,-4.32,-.5,2.25,.65,1.26);
  oval(head,skin,0,.22,0,5.06,4.45,1.68);
  oval(head,hair,0,1.84,-.03,4.98,3.1,1.47);
  const eyes=[],hands=[];
  for(const side of [-1,1]){
    oval(head,skin,4.79*side,.2,-.25,.74,1.04,.44);
    oval(head,freckle,4.97*side,.18,.19,.32,.57,.13);
    oval(head,hair,side*4.26,2,.85,.45,1.18,.34).rotation.z=side*.38;
    for(let j=0;j<3;j++)ball(head,freckle,side*(3.59+j*.28),1.37-.18*(j%2),1.3,.084);
    const eye=group(head,side*1.54,2.32,1.65);
    oval(eye,cream,0,0,0,.65,.72,.33);
    oval(eye,ink,-.084*side,-.106,.26,.403,.49,.18);
    ball(eye,bright,-.11*side-.12,.084,.416,.107);
    eyes.push(eye);

    const {palm,fingers}=pepperoniHand(scene,side);
    const arm=mesh(elbow,skin,scene);
    const sleeve=ball(scene,gold,0,0,0,.95,.89,.94);
    hands.push({palm,arm,sleeve,fingers,side});
  }
  oval(head,cap,0,3.5,.14,4.73,1.43,1.84);
  oval(head,gold,0,3.25,1.97,4.71,.33,1.38);
  oval(head,cream,0,4.11,1.97,.617,.617,.14);
  const patch=mesh(new THREE.CylinderGeometry(.46,.46,.1,32),sliceSkin,head,0,4.11,2.13);
  patch.rotation.x=Math.PI/2;
  oval(head,skin,0,1.76,2,.4,.33,.37);
  const jaw=group(head,0,-1,0);
  const inside=group(jaw,0,1,0);
  const mouth=pepperoniMouth(inside);
  mouth.position.set(0,-1,2.14);
  mouth.scale.set(4.1,2.37,2.4);

  // A bed of spaghetti curls just inside the lip.
  for(let i=0;i<8;i++){
    const points=[];
    for(let j=0;j<=24;j++){
      const x=j/3-4;
      const y=-1-Math.sqrt(Math.max(0,1-x*x/16))*1.93;
      points.push([x,y+.18*Math.sin(j*.94+i*2)+i*.059,2.47+i*.056]);
    }
    mesh(tube(points,.068),i%3?pasta:gold,inside);
  }
  const strands=[0,1,2].map(i=>makeStrand(inside,i));
  return {head,jaw,eyes,hands,strands};
}

function makeBackdrop(scene){
  const rays=group(scene,0,0,-7),ray=new THREE.MeshBasicMaterial({color:'#ffb64c',toneMapped:false});
  for(let i=0;i<16;i++){
    const geometry=new THREE.CircleGeometry(60,5,i*tau/16,tau/32);
    mesh(geometry,ray,rays);
  }
  const garnish=group(scene,0,0,-5);
  const slice=new THREE.CylinderGeometry(.63,.63,.15,32);
  for(let i=0;i<42;i++){
    const a=i*2.4,d=6.1+i%7*.87,x=Math.cos(a)*d,y=Math.sin(a)*d;
    const item=i%3===0?mesh(slice,sliceSkin,garnish,x,y):
      i%3===1?ball(garnish,basil,x,y,0,.17,.43,.1):ball(garnish,bright,x,y,0,.055,.27,.07);
    item.rotation.set(1.06+i*.014,.35,i);
  }
  return {rays,garnish};
}

function animateHands(hands,t,width,wind,snap,fall){
  for(const {palm,fingers,arm,sleeve,side} of hands){
    const reach=side===1?wind:0;
    const x=Math.min(width/2-1,6.26)*side;
    const y=-1.31+.21*Math.sin(t*3+side);
    const scale=mix(1.62,1.08,reach);
    palm.scale.setScalar(scale);
    palm.position.set(mix(x,.16,reach),mix(y,-5.03+snap*2,reach)-fall,4.3);
    palm.rotation.z=mix(side*(.27+.1*Math.sin(4*t)),.11,reach);
    for(const [i,finger] of fingers.entries()){
      const curl=i===1?1.36-1.53*snap:.94;
      finger.rotation.x=reach*curl;
      finger.rotation.z=(1-i)*(.34+.066*Math.sin(5*t));
    }
    const shoulder=sleeve.position.set(side*3.16,-5.08-fall,1.5);
    const delta=palm.position.clone().sub(shoulder);
    delta.z-=.46;
    arm.position.copy(shoulder).addScaledVector(delta,.5);
    arm.scale.y=delta.length();
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
}

// The destination appears behind the flying explorer. Two sauce bottles
// mark the entrance as he sails over the rim and drops into the swirl.
function makePortal(scene){
  const portal=group(scene,0,-.24,-3);
  const swirl=group(portal);
  const red=mat('#c62213');
  mesh(new THREE.CircleGeometry(3.46,72),red,swirl);
  mesh(new THREE.TorusGeometry(3.46,.19,12,72),gold,swirl);
  for(let i=0;i<3;i++){
    const points=[];
    for(let j=0;j<=60;j++){
      const a=j*.073+tau*i/3,r=.27+j*.048;
      points.push([r*Math.cos(a),r*Math.sin(a),.04]);
    }
    mesh(tube(points,.115),gold,swirl);
  }
  for(const side of [-1,1]){
    const bottle=group(portal,side*3.73,0,1);
    bottle.rotation.z=side*.36;
    const sauce=side===1?gold:tomato;
    mesh(new THREE.CylinderGeometry(.68,.77,2.32,24),sauce,bottle);
    oval(bottle,sauce,0,1.08,0,.68,.65,.68);
    mesh(new THREE.CylinderGeometry(.52,.52,.34,24),cream,bottle,0,1.64);
    mesh(new THREE.CylinderGeometry(.1,.31,.84,24),cream,bottle,0,2.2);
    oval(bottle,cream,0,0,.69,.53,.63,.09);
    for(const x of [-.17,.17])ball(bottle,ink,x,.09,.79,.071,.105,.075);
    const smile=mesh(new THREE.TorusGeometry(.165,.038,8,16,Math.PI),ink,bottle,0,-.08,.8);
    smile.rotation.z=Math.PI;
  }
  return {portal,swirl};
}

export function makeNoodleShow(targets){
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,65);
  const {head,jaw,eyes,hands,strands}=makeRen(scene);
  const {rays,garnish}=makeBackdrop(scene);
  const {portal,swirl}=makePortal(scene);
  const kid=makeKid(scene,false);
  kid.ring.visible=false;
  const sun=new THREE.DirectionalLight('#ffefd7',2.3);
  sun.position.set(-4,7,9);
  scene.add(sun,new THREE.HemisphereLight('#fffbe8','#ffa36a',2.18));
  scene.background=new THREE.Color('#ff973c');
  camera.position.z=22;
  camera.updateMatrixWorld();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const point=new THREE.Vector3();
  let width,height,titleHalfWidth;
  function resize(){
    const scale=Math.min(innerWidth/12.45,innerHeight/13.55);
    width=innerWidth/scale;
    height=innerHeight/scale;
    titleHalfWidth=Math.min(innerWidth*.45,235)/scale;
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
    camera.updateProjectionMatrix();
    document.documentElement.style.setProperty('--noodle-unit',scale+'px');
  }
  resize();
  function render(renderer,bite,time,dt){
    const {mode,age,knots}=bite;
    const t=reduced.matches?0:time;
    const gulp=mode==='gulp'?ease(age/GULP_SECONDS):1;
    const win=mode==='escape'?age/ESCAPE_SECONDS:0;
    const flick=mode==='flick'?age/FLICK_SECONDS:0;
    const wind=ease(flick,0,.23),snap=ease(flick,.24,.33);
    const flight=ease(flick,.3,1),spring=ease(win,.27,1);
    const fall=ease(flick,.32,.62)*(height*.6+6);
    const chomp=mode==='tie' && !reduced.matches?
      Math.pow(Math.max(0,Math.sin(age*3.5)),6)*(.14+.13*(1-bite.remaining/TIE_SECONDS)):0;
    jaw.scale.y=(.46+.54*gulp)*(1-chomp);
    head.position.y=-fall+Math.sin(t*3)*.046;
    head.rotation.z=reduced.matches?0:Math.sin(win*35)*.07;
    head.scale.setScalar(reduced.matches?1:.69+.31*gulp);
    eyes.forEach(eye=>eye.scale.y=win>.29?.12:1-.86*Math.pow(Math.max(0,Math.cos(2.1*t)),64));
    animateHands(hands,t,width,wind,snap,fall);
    rays.rotation.z=t*.035;
    garnish.rotation.z=t*-.064+flight*1.12;
    garnish.scale.setScalar(1+Math.sin(flight*Math.PI)*.57);
    // Let the ingredients drift around the caption without covering its text.
    for(const item of garnish.children){
      item.getWorldPosition(point);
      item.visible=point.y<4.36 || Math.abs(point.x)>titleHalfWidth+.78;
    }
    portal.visible=flick>.44;
    portal.scale.setScalar(ease(flick,.44,.76));
    swirl.rotation.z=reduced.matches?0:-flight*tau;
    for(let i=0;i<3;i++){
      const strand=strands[i];
      strand.update(knots[i],t);
      if(mode==='tie'){
        strand.end.getWorldPosition(point).project(camera);
        targets[i].style.left=(point.x+1)*50+'%';
        targets[i].style.top=(1-point.y)*50+'%';
      }
    }
    // Ren slurps the little explorer in, then either sneezes him free or
    // catches him on a curled fingertip before the spring-loaded launch.
    const flyY=flight*1.53+Math.sin(flight*Math.PI)*2.74;
    const x=(1-gulp)*-3.8+Math.sin(flight*tau)*1.66+Math.sin(spring*tau)*1.32;
    const y=-3.61+chomp*2.48+(1-gulp)*1.1+Math.sin(gulp*Math.PI)*2.6-wind*.76+snap*2.6+flyY+spring*4.4;
    kid.pose(x,y,5.41,0,3,t,dt,true);
    kid.root.scale.setScalar((.72+1.34*(1-gulp)+spring*2+Math.sin(flight*Math.PI)*.62)*(1-ease(flight,.68,1)));
    kid.root.rotation.z=reduced.matches?0:tau*(flight+spring)+.08*Math.sin(t*4);
    renderer.render(scene,camera);
  }
  return {resize,render};
}
