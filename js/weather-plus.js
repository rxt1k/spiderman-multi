/* Local weather details: low draw-call pooled wet-street reflections, snow caps and splashes. */
(()=>{
 const cap=isMob()?28:52,plane=new T.PlaneGeometry(1,1),o=new T.Object3D(),uv=new T.Vector3();
 const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d'),r=g.createRadialGradient(32,32,3,32,32,31);r.addColorStop(0,'rgba(205,229,248,.68)');r.addColorStop(.65,'rgba(141,171,199,.4)');r.addColorStop(1,'rgba(79,117,157,0)');g.fillStyle=r;g.fillRect(0,0,64,64);
 const wet=new T.InstancedMesh(plane,new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,opacity:0,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide}),cap);wet.frustumCulled=false;wet.visible=false;S.add(wet);
 const snow=new T.InstancedMesh(plane,new T.MeshLambertMaterial({color:0xe4edf4,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide}),cap);snow.frustumCulled=false;snow.visible=false;S.add(snow);
 const splGeo=new T.BufferGeometry(),splat=new Float32Array(cap*3);splGeo.setAttribute('position',new T.BufferAttribute(splat,3));const drops=new T.Points(splGeo,new T.PointsMaterial({color:0xc5e4fa,size:.15,transparent:true,opacity:.55,depthWrite:false}));drops.visible=false;drops.frustumCulled=false;S.add(drops);
 let tx=-999,tz=-999,t=0;function tile(){const x=Math.floor(p.x/32),z=Math.floor(p.z/32);if(x===tx&&z===tz)return;tx=x;tz=z;let i=0;for(let a=-3;a<=3&&i<cap;a++)for(let b=-3;b<=3&&i<cap;b++){const wx=(x+a)*32+10,wz=(z+b)*32+17;
 if(near1(wx,wz).some(b=>wx>b.x0&&wx<b.x1&&wz>b.z0&&wz<b.z1))continue;o.position.set(wx,.055,wz);o.rotation.set(-Math.PI/2,0,(i%5)*.6);o.scale.set(3+i%3,1.4+i%4*.3,1);o.updateMatrix();wet.setMatrixAt(i++,o.matrix)}
 wet.count=i;wet.instanceMatrix.needsUpdate=true;
 i=0;const nearby=nearR(p.x,p.z,2).filter(b=>b.h>3&&b.x1-b.x0>5&&b.z1-b.z0>5).sort((a,b)=>Math.hypot((a.x0+a.x1)/2-p.x,(a.z0+a.z1)/2-p.z)-Math.hypot((b.x0+b.x1)/2-p.x,(b.z0+b.z1)/2-p.z)).slice(0,cap);
 for(const b of nearby){o.position.set((b.x0+b.x1)/2,b.h+.13,(b.z0+b.z1)/2);o.rotation.set(-Math.PI/2,0,0);o.scale.set((b.x1-b.x0)*.97,(b.z1-b.z0)*.97,1);o.updateMatrix();snow.setMatrixAt(i++,o.matrix)}snow.count=i;snow.instanceMatrix.needsUpdate=true}
 function tick(dt){if(WX.c.rain>.02||WX.c.snow>.02){tile();t+=dt;if(WX.c.rain>.1&&p.y<12){for(let i=0;i<cap;i++){const a=i*2.39996,rr=4+(i%11)*2;splat[i*3]=p.x+Math.cos(a+t*.11)*rr;splat[i*3+1]=.07+Math.max(0,Math.sin(t*9+i*2))*.3;splat[i*3+2]=p.z+Math.sin(a+t*.11)*rr}splGeo.attributes.position.needsUpdate=true}}}
 function draw(){wet.visible=WX.c.rain>.02;wet.material.opacity=Math.min(.65,WX.c.rain*.35);snow.visible=WX.c.snow>.02;snow.material.opacity=Math.min(.89,WX.c.snow*.85);drops.visible=WX.c.rain>.15&&p.y<12&&mode==='play'}
 window.WeatherPlus={tick,draw};
})();
