// Shared preview/local/remote rig adapters for the supplied static character assets.
window.SecretRig=(()=>{
const T=THREE,V3=T.Vector3;
const ids=['flash','batman'],has=id=>ids.includes(id);
function unlocked(){try{return JSON.parse(localStorage.getItem('secretHeroes')||'[]').filter(has)}catch(e){return []}}
function unlock(code){const id=String(code).trim().toLowerCase();if(!has(id))return null;try{localStorage.setItem('secretHeroes',JSON.stringify([...new Set([...unlocked(),id])]))}catch(e){}return id}
const mkFlash=(()=>{const RIG_ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
// bone table: name, parent, pivot (x,y) as fractions of body height  (L = +x side)
const RIG_BONES=[
['hips',-1,0,.463],['spine',0,0,.52],['chest',1,0,.64],['head',2,0,.84],
['shL',2,.157,.778],['elL',4,.296,.685],['shR',2,-.157,.778],['elR',6,-.296,.685],
['thL',0,.081,.463],['knL',8,.081,.23],['ftL',9,.081,.05],
['thR',0,-.081,.463],['knR',11,-.081,.23],['ftR',12,-.081,.05]];
const RIG_AD=[.8314,-.5554],RIG_AN=[.5554,.8314]; // arm axis (shoulder->wrist) and its normal, frontal plane
function rigWeights(pos,h){
 const n=pos.length/3,si=new Uint16Array(n*4),sw=new Float32Array(n*4),ss=RIG_ss,c=[];
 for(let i=0;i<n;i++){
  const x=pos[3*i]/h,y=pos[3*i+1]/h,ax=Math.abs(x),side=x>=0?0:1; // side 0=L(+x) 1=R(-x)
  c.length=0;
  // --- arms
  const rx=ax-.157,ry=y-.778,t=rx*RIG_AD[0]+ry*RIG_AD[1],pp=rx*RIG_AN[0]+ry*RIG_AN[1];
  let wA=y>.5?ss(-.05,.05,t)*(1-ss(.07,.115,Math.abs(pp))):0;
  // --- legs
  const wLeg=ss(.52,.40,y);
  let resid=1;
  if(wA>.001){
   const wE=ss(-.04,.04,(ax-.296)*RIG_AD[0]+(y-.685)*RIG_AD[1]),b0=side?6:4;
   c.push([b0,wA*(1-wE)],[b0+1,wA*wE],[2,1-wA]);
  }else if(wLeg>.001){
   const wS=ss(.27,.19,y),wF=ss(.085,.04,y),wr=ss(-.03,.03,x); // wr = share of L leg
   for(const s of [0,1]){const sh=s?1-wr:wr,b0=s?11:8;if(sh<=0)continue;
    c.push([b0,wLeg*sh*(1-wS)],[b0+1,wLeg*sh*wS*(1-wF)],[b0+2,wLeg*sh*wS*wF])}
   c.push([0,1-wLeg]);
  }else{
   const hd=ss(.82,.90,y),hp=1-ss(.46,.56,y),ch=ss(.56,.66,y)*(1-hd),sp=Math.max(0,1-hp-hd-ch);
   c.push([0,hp],[1,sp],[2,ch],[3,hd]);
  }
  c.sort((a,b)=>b[1]-a[1]);let s=0;for(let k=0;k<4&&k<c.length;k++)s+=c[k][1];
  for(let k=0;k<4;k++){if(k<c.length&&s>0){si[4*i+k]=c[k][0];sw[4*i+k]=c[k][1]/s}}
 }
 return{si,sw}
}
/* pose: B = array of objects with .rotation{x,y,z} in RIG_BONES order; st = smoothing state */
function rigPose(B,st,rn,spf,air,ph,tm,dt){
 const sg=Math.min(1,dt*9);st.sp+=((spf?1:0)-st.sp)*sg;st.air+=((air?1:0)-st.air)*Math.min(1,dt*12);
 const sp=st.sp,ar=st.air,sw=Math.sin(ph),cw=Math.cos(ph),idl=1-rn,L=(a,b,t)=>a+(b-a)*t,br=Math.sin(tm*2.2);
 // run parameters
 const amp=rn*(.62+.28*sp),ka=rn*(.7+.25*sp),base=-rn*(.06+.38*sp),eb=.14+rn*(1.05+.3*sp),
 kb=rn*(.25+(1.2+.5*sp)*1),lean=rn*(.14+.4*sp),ad=.8+.05*sp;
 let hA=amp*sw,hB=-amp*sw,kA=.04*idl+kb*Math.max(0,cw)+rn*.25,kB=.04*idl+kb*Math.max(0,-cw)+rn*.25,
 aA=-ka*sw+base+.03*br*idl,aB=ka*sw+base-.03*br*idl,eA=eb+.3*rn*Math.max(0,-sw),eB=eb+.3*rn*Math.max(0,sw),
 tw=rn*(.22+.1*sp)*sw,ln=lean+.012*br*idl;
 if(ar>0){hA=L(hA,1,ar);hB=L(hB,-.5,ar);kA=L(kA,1.25,ar);kB=L(kB,1,ar);aA=L(aA,.9,ar);aB=L(aB,-.5,ar);
  eA=L(eA,.9,ar);eB=L(eB,.7,ar);tw=L(tw,0,ar);ln=L(ln,.2+.25*sp,ar)}
 const b=B;
 b[0].rotation.y=-tw*.5;
 b[1].rotation.x=ln*.45;b[1].rotation.y=tw*.4;
 b[2].rotation.x=ln*.55;b[2].rotation.y=tw*.6;
 b[3].rotation.x=-ln*.75;b[3].rotation.y=-tw*.6;
 // arms: adduct (z) first, then swing (x); +x arm hangs by rotating -z
 b[4].rotation.z=-ad;b[4].rotation.x=-aA;b[5].aa=[Math.cos(ad),Math.sin(ad),0,-eA];
 b[6].rotation.z=ad;b[6].rotation.x=-aB;b[7].aa=[Math.cos(ad),-Math.sin(ad),0,-eB];
 b[8].rotation.x=-hA;b[9].rotation.x=kA;b[10].rotation.x=(hA-kA)*.6;
 b[11].rotation.x=-hB;b[12].rotation.x=kB;b[13].rotation.x=(hB-kB)*.6;
}
function fixMat(m){m=Array.isArray(m)?m[0]:m;const o=m.clone();o.side=T.DoubleSide;
 if(o.map){o.map.encoding=T.sRGBEncoding;o.map.needsUpdate=true;o.emissiveMap=o.map;o.emissive.set(0x777777)}
 else if(o.color&&o.color.r>.95&&o.color.g>.95&&o.color.b>.95){o.color.set(0xffc928);if(o.emissive)o.emissive.set(0x8a6400)}
 if('metalness'in o)o.metalness=0;if('roughness'in o)o.roughness=Math.max(.6,o.roughness);o.needsUpdate=true;return o}
function procedural(meshes,MG,HERO_H){const tv=new T.Vector3();
 const H=HERO_H,geos=meshes.map(m=>m.geometry.clone().applyMatrix4(m.matrixWorld)),bb=new T.Box3(),box=()=>{bb.makeEmpty();geos.forEach(g=>{g.computeBoundingBox();bb.union(g.boundingBox)});return bb};
 const sz=box().getSize(new T.Vector3()),zup=sz.z>sz.y*1.3&&sz.z>sz.x*.8,Rf=new T.Matrix4().makeRotationX(zup?-Math.PI/2:0);
 geos.forEach(g=>g.applyMatrix4(Rf));box();
 const k=H/(bb.max.y-bb.min.y),cx=(bb.min.x+bb.max.x)/2,cz=(bb.min.z+bb.max.z)/2;
 geos.forEach(g=>{g.translate(-cx,-bb.min.y,-cz);g.scale(k,k,k)});
 const bones=RIG_BONES.map(r=>{const b=new T.Bone();b.name=r[0];return b});
 RIG_BONES.forEach((r,i)=>{const p=r[1];if(p<0)bones[i].position.set(r[2]*H,r[3]*H,0);else{bones[p].add(bones[i]);bones[i].position.set((r[2]-RIG_BONES[p][2])*H,(r[3]-RIG_BONES[p][3])*H,0)}});
 const sms=meshes.map((m,i)=>{const w=rigWeights(geos[i].attributes.position.array,H);
  geos[i].setAttribute('skinIndex',new T.Uint16BufferAttribute(w.si,4));geos[i].setAttribute('skinWeight',new T.Float32BufferAttribute(w.sw,4));
  const mt=fixMat(m.material);mt.skinning=true;const sm=new T.SkinnedMesh(geos[i],mt);sm.frustumCulled=false;sm.castShadow=true;MG.add(sm);return sm});
 MG.add(bones[0]);MG.updateMatrixWorld(true);
 const sk=new T.Skeleton(bones);sms.forEach(sm=>sm.bind(sk));
 const st={sp:0,air:0};let lt=null;
 MG.anim=(rn,spf,air,ph,tm,extra)=>{const dt=lt==null?0:Math.min(.1,Math.max(0,tm-lt));lt=tm;rigPose(bones,st,rn,spf,air,ph,tm,dt);
  for(const i of[5,7]){const a=bones[i].aa;if(a)bones[i].quaternion.setFromAxisAngle(tv.set(a[0],a[1],a[2]),a[3])}
  const s=extra||{}, q=s.actionQ??-1, env=q>=0?Math.sin(Math.PI*Math.max(0,Math.min(1,q)))**.72:0;
  const rot=(i,x,y,z,w)=>{const b=bones[i];b.rotation.x+=(x-b.rotation.x)*w;b.rotation.y+=(y-b.rotation.y)*w;b.rotation.z+=(z-b.rotation.z)*w};
  const pose=(w,rows)=>{for(const a of rows)rot(...a,w)};
  if(s.fly)pose(.88,[[1,.27,0,0],[2,.24,0,0],[3,-.32,0,0],[4,-2.65,0,-.12],[5,-.15,0,0],[6,-2.5,0,.12],[7,-.15,0,0],[8,.08,0,0],[9,.17,0,0],[11,.08,0,0],[12,.17,0,0]]);
  else if(s.slam)pose(.95,[[1,.85,0,0],[2,.45,0,0],[4,-2.5,0,-.65],[6,-2.5,0,.65],[8,-.65,0,0],[9,1.2,0,0],[11,-.65,0,0],[12,1.2,0,0]]);
  else if(s.air&&!s.wall)pose(.65,s.vy>1?[[4,-1.7,0,-.4],[6,-.4,0,.55],[8,-1,0,0],[9,1.3,0,0],[11,.4,0,0],[12,.5,0,0]]:[[4,-.65,0,-1.1],[6,-.65,0,1.1],[8,-.4,0,0],[9,.8,0,0],[11,.35,0,0],[12,.6,0,0]]);
  if(s.land>0)pose(s.land,[[1,.42,0,0],[2,.25,0,0],[4,-.65,0,-.55],[6,-.65,0,.55],[8,-.7,0,0],[9,1.25,0,0],[11,-.7,0,0],[12,1.25,0,0]]);
  if(s.phase)pose(.5,[[4,-.4,0,-.15],[6,-.4,0,.15],[1,.3,0,0],[2,.23,0,0]]);
  if(s.carrying)pose(.9,[[4,-1.2,.25,-.3],[5,-.8,0,0],[6,-.8,-.15,.45],[7,-.65,0,0]]);
  if(env>0){const k=s.action;
   if(k==='H')pose(env,[[2,.15,-.62,0],[4,-1.8,0,-.55],[5,-.18,0,0],[6,-.35,0,.65],[7,-1.5,0,0]]);
   else if(k==='U'||k==='C')pose(env,[[1,.12,0,0],[2,.03,-.40,0],[4,-1.6,0,-.4],[5,-.12,0,0],[6,-.4,0,.65],[7,-1.2,0,0]]);
   else if(k==='V'||k==='X'||k==='Z')pose(env,[[1,-.16,0,0],[2,-.1,0,0],[3,-.18,0,0],[4,-1.6,0,-1.15],[5,-.28,0,0],[6,-1.6,0,1.15],[7,-.28,0,0],[8,-.28,0,0],[9,.5,0,0],[11,-.28,0,0],[12,.5,0,0]]);
   else if(k==='F'||k==='B')pose(env,[[1,.7,0,0],[2,.45,0,0],[4,.6,0,-.55],[6,.6,0,.55],[8,-.8,0,0],[9,.8,0,0],[11,.45,0,0],[12,.25,0,0]]);
   else if(k==='R')pose(env,[[1,.20,0,0],[2,.12,.65,0],[4,-.65,0,-1.2],[6,-.65,0,1.2]]);
   else if(k==='G'||k==='N')pose(env,[[1,.42,0,0],[4,-2.15,0,-.5],[6,-2.15,0,.5],[8,-1,0,0],[9,1.3,0,0],[11,-.65,0,0],[12,1.1,0,0]]);
   else if(k==='Q'||k==='Y')pose(env,[[2,.04,0,0],[3,-.12,0,0],[4,-1.2,0,-.9],[6,-1.2,0,.9],[5,-.5,0,0],[7,-.5,0,0]]);
   else if(k==='J')pose(env,[[2,.16,-.3,0],[4,-1.5,0,-.5],[5,-.65,0,0],[6,-1.35,0,.5],[7,-.65,0,0]])
  }};
 MG.anim(0,0,0,0,0);return MG}

return function(gl){const group=new T.Group(),meshes=[];gl.scene.updateMatrixWorld(true);gl.scene.traverse(o=>{if(o.isMesh)meshes.push(o)});procedural(meshes,group,1.95);let time=0,phase=0;return {root:group,pose(dt,s){time+=dt;phase+=dt*Math.min(19,Math.max(4,s.speed*.5))*Math.min(1,s.speed/3);group.anim(Math.min(1,s.speed/9),s.speed>20,s.air&&!s.wall,phase,time,s);group.rotation.x+=((s.wall?-1.03:s.fly?.62:s.dashing?.38:s.slam?.28:s.air&&s.speed>20?.14:0)-group.rotation.x)*Math.min(1,dt*12);group.position.y+=((s.land>0?-.15*s.land:0)-group.position.y)*Math.min(1,dt*15)}}}
})();
const mkBat=(()=>{const BN=['root','spine','chest','head','thighL','shinL','footL','thighR','shinR','footR','armL','foreL','armR','foreR'];
const BP=[-1,0,1,2,0,4,5,0,7,8,2,10,2,12];
const JT=[[0,1.02,0],[0,1.2,0],[0,1.44,0],[0,1.68,0],[.14,1,0],[.16,.5,.03],[.17,.12,0],[-.14,1,0],[-.16,.5,.03],[-.17,.12,0],[.3,1.56,0],[.52,1.32,.03],[-.3,1.56,0],[-.52,1.32,.03]];
const NB=14,iR=0,iSP=1,iCH=2,iHD=3,iTL=4,iSL=5,iFL=6,iTR=7,iSR=8,iFR=9,iAL=10,iEL=11,iAR=12,iER=13;
const cl=(x,a,b)=>x<a?a:x>b?b:x;
const sm=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1);return t*t*(3-2*t)};
/* procedural skin weights for the (static, A-pose) Batman mesh. out: Float32Array(NB) */
function weightsFor(x,y,z,w){
 w.fill(0);const ax=Math.abs(x),L=x>=0;
 /* arm region */
 const A=sm(.2,.36,ax)*sm(1,1.1,y);
 if(A>0){const dx=ax-.52,dy=y-1.32,dz=z-.03,t=dx*.63+dy*-.7+dz*.33,wf=sm(-.06,.06,t);
  w[L?iAL:iAR]+=A*(1-wf);w[L?iEL:iER]+=A*wf}
 const B=1-A;
 if(B>0){
  const r=Math.hypot(x,z),H=sm(1.62,1.76,y)*(1-sm(.1,.2,r));
  const Lg=1-sm(.9,1.1,y);
  const tr=1-Lg;
  /* trunk */
  const wR=1-sm(1.02,1.24,y),wC=sm(1.18,1.46,y),wS=Math.max(0,1-wR-wC);
  const body=B*(1-H);
  w[iHD]+=B*H;
  w[iR]+=body*tr*wR;w[iSP]+=body*tr*wS;w[iCH]+=body*tr*wC;
  /* legs */
  const lg=body*Lg;
  if(lg>0){
   const sL=sm(-.05,.05,x),wTh=sm(.42,.58,y),wFt=1-sm(.08,.2,y),wSh=(1-wTh)*(1-wFt);
   const wt=wTh*(1-wFt);
   w[iTL]+=lg*sL*wt;w[iSL]+=lg*sL*wSh;w[iFL]+=lg*sL*wFt;
   w[iTR]+=lg*(1-sL)*wt;w[iSR]+=lg*(1-sL)*wSh;w[iFR]+=lg*(1-sL)*wFt}
 }
 /* keep top 4, renormalise */
 let s=0;
 for(let k=0;k<4;k++){let m=-1,mv=0;for(let i=0;i<NB;i++)if(w[i]>mv){mv=w[i];m=i}
  if(m<0)break;w[m]=-w[m]-1e-9;s+=mv}
 for(let i=0;i<NB;i++)w[i]=w[i]<0?(-w[i]-1e-9)/(s||1):0;
 return w}

/* ---- pose targets.  c={st,sp,ph,air,atkT,atkN,throwQ,zipT,vault,t}; returns rotations in o (Float32Array NB*3) + body {lean,bank,py,pz,cape,spread,rip} ---- */
function poseFor(c,o,B){
 o.fill(0);B.lean=0;B.bank=0;B.py=0;B.pz=0;B.cape=.07;B.spread=0;B.rip=.03;
 const S=(i,x,y,z)=>{o[i*3]=x;o[i*3+1]=y;o[i*3+2]=z};
 const st=c.st,t=c.t,sp=c.sp,ph=c.ph;
 const mv=cl(sp/1.4,0,1),run=cl((sp-.3)/6.5,0,1);
 const breath=Math.sin(t*1.8);
 const idle=()=>{S(iSP,.02+breath*.012,0,0);S(iCH,.04+breath*.016,0,0);S(iHD,.06,Math.sin(t*.6)*.3,0);
  S(iAL,-.1+breath*.01,0,.06);S(iAR,-.1+breath*.01,0,-.06);S(iEL,-.35,0,0);S(iER,-.35,0,0);
  S(iTL,-.03,0,.02);S(iTR,-.03,0,-.02);B.lean=.02};
 const glide=(k)=>{S(iAL,-.25,0,1.1);S(iAR,-.25,0,-1.1);S(iEL,-.2,0,0);S(iER,-.2,0,0);S(iCH,.1,0,0);S(iHD,-.3,0,0);
  S(iTL,-.12,0,.05);S(iSL,.3,0,0);S(iTR,.12,0,-.05);S(iSR,.2,0,0);S(iFL,.3,0,0);S(iFR,.3,0,0);B.lean=.35;B.cape=1.15*k;B.spread=.35*k;B.rip=.14};
 if(st==='stun'){const j=Math.sin(t*38);idle();S(iAL,-.9,0,.3);S(iAR,-.9,0,-.3);S(iEL,-1.2,0,0);S(iER,-1.2,0,0);S(iTL,-.25,0,0);S(iTR,-.25,0,0);S(iSL,.4,0,0);S(iSR,.4,0,0);
  S(iR,0,Math.sin(t*29)*.14,j*.1);S(iHD,.1,Math.sin(t*31)*.4,0);B.bank=j*.08;B.py=Math.abs(j)*.03;B.cape=.3}
 else if(st==='zip'){
  if(c.zipT<.32){const q=sm(0,.18,c.zipT);idle();S(iAR,-1.5*q-.1,0,-.2*q);S(iER,-.1*q-.35*(1-q),0,0);S(iAL,.3*q-.1,0,.1);S(iEL,-1.5*q,0,0);
   S(iTL,-.35*q,0,.05);S(iSL,.35*q,0,0);S(iTR,.3*q,0,-.1);S(iSR,.2*q,0,0);S(iCH,.1,-.25*q,0);S(iR,0,.2*q,0);B.lean=.12*q;B.cape=.3}
  else{S(iAR,-2.8,0,-.1);S(iER,-.1,0,0);S(iAL,.6,0,.3);S(iEL,-.6,0,0);S(iTL,.45,0,.1);S(iSL,.7,0,0);S(iTR,.55,0,-.1);S(iSR,.9,0,0);S(iFL,.5,0,0);S(iFR,.5,0,0);S(iHD,-.7,0,0);B.lean=.60;B.cape=.54;B.spread=.05;B.rip=.09}}
 else if(st==='climb'){const k=Math.sin(t*10);S(iAL,-2.6-.25*k,0,.1);S(iAR,-2.6+.25*k,0,-.1);S(iEL,-.25,0,0);S(iER,-.25,0,0);
  S(iTL,-.6-.4*k,0,.05);S(iSL,.8-.4*k,0,0);S(iTR,-.6+.4*k,0,-.05);S(iSR,.8+.4*k,0,0);S(iCH,-.1,Math.sin(t*5)*.08,0);S(iHD,-.35,0,0);B.lean=-.12;B.cape=.12;B.py=k*.02}
 else if(st==='leave'){glide(1);B.lean=.5}
 else if(st==='victory'){idle();S(iAL,-.55,0,-.3);S(iAR,-.55,0,.3);S(iEL,-1.9,0,0);S(iER,-1.9,0,0);S(iHD,-.08,Math.sin(t*.8)*.2,0);B.cape=.25+Math.sin(t*1.5)*.07;B.rip=.06}
 else if(c.atkT>0){
  const a=c.atkT,kick=c.atkN%3===2;
  const ext=a<.28?0:(a<.42?sm(.28,.42,a):1-sm(.42,.75,a));
  const q=a<.28?.6*sm(0,.28,a):(a<.42?.6+.4*sm(.28,.42,a):1-sm(.42,.75,a));
  idle();
  if(kick){ /* kicking leg = R */
   S(iTR,-1.45*q,0,-.05*q);S(iSR,1.6*q*(1-ext)+.05*ext*q,0,0);S(iFR,.5*q,0,0);
   S(iTL,.1*q,0,.03);S(iSL,.3*q,0,0);S(iCH,.08,.25*q,0);S(iR,0,-.15*q,0);S(iAL,-.5,0,.5*q+.1);S(iAR,-.5,0,-.5*q-.1);S(iEL,-1.2,0,0);S(iER,-1.2,0,0);
   B.lean=-.22*q;B.pz=.1*q;B.cape=.4+.4*q}
  else{
   const left=c.atkN%2===0,sg=left?-1:1; /* punching arm: left(+x) turns chest negative */
   const w=sm(0,.28,a),e=ext,guard=(1-e)*(1-w),cock=w*(1-e);
   const ax=guard*-.5+cock*.5+e*-1.55,fx=-1.7*(guard+cock)-.1*e;
   const pa=left?iAL:iAR,pf=left?iEL:iER,oa=left?iAR:iAL,of=left?iER:iEL;
   S(pa,ax,0,left?.05:-.05);S(pf,fx,0,0);S(oa,-.5,0,left?-.1:.1);S(of,-1.8,0,0);
   const tw=sg*.45*e-sg*.3*cock;S(iCH,.1,tw,0);S(iSP,.04,tw*.6,0);S(iR,0,tw*.4,0);
   S(iTL,-.25,0,.05);S(iSL,.3,0,0);S(iTR,.2,0,-.05);S(iSR,.15,0,0);
   B.lean=.08+.2*e;B.pz=.25*e;B.cape=.3+.3*e}
 }
 else if(c.throwQ>=0){
  const q=c.throwQ,w=sm(0,.4,q),f=sm(.42,.62,q);idle();
  S(iAR,-.3*w-1.3*f,0,-1.4*w*(1-f)-.2*f);S(iER,-1.3*w*(1-f)-.1*f,0,0);S(iAL,-.5,0,.2);S(iEL,-1.4,0,0);
  S(iCH,.1,-.4*w+.7*f,0);S(iR,0,-.2*w+.3*f,0);S(iHD,.05,.2*w-.3*f,0);S(iTL,-.25,0,.05);S(iSL,.3,0,0);S(iTR,.2,0,-.05);B.lean=.1+.1*f;B.cape=.3}
 else if(c.air){if(c.glide)glide(1);else{idle();S(iAL,-.28,0,.57);S(iAR,-.28,0,-.57);S(iEL,-.55,0,0);S(iER,-.55,0,0);S(iTL,-.48,0,.05);S(iTR,.22,0,-.05);S(iSL,.8,0,0);S(iSR,.5,0,0);B.lean=.16;B.cape=.62;B.rip=.1}}
 else if(c.land>0){const l=c.land;idle();S(iTL,-.62*l,0,.04);S(iTR,-.62*l,0,-.04);S(iSL,1.1*l,0,0);S(iSR,1.1*l,0,0);S(iAL,-.45*l,0,.35*l);S(iAR,-.45*l,0,-.35*l);B.lean=.42*l;B.py=-.22*l;B.cape=.25}
 else{
  idle();
  if(mv>0){
   const Af=(.28+.52*run)*mv,Ab=(.15+.2*run)*mv,Ak=(.25+.72*run)*mv,Aa=(.25+.6*run)*mv;
   const sL=Math.sin(ph);
   const leg=(ti,si,fi,s,cs)=>{ /* s=sin(psi), cs=cos(psi) */
    const thx=-(.5*(Af-Ab)+.5*(Af+Ab)*s)+.05,knx=.1*mv+Ak*(.5+.5*Math.cos(Math.atan2(s,cs)-.35));
    const g=sm(-.3,.5,-s),abs=thx+knx,to=sm(.3,.9,cs)*g;
    S(ti,thx,0,0);S(si,knx,0,0);S(fi,-abs*g+(1-g)*.25*run+.5*run*to,0,0)};
   leg(iTL,iSL,iFL,sL,Math.cos(ph));leg(iTR,iSR,iFR,-sL,-Math.cos(ph));
   S(iR,0,-sL*(.06+.12*run)*mv,0);
   S(iSP,.03,sL*(.04+.08*run)*mv,0);S(iCH,.04+.1*run*mv,sL*(.08+.2*run)*mv,0);
   S(iHD,.06-.2*run*mv,-sL*(.1+.14*run)*mv,0);
   S(iAL,sL*Aa-(.1+.15*run)*mv,0,.08);S(iAR,-sL*Aa-(.1+.15*run)*mv,0,-.08);
   S(iEL,-(.35+(.1+.85*run)*mv)-.4*run*Math.max(0,-sL),0,0);S(iER,-(.35+(.1+.85*run)*mv)-.4*run*Math.max(0,sL),0,0);
   B.lean=.02+(.03+.3*run)*mv;B.py=-.03*run*Math.cos(2*ph);B.cape=.07+.9*run;B.spread=.12*run;B.rip=.03+.14*run;B.bank=sL*.03*run}
 }
 return B}


function capeFrom(geo,mt){
 const pos=geo.attributes.position,n=pos.count,base=new Float32Array(n*3);
 for(let i=0;i<n;i++){base[i*3]=pos.getX(i)-JT[iCH][0];base[i*3+1]=pos.getY(i)-JT[iCH][1];base[i*3+2]=pos.getZ(i)-JT[iCH][2]}
 const g=new THREE.BufferGeometry(),pa=new THREE.BufferAttribute(new Float32Array(base),3);
 if(THREE.DynamicDrawUsage!==undefined)pa.setUsage(THREE.DynamicDrawUsage);
 g.setAttribute('position',pa);g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(n*3),3));
 if(geo.attributes.uv)g.setAttribute('uv',geo.attributes.uv);g.setIndex(geo.index);
 if(mt){mt.skinning=false;mt.needsUpdate=true}
 const m=new THREE.Mesh(g,mt);m.frustumCulled=false;m.castShadow=true;g.computeVertexNormals();
 return {m,base,n,pa}}
