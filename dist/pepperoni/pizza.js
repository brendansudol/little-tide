// Sauce has momentum; pepperoni gives the player a little traction.
export const RADIUS = 26;
export const PERIOD = 28;
export function wallState(time) {
  const phase = ((time % PERIOD) + PERIOD) % PERIOD;
  const smooth = t => t*t*(3-2*t);
  if (phase < 6) return {extent:17, label:'Room to roam', phase:'open', remaining:6-phase};
  if (phase < 16) return {extent:17-12*smooth((phase-6)/10), label:'Pepperoni squeeze!', phase:'closing', remaining:16-phase};
  if (phase < 19) return {extent:5, label:'A little tight in here…', phase:'hold', remaining:19-phase};
  if (phase < 26) return {extent:5+12*smooth((phase-19)/7), label:'Opening back up', phase:'opening', remaining:26-phase};
  return {extent:17, label:'Room to roam', phase:'open', remaining:PERIOD-phase+6};
}
// Each side is rotated a quarter turn from the last, just like the meshes.
export const SIDES = [
  {axis:'z',cross:'x',sign:1}, {axis:'x',cross:'z',sign:1},
  {axis:'z',cross:'x',sign:-1}, {axis:'x',cross:'z',sign:-1}
];
const CLEARANCE=.75, HALF_PASSAGE=2, CRUST=RADIUS-.7;
export const HALF_GATE=HALF_PASSAGE+.5;
const clamp=(x,max)=>Math.max(-max,Math.min(max,x));

export function createState() {
  return {
    x:0,z:6,vx:0,vz:0,jumpY:0,jumpV:0,bumped:false,
    keys:[[-6,6],[6,4.8],[5.8,-6.5],[-7,-6]].map(([x,z])=>({x,z,homeX:x,homeZ:z,taken:false})),
    held:0, open:SIDES.map(()=>false), outside:false, passage:null, needsKey:false,
    ren:{x:-4,z:-1,speed:0,rest:0,tags:0,ready:true,headStart:1,tagX:0,tagZ:0},
    events:[]
  };
}

function updateKeys(s,extent) {
  // Slide the keys away from the walls before they can get buried.
  for(const key of s.keys){
    if(key.taken)continue;
    key.x=clamp(key.homeX,extent-1.8);
    key.z=clamp(key.homeZ,extent-1.8);
    if(!s.outside && Math.hypot(s.x-key.x,s.z-key.z)<1.48){
      key.taken=true;
      s.held++;
      s.events.push('key');
    }
  }
}

function resolveWalls(s,extent,input,dt) {
  s.bumped=false;
  s.needsKey=false;
  const radius=Math.hypot(s.x,s.z);
  if(radius>CRUST){
    const nx=s.x/radius,nz=s.z/radius,outward=Math.max(0,s.vx*nx+s.vz*nz);
    s.x=CRUST*nx;s.z=CRUST*nz;
    s.vx-=outward*nx;s.vz-=outward*nz;
  }
  const nearest=Math.abs(s.z)>Math.abs(s.x)?(s.z>0?0:2):(s.x>0?1:3);
  const side=s.passage??nearest;
  const {axis,cross,sign}=SIDES[side];
  const depth=sign*s[axis]-extent;
  const toward=sign*(s.outside?-1:1);
  // Help a straight approach glide past the posts, even on slippery sauce.
  if((s.held || s.open[side]) && Math.abs(depth)<3 && Math.abs(s[cross])<HALF_GATE+.25 &&
      input[axis]*toward>.3 && Math.abs(input[cross])<.33){
    s[cross]*=Math.exp(-2.6*dt);
    s['v'+cross]*=Math.exp(-6*dt);
  }
  const aligned=Math.abs(s[cross])<=HALF_PASSAGE;
  if(aligned && Math.abs(depth)<2.45 && !s.open[side]){
    s.needsKey=s.held===0;
    // Don't spend a key just because a moving wall passed the player.
    if(s.held && (input[axis]*toward>.08 || s['v'+axis]*toward>1)){
      s.held--;
      s.open[side]=true;
      s.events.push('unlock');
    }
  }
  if(s.open[side] && (aligned || s.passage!==null)){
    // Keep the player between the jambs until clear, even if the wall
    // reverses while they're halfway through the doorway.
    if(Math.abs(depth)<CLEARANCE){
      s.passage=side;
      if(!aligned){s[cross]=clamp(s[cross],HALF_PASSAGE);s['v'+cross]=0;}
    }else s.passage=null;
    if(depth>0 && !s.outside)s.events.push('escape');
    s.outside=depth>0;
    return;
  }
  if(s.outside){
    if(depth < CLEARANCE){
      s[axis]=sign*(extent+CLEARANCE);
      s['v'+axis]=sign*Math.max(0,s['v'+axis]*sign);
      s.bumped=true;
    }
    return;
  }
  const edge=extent-CLEARANCE;
  for(const a of ['x','z']){
    if(Math.abs(s[a])>edge){
      const dir=Math.sign(s[a]);
      s[a]=dir*edge;
      s['v'+a]=-dir*Math.max(2,Math.abs(s['v'+a])*.5);
      s.bumped=true;
    }
  }
}

