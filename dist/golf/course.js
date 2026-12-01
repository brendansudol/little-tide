// Shared course rules, also used by the deterministic gameplay checks.
export const HOLES = [
  { id: 1, x: -13, z: 12, color: '#f07965', name: 'The first drop' },
  { id: 2, x: -15, z: -5, color: '#efa632', name: 'Round the bend' },
  { id: 3, x: 0, z: -17, color: '#ad8cd7', name: 'Rainbow run' },
  { id: 4, x: 16, z: -6, color: '#55bfc7', name: 'Duck lagoon' },
  { id: 5, x: 15, z: 12, color: '#ed819f', name: 'The far side' },
  { id: 6, x: 0, z: 7, color: '#7dba60', name: 'The happy return' },
];
export const MILL = { x: -1, z: -1, hubY: 3.4, radius: 3.05, headOffsetX: .6, speed: 1.05 };
export const TOWER={x:MILL.x,z:-4.2,front:-2,back:-6.4,halfWidth:2.2,doorHalfWidth:.95};
export const GRAMPY_SPEED=.68;
export const TOWER_WALLS=[
 {x:TOWER.x-2.05,z:TOWER.z,w:.3,d:4.4}, {x:TOWER.x+2.05,z:TOWER.z,w:.3,d:4.4},
 {x:TOWER.x,z:TOWER.back+.15,w:4.4,d:.3},
 {x:TOWER.x-1.575,z:TOWER.front,w:1.25,d:.35}, {x:TOWER.x+1.575,z:TOWER.front,w:1.25,d:.35},
];
export const insideTower=p=>Math.abs(p.x-TOWER.x)<1.65&&p.z<TOWER.front-.55&&p.z>TOWER.back+.55;
export const blockedByTower=(x,z,r=.28)=>TOWER_WALLS.some(w=>Math.abs(x-w.x)<w.w/2+r&&Math.abs(z-w.z)<w.d/2+r);
export function moveOnCourse(p,dx,dz){
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.15));
 for(let i=0;i<steps;i++){
  let x=p.x+dx/steps,z=p.z+dz/steps;
  if(!blockedByTower(x,p.z))p.x=x;if(!blockedByTower(p.x,z))p.z=z;
  const edge=Math.hypot(p.x/29,p.z/25);if(edge>1){p.x/=edge;p.z/=edge;}
 }
}
// A tiny visibility graph lets Grampy use the doorway and walk around the tower.
function clearTowerPath(a,b){
 return !TOWER_WALLS.some(w=>{
  let enter=0,leave=1;
  for(const [axis,half] of [['x',w.w/2+.28],['z',w.d/2+.28]]){
   const delta=b[axis]-a[axis],lo=w[axis]-half,hi=w[axis]+half;
   if(Math.abs(delta)<1e-9){if(a[axis]<=lo||a[axis]>=hi)return false;}
   else{const u=(lo-a[axis])/delta,v=(hi-a[axis])/delta;enter=Math.max(enter,Math.min(u,v));leave=Math.min(leave,Math.max(u,v));}
  }
  return enter<leave;
 });
}
const towerCorners=TOWER_WALLS.flatMap(w=>[-1,1].flatMap(x=>[-1,1].map(z=>({x:w.x+x*(w.w/2+.34),z:w.z+z*(w.d/2+.34)})))).filter(p=>!blockedByTower(p.x,p.z));
export function grampyWaypoint(from,to){
 if(clearTowerPath(from,to))return{x:to.x,z:to.z};
 const points=[from,to,...towerCorners],cost=points.map(()=>Infinity),prev=[],done=new Set();cost[0]=0;
 for(let n=0;n<points.length;n++){
  let at=-1;for(let i=0;i<points.length;i++)if(!done.has(i)&&(at<0||cost[i]<cost[at]))at=i;
  if(at<0||!Number.isFinite(cost[at]))break;if(at===1){let next=1;while(prev[next]!==0)next=prev[next];return{x:points[next].x,z:points[next].z};}
  done.add(at);for(let i=1;i<points.length;i++)if(!done.has(i)&&clearTowerPath(points[at],points[i])){const d=cost[at]+Math.hypot(points[i].x-points[at].x,points[i].z-points[at].z);if(d<cost[i]){cost[i]=d;prev[i]=at;}}
 }
 return{x:from.x,z:from.z};
}
function tickGrampy(s,dt){
 const g=s.grampy;g.moving=false;if(!g.active)return;
 g.pause=Math.max(0,g.pause-dt);if(g.pause>0)return;
 const distance=Math.hypot(s.x-g.x,s.z-g.z);
 if(s.mode==='walk'&&s.jumpY<.35&&distance<.85){g.pause=3;g.tags++;s.event='Grampy: “Tag! Still got it… just very slowly!”';return;}
 g.routeIn-=dt;if(g.routeIn<=0||!g.waypoint||Math.hypot(g.waypoint.x-g.x,g.waypoint.z-g.z)<.06){g.waypoint=grampyWaypoint(g,s);g.routeIn=.35;}
 const dx=g.waypoint.x-g.x,dz=g.waypoint.z-g.z,d=Math.hypot(dx,dz);if(d<.02)return;
 const step=Math.min(GRAMPY_SPEED*dt,d);moveOnCourse(g,dx/d*step,dz/d*step);g.yaw=Math.atan2(dx,dz);g.step+=step;g.moving=true;
}
export const START = { x: -13, z: 17 };
export const nextHole = index => (index + 1) % HOLES.length;
export function tubePoints(index) {
  const a=HOLES[index],b=HOLES[nextHole(index)],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),bend=index%2?1:-1;
  return [[a.x,.85,a.z],[a.x,-1.1,a.z],[a.x+dx*.18-dz/len*bend*2,-4.4,a.z+dz*.18+dx/len*bend*2],[(a.x+b.x)/2-dz/len*bend*3,-5-index*.13,(a.z+b.z)/2+dx/len*bend*3],[b.x-dx*.18-dz/len*bend*2,-4.4,b.z-dz*.18+dx/len*bend*2],[b.x,-1.1,b.z],[b.x,.85,b.z]];
}
export function clubHeads(time) {
  return Array.from({length:4},(_,i)=>{const a=time*MILL.speed+i*Math.PI/2;return{x:MILL.x+MILL.headOffsetX*Math.cos(a)-MILL.radius*Math.sin(a),y:MILL.hubY+MILL.headOffsetX*Math.sin(a)+MILL.radius*Math.cos(a),z:MILL.z};});
}
export function createState(){return{x:START.x,z:START.z,y:.08,mode:'walk',ride:null,flight:null,blockedHole:null,cooldown:0,visited:new Set([1]),rides:0,launches:0,jumpY:0,jumpV:0,towerInside:false,event:'',grampyWakes:0,grampyEscapes:0,grampy:{active:false,x:TOWER.x,z:TOWER.z-.7,yaw:0,step:0,moving:false,pause:0,tags:0,routeIn:0,waypoint:null}};}
export function canEnter(state,index){return state.mode==='walk'&&state.cooldown<=0&&state.blockedHole!==index&&state.jumpY<.15;}
export function enterHole(state,index){if(!canEnter(state,index))return false;if(state.grampy.active){state.grampy.active=false;state.grampy.moving=false;state.grampyEscapes++;state.event='Whoosh! Grampy disappeared. Secret tubes win again!';}state.towerInside=false;state.mode='tube';state.ride={from:index,to:nextHole(index),elapsed:0,duration:4.6};state.visited.add(HOLES[index].id);state.jumpY=state.jumpV=0;return true;}
export function startFlight(state){if(state.mode!=='walk'||state.cooldown>0)return false;state.mode='flight';state.flight={fromX:state.x,fromZ:state.z,toX:18,toZ:12,elapsed:0,duration:3.2};state.launches++;state.jumpY=state.jumpV=0;return true;}
export function tickState(state,dt,time,input={x:0,z:0,run:false},sampleTube){
  state.cooldown=Math.max(0,state.cooldown-dt);
  if(state.mode==='tube'){
    const r=state.ride;r.elapsed+=dt;const t=Math.min(r.elapsed/r.duration,1),p=sampleTube(r.from,t);state.x=p.x;state.y=p.y-.77;state.z=p.z;
    if(t===1){state.mode='emerge';r.elapsed=0;state.visited.add(HOLES[r.to].id);state.rides++;}return;
  }
  if(state.mode==='emerge'){
    const r=state.ride;r.elapsed+=dt;const t=Math.min(r.elapsed/.8,1),h=HOLES[r.to];state.x=h.x;state.z=h.z+1.9*t;state.y=.08+Math.sin(t*Math.PI)*1.9;
    if(t===1){state.mode='walk';state.blockedHole=r.to;state.cooldown=1.1;state.ride=null;}return;
  }
  if(state.mode==='flight'){
    tickGrampy(state,dt);
    const f=state.flight;f.elapsed+=dt;const t=Math.min(f.elapsed/f.duration,1);state.x=f.fromX+(f.toX-f.fromX)*t;state.z=f.fromZ+(f.toZ-f.fromZ)*t;state.y=.08+Math.sin(Math.PI*t)*12;
    if(t===1){state.mode='walk';state.cooldown=1.5;state.flight=null;state.visited.add(5);}return;
  }
  if(state.blockedHole!==null){const h=HOLES[state.blockedHole];if(Math.hypot(state.x-h.x,state.z-h.z)>1.7)state.blockedHole=null;}
  const mag=Math.hypot(input.x,input.z),speed=input.run?7:4.8;
  if(mag>.01)moveOnCourse(state,input.x/Math.max(1,mag)*speed*dt,input.z/Math.max(1,mag)*speed*dt);
  if(state.jumpV!==0||state.jumpY>0){state.jumpY+=state.jumpV*dt;state.jumpV-=13*dt;if(state.jumpY<0){state.jumpY=0;state.jumpV=0;}}state.y=.08+state.jumpY;
  for(let i=0;i<HOLES.length;i++){const h=HOLES[i],d=Math.hypot(state.x-h.x,state.z-h.z);if(d<4.4)state.visited.add(h.id);if(d<.69&&canEnter(state,i)){enterHole(state,i);return;}}
  if(state.cooldown<=0&&Math.abs(state.z-MILL.z)<.85&&clubHeads(time).some(h=>Math.hypot(h.x-state.x,h.y-(state.y+.8))<1.05)){startFlight(state);return;}
  const inside=insideTower(state);
  if(inside&&!state.towerInside&&!state.grampy.active){
    Object.assign(state.grampy,{active:true,x:TOWER.x,z:TOWER.z-.7,yaw:0,step:0,pause:1.4,routeIn:0,waypoint:null});state.grampyWakes++;state.event='You found Grampy! He’s taking his time… escape into any hole!';
  }
  state.towerInside=inside;tickGrampy(state,dt);
}
