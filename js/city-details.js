// Original procedural decoration. Separate seed keeps the shared city layout unchanged.
window.decorateCity = function(T,S,roofs,B,N,P){
  let seed=194728; const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const batches=new Map(),unit=new T.BoxGeometry(1,1,1),obj=new T.Object3D();
  const material=new T.MeshLambertMaterial({color:0xffffff});
  const color=new T.Color();
  function box(x,y,z,w,h,d,c,rot=0){
    const k=Math.floor(x/128)+','+Math.floor(z/128);
    let a=batches.get(k);if(!a){a=[];batches.set(k,a)}
    obj.position.set(x,y,z);obj.rotation.set(0,rot,0);obj.scale.set(w,h,d);obj.updateMatrix();
    a.push([obj.matrix.clone(),c]);
  }
  const key=(x,z)=>x.toFixed(2)+','+z.toFixed(2), byCenter=new Map();
  for(const b of B){const k=key((b.x0+b.x1)/2,(b.z0+b.z1)/2);let list=byCenter.get(k);if(!list)byCenter.set(k,list=[]);list.push(b)}
  for(const r of roofs){
    if(Math.abs(r.x-256)<31&&Math.abs(r.z-256)<31)continue;
    if(r.h>150||r.w<12||r.d<12)continue;
    // Crowned towers have a smaller upper roof. Use the actual collision footprint.
    const candidates=byCenter.get(key(r.x,r.z))||[],top=candidates.find(b=>Math.abs(b.h-r.h)<.01);
    if(!top)continue;
    const w=top.x1-top.x0,d=top.z1-top.z0,h=r.h,x=r.x,z=r.z;
    if(w<10||d<10)continue;
    // Roof caps and ventilation housings; center remains clear for landing.
    box(x,h+.055,z,w*.94,.11,d*.94,0x535b63);
    if(rand()<.65){
      const xx=x-w*.32,zz=z-d*.32;
      box(xx,h+.46,zz,2.4,.9,1.65,0xa2a8a9);
      box(xx,h+.94,zz,2.55,.14,1.8,0x3c454b);
      for(let i=0;i<5;i++)box(xx-0.92+i*.46,h+.47,zz+.84,.12,.43,.055,0x36454a);
    }
    if(rand()<.46){box(x+w*.32,h+.11,z+d*.32,2.4,.2,1.5,0x142b48,-.15);
      for(let q=0;q<4;q++)box(x+w*.32-.85+q*.56,h+.23,z+d*.32,.035,.045,1.38,0x97b5cf,-.15)}
    // Facade entrance, canopy and vertical structural mullions on street-facing side.
    const bx=candidates.find(b=>!b.y0);
    if(!bx)continue;
    const bd=bx.z1-bx.z0,bw=bx.x1-bx.x0,side=z%64<32?-1:1,front=z+side*(bd/2+.035);
    box(x,1.55,front,3.25,3.1,.11,0x253d4d);
    box(x,1.55,front+side*.08,.12,3.1,.11,0x9ba7ad);
    box(x,3.28,front+side*.65,4.65,.27,1.35,0x333c46);
    box(x,3.43,front+side*1.27,4.8,.12,.13,[0xc54b3f,0xdbaa56,0x507a83,0x789367][Math.floor(rand()*4)]);
    if(rand()<.65){
      for(const sx of [-1,1])box(x+sx*bw*.37,bx.h*.5,front,.22,bx.h,.16,0x899298);
      box(x,5.1,front+side*.05,bw,.18,.16,0x899298);
    }
  }
  // Street furniture sits on the inner sidewalk, never in vehicle lanes.
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    if(i===1)continue;
    const x=i*P,z=j*P;
    if((i+j)%3===0){
      const xx=x-17,zz=z+20.8;
      box(xx,.67,zz,2.5,.13,.65,0x9e744d);box(xx,1.07,zz-.27,2.5,.55,.11,0x805e40);
      for(const s of [-1,1])box(xx+s*.85,.33,zz,.16,.66,.5,0x30373d);
      box(xx+2.1,.46,zz,.69,.92,.69,0x385753);box(xx+2.1,.91,zz,.77,.12,.77,0x262f32);
    }
    if((i*7+j)%4===1){
      const xx=x+19.8,zz=z-16;
      box(xx,.24,zz,2.4,.48,2.4,0x979a94);box(xx,.49,zz,2.08,.08,2.08,0x425f3d);
      for(let k=0;k<5;k++)box(xx+(rand()-.5)*1.5,.65,zz+(rand()-.5)*1.5,.36,.36,.36,0x537c49);
    }
    // Discrete lane dashes and stop bars, avoiding the river corridor.
    if(i>1&&i<N-1&&j<N-1){
      for(const s of [-1,1]){
        box(x+32+s*2.8,.039,z+13,.13,.012,4.0,0xd8d9d4);
        box(x+13,.039,z+32+s*2.8,4.0,.012,.13,0xd8d9d4);
      }
      box(x+32,.046,z+18,12,.013,.27,0xd8d9d4);
      box(x+18,.046,z+32,.27,.013,12,0xd8d9d4);
    }
  }
  const tiles=[];
  for(const [key,entries] of batches){
    const mesh=new T.InstancedMesh(unit,material,entries.length);
    entries.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.setHex(c))});
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    mesh.frustumCulled=false;S.add(mesh);
    const [x,z]=key.split(',').map(Number);tiles.push({mesh,x:x*128+64,z:z*128+64});
  }
  return (x,z,r)=>{for(const t of tiles)t.mesh.visible=(t.x-x)**2+(t.z-z)**2<(r+92)**2};
};