function chase(s,dt,extent){
  const r=s.ren,edge=extent-1;
  r.rest=Math.max(0,r.rest-dt);
  r.headStart=Math.max(0,r.headStart-dt);
  r.x=clamp(r.x,edge);r.z=clamp(r.z,edge);
  const dx=s.x-r.x,dz=s.z-r.z,d=Math.hypot(dx,dz);
  if(d>2.75 || Math.hypot(s.x-r.tagX,s.z-r.tagZ)>2.5)r.ready=true;
  let x=r.x,z=r.z;
  if(!r.ready && d<2.15){
    // Hop back after a tag. Pick a spot inside the walls, even in a corner.
    let ux=d?-dx/d:1,uz=d?-dz/d:0;
    if(Math.max(Math.abs(s.x+ux*2.15),Math.abs(s.z+uz*2.15))>edge){
      const radius=Math.hypot(s.x,s.z);
      ux=-s.x/radius;uz=-s.z/radius;
    }
    const tx=s.x+ux*2.15-r.x,tz=s.z+uz*2.15-r.z;
    const step=Math.min(1,dt*5/(Math.hypot(tx,tz)||1));
    x+=tx*step;z+=tz*step;
  }else if(r.ready && !r.rest && !r.headStart){
    const step=Math.min(3.15*dt,Math.max(0,d-(s.outside?3.25:.93)));
    x+=dx*step/(d||1);z+=dz*step/(d||1);
  }
  x=clamp(x,edge);z=clamp(z,edge);
  r.speed=Math.hypot(x-r.x,z-r.z)/(dt||1);
  r.x=x;r.z=z;
  if(!s.outside && r.ready && !r.rest && !r.headStart && d<1.32 && s.jumpY<.7){
    r.tags++;
    r.tagX=s.x;r.tagZ=s.z;
    r.rest=2.5;
    r.ready=false;
    s.events.push('tag');
  }
}

export function tickPlayer(s, dt, time, input, toppings) {
  s.events.length=0;
  const magnitude=Math.hypot(input.x,input.z), traction=toppings.some(p=>Math.hypot(s.x-p.x,s.z-p.z)<p.r);
  const friction=s.jumpY>0?.3:traction?5.5:1.1, acceleration=traction?27:11;
  const decay=Math.exp(-friction*dt);
  s.vx=s.vx*decay+input.x/Math.max(1,magnitude)*acceleration*(1-decay)/friction;
  s.vz=s.vz*decay+input.z/Math.max(1,magnitude)*acceleration*(1-decay)/friction;
  const speed=Math.hypot(s.vx,s.vz),limit=8;
  if(speed>limit){s.vx*=limit/speed;s.vz*=limit/speed;}
  s.x+=s.vx*dt;s.z+=s.vz*dt;
  const {extent}=wallState(time);
  updateKeys(s,extent);
  resolveWalls(s,extent,input,dt);
  if(s.jumpY>0||s.jumpV>0){s.jumpY+=s.jumpV*dt;s.jumpV-=14*dt;if(s.jumpY<=0){s.jumpY=0;s.jumpV=0;}}
  chase(s,dt,extent);
  return traction;
}
export function jump(s){if(s.jumpY===0)s.jumpV=5.8;}