function buildSkinned(gl,group){
 const root=gl.scene;root.updateMatrixWorld(true);const list=[];root.traverse(o=>{if(o.isMesh)list.push(o)});
 const sk=new THREE.Group(),bones=[];
 for(let i=0;i<NB;i++){const b=new THREE.Bone();b.name=BN[i];const p=BP[i],q=p<0?[0,0,0]:JT[p];b.position.set(JT[i][0]-q[0],JT[i][1]-q[1],JT[i][2]-q[2]);bones.push(b);if(p>=0)bones[p].add(b)}
 sk.add(bones[0]);sk.updateMatrixWorld(true);
 const skel=new THREE.Skeleton(bones);skel.calculateInverses();
 const w=new Float32Array(NB);let cape=null,nm=0;
 for(const o of list){
  const mt=o.material,mn=(mt&&mt.name)||'';
  if(mt){if(mt.map){mt.emissiveMap=mt.map;mt.emissive.setRGB(1,1,1);mt.emissiveIntensity=/_E$/.test(mn)?1:.22}mt.needsUpdate=true}
  const geo=o.geometry.clone();geo.applyMatrix4(o.matrixWorld);
  if(/_C$/.test(mn)){cape=capeFrom(geo,mt);continue}
  const pos=geo.attributes.position,n=pos.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);
  for(let i=0;i<n;i++){weightsFor(pos.getX(i),pos.getY(i),pos.getZ(i),w);let c=0;for(let k=0;k<NB&&c<4;k++)if(w[k]>0){si[i*4+c]=k;sw[i*4+c]=w[k];c++}}
  geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));
  if(mt){mt.skinning=true;mt.needsUpdate=true;}
  const m=new THREE.SkinnedMesh(geo,mt);m.frustumCulled=false;m.castShadow=true;sk.add(m);m.updateMatrixWorld(true);m.bind(skel,m.matrixWorld);nm++}
 if(!nm)throw new Error('no skinned meshes');
 if(cape)bones[iCH].add(cape.m);
 group.add(sk);
 return {grp:sk,bones,cape,tgt:new Float32Array(NB*3),cur:new Float32Array(NB*3),P:{lean:0,bank:0,py:0,pz:0,cape:.07,spread:0,rip:.03},cL:.07,cS:0,cR:.03,ctx:{st:'',sp:0,ph:0,air:false,atkT:0,atkN:0,throwQ:-1,zipT:0,t:0}}}
