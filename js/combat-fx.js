/* Pooled, non-musical impact particles and decals; no per-hit mesh allocation. */
window.createImpactFX=function(T,S){
 const cap=288,stainCount=64,particles=Array.from({length:cap},()=>({x:0,y:-100,z:0,vx:0,vy:0,vz:0,t:0,floor:0}));
 const a=new Float32Array(cap*3),colors=new Float32Array(cap*3),geo=new T.BufferGeometry(),red=new T.Color();
 for(let k=0;k<cap;k++){a[k*3+1]=-100;red.setHex([0xd42b36,0x9e0d20,0xc81c2b,0x761123][k%4]);colors.set([red.r,red.g,red.b],k*3)}
 geo.setAttribute('position',new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(colors,3));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(32,32,24,17,.8,0,Math.PI*2);ctx.fill();
 const droplet=new T.CanvasTexture(canvas);
 const pts=new T.Points(geo,new T.PointsMaterial({map:droplet,vertexColors:true,size:.30,sizeAttenuation:true,transparent:true,alphaTest:.16,opacity:.97,depthWrite:false}));pts.frustumCulled=false;pts.visible=false;S.add(pts);
 const sc=document.createElement('canvas');sc.width=sc.height=128;const cx=sc.getContext('2d');let seed=997;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 cx.fillStyle='rgba(255,255,255,.91)';cx.beginPath();for(let k=0;k<64;k++){const th=k*Math.PI/32,r=25+rnd()*13,xx=64+Math.cos(th)*r,yy=64+Math.sin(th)*r;k?cx.lineTo(xx,yy):cx.moveTo(xx,yy)}cx.closePath();cx.fill();
 for(let k=0;k<27;k++){const ang=rnd()*Math.PI*2,r=30+rnd()*29;cx.beginPath();cx.ellipse(64+Math.cos(ang)*r,64+Math.sin(ang)*r,1+rnd()*5,1+rnd()*3,ang,0,Math.PI*2);cx.fill()}
 const stainTex=new T.CanvasTexture(sc);
 const stains=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:stainTex,color:0x75131e,transparent:true,alphaTest:.1,opacity:.91,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,side:T.DoubleSide}),stainCount);
 stains.frustumCulled=false;stains.visible=false;stains.instanceMatrix.setUsage(T.DynamicDrawUsage);S.add(stains);
 const spots=Array.from({length:stainCount},()=>({x:0,y:-100,z:0,r:0,t:0,rot:0})),d=new T.Object3D();let i=0,j=0,active=0,ground=0,dirty=false;
 function place(x,y,z,r,t){const q=spots[j++%stainCount];q.x=x;q.y=y+.075;q.z=z;q.r=r;q.t=t;q.rot=Math.random()*Math.PI*2;dirty=true}
 function blood(pos,power=1,killed=false,groundY=pos.y){if(window.gamePrefs?.blood===false)return;const n=Math.min(40,Math.round(13+power*12+(killed?11:0)));
  for(let k=0;k<n;k++){const p=particles[i++%cap],ang=Math.random()*Math.PI*2,sp=1.4+Math.random()*4.3*power;p.x=pos.x+(Math.random()-.5)*.4;p.y=pos.y+.85+Math.random()*.45;p.z=pos.z+(Math.random()-.5)*.4;p.vx=Math.cos(ang)*sp;p.vz=Math.sin(ang)*sp;p.vy=.6+Math.random()*3;p.t=.65+Math.random()*.60;p.floor=groundY}
  if(pos.y-groundY<3.5)place(pos.x,groundY,pos.z,killed?1.2+Math.random()*.35:.45+power*.24,killed?28:15);
  tick(0);
 }
 function tick(dt){
  if(window.gamePrefs?.blood===false){pts.visible=stains.visible=false;for(const p of particles)p.t=0;for(const q of spots)q.t=0;active=ground=0;dirty=true;return}
  if(!active&&!ground&&!dirty&&!particles.some(p=>p.t>0))return;
  active=0;ground=0;
  for(let k=0;k<cap;k++){const p=particles[k];if(p.t>0){p.t-=dt;p.vy-=13*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.y<=p.floor+.08){if(k%7===0)place(p.x,p.floor,p.z,.16+Math.random()*.12,9);p.t=0}if(p.t>0)active++}a[k*3]=p.x;a[k*3+1]=p.t>0?p.y:-100;a[k*3+2]=p.z}
  pts.visible=active>0;geo.attributes.position.needsUpdate=true;
  if(dirty||spots.some(q=>q.t>0)){for(let k=0;k<stainCount;k++){const q=spots[k];if(q.t>0)q.t-=dt;if(q.t>0)ground++;d.position.set(q.x,q.t>0?q.y:-100,q.z);d.rotation.set(-Math.PI/2,0,q.rot);d.scale.setScalar(q.t>0?q.r*Math.min(1,q.t/2):0);d.updateMatrix();stains.setMatrixAt(k,d.matrix)}stains.instanceMatrix.needsUpdate=true;dirty=false}
  stains.visible=ground>0
 }
 return {blood,tick,stats:()=>({particles:active,stains:ground,visible:pts.visible,decals:stains.visible})};
};
