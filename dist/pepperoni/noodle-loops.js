const TURN=2*Math.PI;
const ARROWS=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'];

// Freeze the guides at the start of a stroke. A bobbing tomato must never
// wind the loop for a stationary finger. Distances are in guide radii.
export function startLoop(guides){
  return guides.map(guide=>({...guide,last:null}));
}

export function traceLoop(guides,x,y){
  for(const g of guides){
    const dx=(x-g.x)/g.radius,dy=(y-g.y)/g.radius;
    const distance=Math.hypot(dx,dy);
    if(distance<.19 || distance>2.05){
      g.last=null;
      continue;
    }
    const last=g.last;
    // Signed turns cancel when a child retraces an arc. A line cutting
    // across the tomato's center isn't half a circle.
    const angle=last?Math.atan2(last.x*dy-last.y*dx,last.x*dx+last.y*dy):0;
    if(!last || Math.abs(angle)>2.18){
      g.turn=0;
      g.startX=dx;
      g.startY=dy;
      g.minX=g.maxX=dx;
      g.minY=g.maxY=dy;
    }else{
      g.turn+=angle;
      g.minX=Math.min(g.minX,dx);g.maxX=Math.max(g.maxX,dx);
      g.minY=Math.min(g.minY,dy);g.maxY=Math.max(g.maxY,dy);
    }
    g.last={x:dx,y:dy};
    // Allow a small gap and uneven strokes, but require a real loop in
    // both dimensions. A tiny scribble in the middle doesn't count.
    const nearStart=Math.hypot(dx-g.startX,dy-g.startY)<.9;
    const turns=Math.abs(g.turn)/TURN;
    const complete=turns>=1 || (turns>=.88 && nearStart);
    if(complete && g.maxX-g.minX>.94 && g.maxY-g.minY>.94)return g.index;
  }
  return -1;
}

// Mouse, pen, touch and keyboard all feed the same loop detector. Take the
// measurements just once per stroke, even on high-frequency stylus input.
export function setupLoops(panel,targets,onKnot,onMiss){
  const trail=panel.querySelector('polyline');
  const tip=panel.querySelector('circle');
  let stroke=null;
  function clear(){
    stroke=null;
    trail.setAttribute('points','');
    tip.setAttribute('r','0');
  }
  function begin(pointer){
    const guides=[];
    targets.forEach((target,index)=>{
      if(target.classList.contains('tied'))return;
      const {x,y,width}=target.getBoundingClientRect();
      const radius=width/2;
      guides.push({index,x:x+radius,y:y+radius,radius});
    });
    stroke={pointer,guides:startLoop(guides),points:[],angle:null};
  }
  function add(x,y){
    const points=stroke.points;
    if(points.length && Math.hypot(x-points[points.length-2],y-points[points.length-1])<1)return;
    points.push(x,y);
    if(points.length>480)points.splice(0,2);
    const index=traceLoop(stroke.guides,x,y);
    if(index!==-1){
      clear();
      onKnot(index);
    }
  }
  function paint(){
    if(!stroke)return;
    const {points}=stroke;
    trail.setAttribute('points',points.join(' '));
    tip.setAttribute('cx',points[points.length-2]);
    tip.setAttribute('cy',points[points.length-1]);
    tip.setAttribute('r','5');
  }
  function sample(e){
    if(stroke?.pointer!==e.pointerId)return;
    for(const point of e.getCoalescedEvents?.()??[]){
      add(point.clientX,point.clientY);
      if(!stroke)return;
    }
    add(e.clientX,e.clientY);
    paint();
  }
  panel.addEventListener('pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary || stroke?.pointer!=null)return;
    panel.setPointerCapture(e.pointerId);
    begin(e.pointerId);
    sample(e);
  });
  panel.addEventListener('pointermove',sample);
  panel.addEventListener('pointerup',e=>{
    if(stroke?.pointer!==e.pointerId)return;
    sample(e);
    if(stroke){clear();onMiss();}
  });
  for(const event of ['pointercancel','lostpointercapture']){
    panel.addEventListener(event,e=>{if(stroke?.pointer===e.pointerId)clear();});
  }
  panel.ownerDocument.defaultView.addEventListener('blur',clear);

  function arrow(key){
    const next=ARROWS.indexOf(key);
    if(next<0 || stroke?.pointer!=null)return;
    if(!stroke)begin(null);
    const g=stroke.guides[0];
    const prev=stroke.angle;
    const delta=prev===null?0:(next-prev+4)%4;
    if(delta===2){clear();onMiss();return;}
    stroke.angle=next;
    const step=delta===3?-1:delta;
    for(let i=0;i<=8 && stroke;i++){
      const angle=(next-step*(1-i/8))*TURN/4;
      add(g.x+Math.cos(angle)*g.radius,g.y+Math.sin(angle)*g.radius);
    }
    paint();
  }
  return {clear,arrow};
}