function updateCape(c,t,lift,spread,rip){
 const b=c.base,pa=c.pa.array,n=c.n,Ay=.22,Az=-.05;
 for(let i=0;i<n;i++){
  const rx=b[i*3],ry=b[i*3+1]-Ay,rz=b[i*3+2]-Az,tt=cl(-ry/1.9,0,1),th=lift*(.2+.8*tt),co=Math.cos(th),si=Math.sin(th);
  const y=ry*co-rz*si;let z=ry*si+rz*co,x=rx*(1+spread*tt);
  x+=Math.sin(t*2.1-tt*3+rx*2)*.06*tt*(1+rip*6);
  z-=(.5+.5*Math.sin(t*7-tt*8+rx*4))*rip*tt;
  pa[i*3]=x;pa[i*3+1]=y+Ay;pa[i*3+2]=z+Az}
 c.pa.needsUpdate=true;const g=c.m.geometry;g.computeVertexNormals();g.attributes.normal.needsUpdate=true}

return function(gl){const group=new T.Group(),k=buildSkinned(gl,group),pivot=new T.Group();pivot.add(group);let ph=0,t=0,cp=0;return {root:pivot,pose(dt,s){t+=dt;ph+=dt*6.283*Math.min(2.5,.55+.18*s.speed);const c=k.ctx;c.st=s.grapple?'zip':'chase';c.sp=s.speed;c.ph=ph;c.air=s.air;c.atkT=s.attack||0;c.atkN=s.combo??1;c.throwQ=s.throwQ??-1;c.zipT=s.zipT||0;c.glide=s.glide!==false;c.land=s.land||0;c.t=t;poseFor(c,k.tgt,k.P);const a=1-Math.exp(-20*dt);group.rotation.x+=(k.P.lean-group.rotation.x)*a;group.rotation.z+=(k.P.bank-group.rotation.z)*a;group.position.y=k.P.py+(1-Math.cos(group.rotation.x))*.95;group.position.z=-Math.sin(group.rotation.x)*.95+k.P.pz;for(let i=0;i<NB;i++){const j=i*3;for(let z=0;z<3;z++)k.cur[j+z]+=(k.tgt[j+z]-k.cur[j+z])*a;k.bones[i].rotation.set(k.cur[j],k.cur[j+1],k.cur[j+2])}if(k.cape){k.cL+=(k.P.cape-k.cL)*a;k.cS+=(k.P.spread-k.cS)*a;k.cR+=(k.P.rip-k.cR)*a;cp+=dt;if(cp>=1/30||dt===0){cp=0;updateCape(k.cape,t,k.cL,k.cS,k.cR)}}}}}
})();
return {has,unlocked,unlock,create:(gl,id)=>id==='flash'?mkFlash(gl):mkBat(gl)};
})();
