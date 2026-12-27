// Play pauses on the pizza while Ren tries to take a bite.
export const TIE_SECONDS=12;
export const GULP_SECONDS=1.15;
export const ESCAPE_SECONDS=1.85;
export const FLICK_SECONDS=3.05;
export const SPICE_URL='../spice/?from=pepperoni';
export const SAVE_KEY='little-tide-pepperoni';

export function startBite(){
  return {mode:'gulp',age:0,remaining:TIE_SECONDS,knots:[null,null,null],paused:false};
}

function enter(bite,mode){
  bite.mode=mode;
  bite.age=0;
}

export function tieNoodle(bite,index){
  if(bite.mode!=='tie' || bite.paused || bite.knots[index]!==null)return false;
  bite.knots[index]=0;
  if(bite.knots.every(t=>t!==null))enter(bite,'escape');
  return true;
}

export function startFlick(bite){
  if(bite.mode==='tie' && !bite.paused)enter(bite,'flick');
}

export function tickBite(bite,dt){
  if(bite.paused)return;
  bite.age+=dt;
  for(let i=0;i<bite.knots.length;i++){
    if(bite.knots[i]!==null)bite.knots[i]+=dt;
  }
  switch(bite.mode){
    case 'gulp':
      if(bite.age>=GULP_SECONDS)enter(bite,'tie');
      break;
    case 'tie':
      bite.remaining=Math.max(0,bite.remaining-dt);
      if(!bite.remaining)startFlick(bite);
      break;
    case 'escape':
      if(bite.age>=ESCAPE_SECONDS)enter(bite,'free');
      break;
    case 'flick':
      if(bite.age>=FLICK_SECONDS)enter(bite,'travel');
      break;
  }
}

export function freePlayer(state){
  state.vx=state.vz=state.jumpY=state.jumpV=0;
  state.ren.rest=5;
  state.ren.speed=0;
  state.ren.ready=false;
  state.events.length=0;
}

export function savePizza(state){
  return {open:[...state.open],taken:state.keys.map(k=>k.taken)};
}

// Only progress travels. Start the next chase on the roomy, open pizza.
export function restorePizza(state,saved){
  const flags=list=>Array.isArray(list) && list.length===4 && list.every(b=>typeof b==='boolean');
  if(!flags(saved?.open) || !flags(saved?.taken))return false;
  const held=saved.taken.filter(Boolean).length-saved.open.filter(Boolean).length;
  if(held<0)return false;
  state.open=[...saved.open];
  state.keys.forEach((k,i)=>k.taken=saved.taken[i]);
  state.held=held;
  state.ren.headStart=4;
  return true;
}
