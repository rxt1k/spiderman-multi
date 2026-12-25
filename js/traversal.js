/* Original V4 traversal: a unilateral cable constraint, momentum pumping,
 * predictive facade selection and continuous capsule-vs-city collision.
 * Uses game globals only when called; no extra renderer or assets. */
const TR4=(()=>{
 const A={age:0,side:0,low:0,lock:0,launch:0,flight:0,prevY:0,passed:false,last:null,blocked:0,reel:0,pending:0,roll:0,course:0,courseOn:false,occlusion:0,occlusionT:0};
 let V0,V1,V2,V3,V4,castBox,from,normal,headingV,goal,dir,target;
 function init(){if(V0)return;V0=new T.Vector3();V1=new T.Vector3();V2=new T.Vector3();V3=new T.Vector3();V4=new T.Vector3();from=new T.Vector3();normal=new T.Vector3();headingV=new T.Vector3();goal=new T.Vector3();dir=new T.Vector3();target=new T.Vector3();castBox={}}
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 function begin(){A.course=yaw;A.courseOn=true}
 function steer(){if(!K.KeyE){A.courseOn=false;return}if(!A.courseOn)begin();if(lookT>.03||K.ArrowLeft||K.ArrowRight)A.course=yaw}
 function wish(out,ix,iz,allowMomentum=true){
  const a=A.courseOn&&K.KeyE?A.course:yaw;
  let x=Math.cos(a)*ix-Math.sin(a)*iz,z=-Math.sin(a)*ix-Math.cos(a)*iz;
  if(Math.hypot(x,z)<.15){if(allowMomentum&&!A.courseOn&&Math.hypot(v.x,v.z)>8){x=v.x;z=v.z}else{x=-Math.sin(a);z=-Math.cos(a)}}
  return out.set(x,0,z).normalize();
 }
 function groundAt(x,z,y){let gy=0;for(const b of near1(x,z)){if(b.h<=y+.25&&x>b.x0-.65&&x<b.x1+.65&&z>b.z0-.65&&z<b.z1+.65)gy=Math.max(gy,b.h)}return gy}
 function clearLine(o,a,boxes,owner){
  V2.copy(a).sub(o);const d=V2.length();if(d<6)return false;V2.divideScalar(d);
  for(const b of boxes){if(b===owner)continue;const t=rb(o,V2,b,d);if(t>.12&&t<d-1.05)return false}
  return true;
 }
 // Score actual exposed wall faces, not arbitrary points in air. Predict the
 // first half of each arc before picking the cable, avoiding direct wall pulls.
 function anchor(forZip=false){
  init();const [ix,iz]=axes(),fw=wish(headingV,ix,iz),o=V0.set(p.x,p.y+1.35,p.z);
  const boxes=nearR(p.x,p.z,2),hs=Math.hypot(v.x,v.z),low=p.y-groundAt(p.x,p.z,p.y)<18;
  const desiredF=clamp(hs*.65+17,24,56),desiredSide=low?19:23,candidates=[];
  const range=forZip?150:112;
  for(const b of boxes){
   const rise=b.h-o.y;if(rise<6)continue;
   const cx=(b.x0+b.x1)*.5,cz=(b.z0+b.z1)*.5;
   if(Math.hypot(cx-o.x,cz-o.z)>range+26)continue;
   // nearest visible façade, then a near-corner point facing the street.
   const face=[];
   if(o.x<=b.x0-.1)face.push([b.x0-.03,clamp(o.z+fw.z*desiredF,b.z0+.8,b.z1-.8)]);
   if(o.x>=b.x1+.1)face.push([b.x1+.03,clamp(o.z+fw.z*desiredF,b.z0+.8,b.z1-.8)]);
   if(o.z<=b.z0-.1)face.push([clamp(o.x+fw.x*desiredF,b.x0+.8,b.x1-.8),b.z0-.03]);
   if(o.z>=b.z1+.1)face.push([clamp(o.x+fw.x*desiredF,b.x0+.8,b.x1-.8),b.z1+.03]);
   for(const [x,z] of face){
    const dx=x-o.x,dz=z-o.z,f=dx*fw.x+dz*fw.z,l=dx*fw.z-dz*fw.x,h=Math.hypot(dx,dz);
    if(h<5||h>range||f< (forZip?-20:5)||Math.abs(l)>85)continue;
    const y=Math.min(b.h-.2,Math.max((b.y0||0)+.25,o.y+(low?Math.max(43,Math.min(83,h*1.1)):clamp(h*.86,20,53))));
    const dy=y-o.y,len=Math.hypot(h,dy);
    if(dy<7||len>range)continue;
    const side=Math.sign(l),s=100-Math.abs(f-desiredF)*.62-Math.abs(Math.abs(l)-desiredSide)*.60-Math.abs(dy-(low?56:36))*.32-Math.max(0,12-Math.abs(l))*1.3;
    const lastPenalty=A.last&&Math.hypot(x-A.last.x,z-A.last.z)<5?34:0;
    const score=s-lastPenalty+(side&&side!==A.side?6:0)+(forZip?dy*.38:0);
    candidates.push({x,y,z,score,b,side});
   }
  }
  candidates.sort((a,b)=>b.score-a.score);
  let best=null,score=-1e9;
  // Cheap geometric prediction: estimate horizontal velocity under the radial
  // pull, and reject candidates that run directly through neighboring blocks.
  for(const c of candidates.slice(0,24)){
   const pos=V1.set(c.x,c.y,c.z);if(!clearLine(o,pos,boxes,c.b))continue;
   const len=pos.distanceTo(o),px=o.x,pz=o.z,py=o.y;
   const vx=(hs>8?v.x:fw.x*18)+fw.x*9, vz=(hs>8?v.z:fw.z*18)+fw.z*9;
   let penalty=0;
   for(const t of [.35,.7,1.05]){
    const x=px+vx*t+(c.x-px)/len*5*t*t,z=pz+vz*t+(c.z-pz)/len*5*t*t,y=py+Math.max(v.y,-16)*t-8*t*t+(low?8*t:0);
    for(const b of near1(x,z))if(x>b.x0-1.3&&x<b.x1+1.3&&z>b.z0-1.3&&z<b.z1+1.3&&y<b.h+1&&y>(b.y0||0)-1){penalty+=t<.5?42:19;break}
   }
   const n=c.score-penalty;if(n>score){score=n;best=c}
  }
  return best?new T.Vector3(best.x,best.y,best.z):null;
 }
 function attach(a){
  init();A.age=0;A.passed=false;A.blocked=0;A.occlusion=0;A.occlusionT=0;A.prevY=v.y;A.low=0;A.reel=0;A.last=a.clone();const [ix,iz]=axes(),f=wish(headingV,ix,iz);
  const dx=a.x-p.x,dz=a.z-p.z;A.side=Math.sign(dx*f.z-dz*f.x);
  const hs=Math.hypot(v.x,v.z);const radial=V0.copy(a).sub(V1.set(p.x,p.y+1.35,p.z)).normalize();
  // No resetting the velocity when a web is fired. An initial arm pull has
  // only a brief, calibrated impulse; the cable drives the arc thereafter.
  v.addScaledVector(radial,hs<18?7:3);
  v.addScaledVector(f,hs<18?12:3);
  A.flight=.15;A.launch=Math.max(A.launch,.35);
 }
 function launch(ix,iz,wall=false){
  init();const f=wish(headingV,ix,iz,false);
  p.y+=.1;grounded=false;onW=false;wallF=0;
  v.y=Math.max(v.y,wall?34:40);v.x+=f.x*18+(wall?wnx*9:0);v.z+=f.z*18+(wall?wnz*9:0);
  A.launch=1.0;A.flight=.18;
 }
 function release(cause){
  A.age=0;A.blocked=0;A.flight=.25;A.passed=false;A.reel=0;A.pending=0;
 }
 // Acceleration is constrained to the tangent plane. Pumping is explicit
 // gameplay assistance, while gravitational acceleration creates the arc.
 function drive(h,ix,iz,dive){
  init();A.age+=h;A.flight=Math.max(0,A.flight-h);A.launch=Math.max(0,A.launch-h);
  const f=wish(headingV,ix,iz),r=V0.set(p.x-web.x,p.y+1.35-web.y,p.z-web.z);const d=r.length()||1;r.divideScalar(d);
  let hs=Math.hypot(v.x,v.z);const manual=Math.hypot(ix,iz)>.15;
  const forward=V1.copy(f);forward.addScaledVector(r,-forward.dot(r));
  if(forward.lengthSq()>.001)forward.normalize();
  const speedAlong=v.x*f.x+v.z*f.z,power=speedAlong<0?55:hs<36?45:hs<68?30:12;
  v.addScaledVector(forward,power*h*(manual?1:.83));
  // A low swing must not repeatedly scrape the street. Reel the real cable
  // toward a minimum net clearance; never teleport to an imaginary anchor.
  const gy=groundAt(p.x,p.z,p.y),clear=p.y-gy;
  const desired=web.y-gy-12;
  let reel=0;
  if(clear<16&&v.y<18&&desired>8&&L>desired)reel=clamp((L-desired)*1.25,9,36);
  else if(A.age<.40)reel=7;
  if(K.KeyZ)reel+=18;if(K.KeyX||K.BracketRight)reel-=22;
  if(A.launch>0&&clear<18){v.y+=Math.max(0,33-v.y)*Math.min(1,h*4)}
  if(dive&&clear>12)v.y-=12*h;
  A.reel=reel;L=clamp(L-reel*h,8,145);
  // Exponentially small damping only, so momentum carries into the next web.
  v.multiplyScalar(Math.exp(-.018*h));
 }
 function air(h,ix,iz,dive){
  init();A.flight=Math.max(0,A.flight-h);A.launch=Math.max(0,A.launch-h);
  if(Math.hypot(ix,iz)>.15||K.KeyE){const f=wish(headingV,ix,iz,false),power=K.KeyE?((v.x*f.x+v.z*f.z)<0?38:22):17;v.x+=f.x*power*h;v.z+=f.z*power*h}
  if(dive)v.y-=16*h;
  const damping=Math.exp(-.018*h);v.x*=damping;v.z*=damping;
 }
 // Anticipate the face closest to the travel path and slide around its edge.
 function avoid(h,ix,iz){
  init();if(inRoom||zip||grounded||onW||(!web&&!K.KeyE))return;
  const hs=Math.hypot(v.x,v.z);if(hs<10)return;const f=V0.set(v.x/hs,0,v.z/hs);
  const reach=clamp(hs*.36,6,27),o=V1.set(p.x,p.y+.95,p.z);let best=null,d=reach;
  for(const b of nearR(p.x,p.z,1)){if(o.y>b.h+.6||o.y<(b.y0||0)-.5)continue;castBox.x0=b.x0-1.3;castBox.x1=b.x1+1.3;castBox.z0=b.z0-1.3;castBox.z1=b.z1+1.3;castBox.y0=b.y0||0;castBox.h=b.h;
   const q=rb(o,f,castBox,reach);if(q>=0&&q<d){d=q;best=b}}
  if(!best)return;const fwd=wish(headingV,ix,iz),x=p.x+f.x*d,z=p.z+f.z*d;
  // Project along whichever wall edge is closer in the current travel lane.
  let sx=0,sz=0;
  const ex=Math.min(Math.abs(x-best.x0),Math.abs(x-best.x1)),ez=Math.min(Math.abs(z-best.z0),Math.abs(z-best.z1));
  if(ex<ez){sz=(Math.abs(p.z-best.z0)<Math.abs(p.z-best.z1)?-1:1);if(Math.abs(fwd.z)>.36)sz=Math.sign(fwd.z)}
  else{sx=(Math.abs(p.x-best.x0)<Math.abs(p.x-best.x1)?-1:1);if(Math.abs(fwd.x)>.36)sx=Math.sign(fwd.x)}
  const k=(1-d/reach)*Math.min(1,h*8),mag=Math.max(hs,28);
  v.x+=(sx*mag-v.x)*k;v.z+=(sz*mag-v.z)*k;
  if(best.h-p.y<12)v.y+=20*h;
 }
 // Unilateral distance constraint with velocity correction. Integrate the
 // predicted position, then remove only the outward radial component.
 function constrain(h){
  init();const r=V0.set(p.x-web.x,p.y+1.35-web.y,p.z-web.z),d=r.length();
  if(d>L&&d>1e-5){r.multiplyScalar(1/d);const error=d-L;
   p.addScaledVector(r,-error);const out=v.dot(r),rate=window.__carry?.on?0:A.reel;
   if(out> -rate)v.addScaledVector(r,-out-rate);
   // Bounded correction for reeling; no huge energy spike at attachment.
   swingTension+=(Math.min(125,Math.max(0,(out+rate)/h))*.66-swingTension)*Math.min(1,h*12);
  }else swingTension*=Math.exp(-h*8);
 }
 function saveFrom(){init();from.copy(p)}
 // A swept point representing the hero's feet against expanded boxes. Along
 // a wall preserve tangential movement rather than zeroing full velocity.
 function sweep(h,active,ix,iz){
  if(!active)return false;init();goal.copy(p);dir.copy(goal).sub(from);
  let len=dir.length();if(len<1e-6)return false;dir.divideScalar(len);
  let best=null,dist=len;
  for(const b of nearR(from.x,from.z,1)){
   castBox.x0=b.x0-.55;castBox.x1=b.x1+.55;castBox.z0=b.z0-.55;castBox.z1=b.z1+.55;castBox.y0=(b.y0||0)-1.65;castBox.h=b.h;
   const q=rb(from,dir,castBox,len);
   if(q>.0001&&q<dist){dist=q;best=b}
  }
  if(!best)return false;
  p.copy(from).addScaledVector(dir,dist);const b=best;
  const ds=[Math.abs(p.x-(b.x0-.55)),Math.abs(p.x-(b.x1+.55)),Math.abs(p.z-(b.z0-.55)),Math.abs(p.z-(b.z1+.55)),Math.abs(p.y-b.h),Math.abs(p.y-((b.y0||0)-1.65))];
  let n=0;for(let i=1;i<6;i++)if(ds[i]<ds[n])n=i;
  normal.set(n===0?-1:n===1?1:0,n===4?1:n===5?-1:0,n===2?-1:n===3?1:0);
  p.addScaledVector(normal,.025);
  const vn=v.dot(normal);if(vn<0)v.addScaledVector(normal,-vn);
  if(n===4){p.y=b.h;return true}
  if(n<4){const hs=Math.hypot(v.x,v.z);
   if(web||K.KeyE){A.blocked+=h;const f=wish(headingV,ix,iz),speed=Math.max(23,hs);
    if(hs<14){if(n<2)v.z=(Math.abs(f.z)>.2?Math.sign(f.z):Math.abs(p.z-b.z0)<Math.abs(p.z-b.z1)?-1:1)*speed;else v.x=(Math.abs(f.x)>.2?Math.sign(f.x):Math.abs(p.x-b.x0)<Math.abs(p.x-b.x1)?-1:1)*speed;v.y=Math.max(v.y,9)}
   }
   p.addScaledVector(v,Math.min(h*.8, Math.max(0,len-dist)/Math.max(1,v.length())));
  }
  return false;
 }
 function chain(h,holding){
  if(!web||window.__carry?.on)return false;init();
  const d=V0.set(web.x-p.x,web.y-p.y-1.35,web.z-p.z),hs=Math.hypot(v.x,v.z),al=Math.hypot(d.x,d.z);
  const f=al>1&&hs>1?(d.x*v.x+d.z*v.z)/(al*hs):0;
  if(f<-.12)A.passed=true;
  A.blocked=Math.max(0,A.blocked-h*.15);
  // Only chain after passing under the anchor and starting to rise. A timeout
  // is a safety valve for a blocked or unreachable cable, not a forced cut.
  const [ix,iz]=axes(),fw=wish(headingV,ix,iz);
  const travel=hs>1?(v.x*fw.x+v.z*fw.z)/hs:1;
  A.occlusionT-=h;if(A.occlusionT<=0){A.occlusionT=.16;const o=V1.set(p.x,p.y+1.35,p.z);if(clearLine(o,web,nearR(p.x,p.z,2),null))A.occlusion=0;else A.occlusion+=.16}
  return holding&&A.age>.65&&((A.passed&&v.y>7&&hs>20)||(A.age>1&&travel<-.25&&hs>16)||(A.occlusion>.30)||(A.age>1.1&&A.blocked>.08)||(A.age>1.5&&hs<10)||(A.age>2.9&&v.y>0)||A.age>3.8);
 }
 return {A,anchor,attach,launch,release,drive,air,avoid,constrain,saveFrom,sweep,chain,groundAt,begin,steer};
})();
