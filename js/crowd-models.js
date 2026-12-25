/* Original human-shaped, articulated crowd meshes. Shared vertex-colour geometry,
   rounded anatomy and clothing details; six variants and two mesh LODs. */
(function(T){
 const cache=new Map(),mat=new T.MeshLambertMaterial({vertexColors:true});
 function make(parts,low=false){
  const pos=[],colors=[],idx=[];let offset=0;
  const push=(geo,c)=>{const g=geo.index?geo:geo.toNonIndexed(),p=g.attributes.position,c0=new T.Color(c);
    for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));colors.push(c0.r,c0.g,c0.b)}
    if(g.index)for(let i=0;i<g.index.count;i++)idx.push(offset+g.index.getX(i));else for(let i=0;i<p.count;i++)idx.push(offset+i);
    offset+=p.count;geo.dispose();
  };
  const n=low?8:16;
  function loft(rings,c,n0=n){
    if(rings[0][0]>rings[rings.length-1][0])rings=rings.slice().reverse();let p=[],ix=[];
    for(let r=0;r<rings.length;r++){const [y,rx,rz,cz=0]=rings[r];for(let i=0;i<n0;i++){const a=i/n0*Math.PI*2;p.push(Math.sin(a)*rx,y,Math.cos(a)*rz+cz)}}
    for(let r=0;r<rings.length-1;r++)for(let i=0;i<n0;i++){const a=r*n0+i,b=r*n0+(i+1)%n0;ix.push(a,b,b+n0,a,b+n0,a+n0)}
    ix.push(...Array.from({length:n0-2},(_,i)=>[0,i+2,i+1]).flat());let k=(rings.length-1)*n0;ix.push(...Array.from({length:n0-2},(_,i)=>[k,k+i+1,k+i+2]).flat());
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);push(g,c);
  }
  function ell(x,y,z,rx,ry,rz,c,segments=n){const g=new T.SphereGeometry(1,segments,Math.max(5,Math.floor(segments*.65)));g.scale(rx,ry,rz);g.translate(x,y,z);push(g,c)}
  function strip(x,y,z,w,h,d,c){let g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);push(g,c)}
  parts({loft,ell,strip,n});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();return g;
 }
 const skin=[0xc58c69,0x9a6548,0xe0b495,0x704a35,0xb67c52,0xe7bda2],shirts=[0x435e77,0xb25542,0x6b7e54,0xe4d4b9,0x334653,0x6c4d6a],pants=[0x253344,0x494c49,0x30343c,0x514436,0x2f3947,0x45464d],hair=[0x241c1a,0x403029,0x171819,0x30221c,0x29231f,0x4e352c];
 function variant(i,low){const key=i+':'+low;if(cache.has(key))return cache.get(key);const j=i%6,uniform=i>=12,S=skin[j],C=uniform?0x203751:i<6?shirts[j]:[0xa98c60,0x3a7774,0x895b40,0x555c73,0x9a7a88,0x846e3c][j],P=uniform?0x182a3d:pants[j],H=hair[j],short=!uniform&&i%3===0;
  const torso=make(({loft,ell,strip})=>{
    loft([[.72,.145,.10],[.78,.205,.135],[.91,.205,.135],[1.08,.205,.135],[1.22,.235,.14],[1.31,.245,.12],[1.36,.18,.10],[1.40,.072,.06]],C);
    loft([[1.35,.068,.063],[1.47,.067,.065]],S);
    strip(0,.80,.132,.33,.026,.012,P);strip(0,.80,.144,.06,.033,.02,0x88817b);
    if(i===7||i===9){loft([[.72,.185,.15],[.87,.22,.15],[1.08,.21,.15],[1.24,.24,.15],[1.35,.18,.12]],C);strip(0,1.07,.159,.015,.49,.015,0xaaa9a8)}
    if(i===6||i===10){ell(0,1.08,-.16,.18,.25,.075,0x3b4145,low?6:12);for(const k of [-1,1])strip(k*.13,1.17,.145,.035,.28,.025,0x42494d)}
    if(uniform){strip(0,1.07,.15,.015,.43,.025,0x0f1924);strip(-.125,1.22,.151,.075,.058,.018,0xc9b06c);strip(.12,1.18,.151,.09,.055,.018,0x172739);strip(0,.79,.16,.4,.065,.027,0x14191f);for(const k of [-1,1])strip(k*.20,.80,.12,.08,.13,.11,0x18202a)}
    if(!low){strip(0,1.08,.139,.012,.42,.01,i%2?0x28313a:0xd2c5b1);strip(-.11,1.13,.145,.09,.085,.011,C);ell(0,1.32,.118,.078,.035,.019,S,10)}
  },low);
  const head=make(({loft,ell,strip})=>{
   // Tapered skull, jaw, cheekbones, forehead and chin.
   loft([[-.145,.035,.039,.015],[-.122,.076,.070,.015],[-.075,.102,.091,.01],[-.005,.112,.105,.006],[.065,.110,.096,0],[.117,.088,.078,-.008],[.147,.032,.033,-.012],[.153,.005,.006,-.012]],S);
   for(const s of [-1,1]){ell(s*.111,-.015,.003,.024,.047,.022,S,low?6:10);
    if(!low){ell(s*.046,.009,.104,.025,.011,.010,0xe4ded3,10);ell(s*.046,.009,.113,.009,.009,.004,0x49322a,8);ell(s*.046,.026,.105,.031,.006,.006,H,8)}}
   if(!low){ell(0,-.02,.117,.018,.034,.025,S,10);ell(0,-.077,.095,.036,.007,.009,0x925a4d,9)}
   loft([[.045,.113,.095,-.01],[.09,.116,.101,-.009],[.132,.091,.083,-.014],[.153,.044,.041,-.015],[.157,.005,.006,-.015]],H);
   if(i===3||i===5||i===8||i===10)ell(0,.005,-.074,.103,.131,.057,H,low?8:14);if(i===8||i===10)ell(0,-.12,-.085,.108,.16,.06,H,low?8:12);if(i===6||i===11){loft([[.087,.116,.106],[.145,.097,.095],[.17,.032,.032]],0x303e48);strip(0,.09,.133,.21,.025,.11,0x303e48)}
  },low);
  const arm=make(({loft,ell})=>{
    loft([[0,.058,.06],[-.06,.069,.064],[-.16,.061,.057],[-.25,.052,.052]],C);
    loft([[-.25,.052,.05],[-.31,.052,.049],[-.40,.041,.039],[-.47,.028,.031]],short?S:C);
    ell(0,-.49,.006,.035,.062,.028,S,low?8:12);
  },low);
  const leg=make(({loft,ell})=>{
    loft([[0,.10,.095],[-.08,.095,.09],[-.23,.080,.074],[-.34,.066,.067],[-.45,.071,.065],[-.61,.048,.052],[-.68,.045,.049]],P);
    ell(0,-.69,.045,.065,.048,.115,0x37363a,low?8:14);
    if(!low)ell(0,-.705,.044,.068,.014,.12,0x828282,10);
  },low);
  const upperArm=make(({loft})=>{loft([[0,.057,.059],[-.065,.070,.064],[-.17,.061,.057],[-.255,.052,.051]],C)},low);
  const foreArm=make(({loft,ell})=>{loft([[.015,.053,.051],[-.06,.049,.046],[-.15,.039,.038],[-.22,.027,.03]],short?S:C);ell(0,-.245,.008,.035,.057,.028,S,low?6:10)},low);
  const thigh=make(({loft})=>{loft([[0,.105,.093],[-.10,.096,.09],[-.24,.079,.072],[-.34,.067,.06]],P)},low);
  const shin=make(({loft,ell})=>{loft([[.014,.067,.064],[-.11,.063,.060],[-.24,.047,.051],[-.34,.045,.049]],P);ell(0,-.35,.046,.067,.048,.116,0x33363c,low?6:12);if(!low)ell(0,-.365,.046,.065,.015,.116,0x626a72,10)},low);
  const v={torso,head,arm,leg,upperArm,foreArm,thigh,shin};cache.set(key,v);return v;
 }
 // Render crowd with per-variant instancing. The old scene nodes are retained as
 // animation/collision pivots, not as individual render meshes.
 function joints(q){q.elbows=q.arms.map(a=>{const e=new T.Group();e.position.y=-.25;a.add(e);return e});q.knees=q.legs.map(a=>{const e=new T.Group();e.position.y=-.34;a.add(e);return e})}
 window.poseCivilian=function(q,dt,walking=true){if(!q.elbows||!q.knees||!q.g.visible)return;const k=1-Math.exp(-15*Math.min(dt,.1)),dead=q.st==='dead'||q.st==='down',web=q.st==='web'||q.st==='held';for(let i=0;i<2;i++){const a=q.arms[i],l=q.legs[i],e=q.elbows[i],b=q.knees[i];const amp=Math.abs(l.rotation.x),bend=dead?.42:web?.65:walking?Math.max(.05,-l.rotation.x)*1.12+amp*.12:.10,elbow=dead?-.52:web?-.85:Math.abs(a.rotation.x)>.85?-.88:walking?-.26-.65*Math.max(0,-a.rotation.x):-.16;b.rotation.x+=(bend-b.rotation.x)*k;e.rotation.x+=(elbow-e.rotation.x)*k;a.rotation.z+=(((i?.075:-.075)+(walking?Math.sin(q.ph||0)*.028:0))-a.rotation.z)*k}
 if(q.torsoNode){const sway=walking?Math.sin(q.ph||0)*.037:Math.sin(performance.now()/500)*.008;q.torsoNode.rotation.z+=(sway-q.torsoNode.rotation.z)*k;q.torsoNode.rotation.y+=((walking?Math.sin(q.ph||0)*.065:0)-q.torsoNode.rotation.y)*k}}
 window.makeDetailedPerson=function(opts={}){const i=opts.uniform?12:Math.floor(Math.random()*12),v=variant(i,false),g=new T.Group();g.rotation.order='YXZ';
 const mesh=(geo,x,y,z,parent)=>{const o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o};
 const pivot=(x,y,geo)=>{const p=new T.Group();p.position.set(x,y,0);g.add(p);mesh(geo,0,0,0,p);return p};
 mesh(v.torso,0,0,0,g);const head=mesh(v.head,0,1.56,0,g),arms=[pivot(-.254,1.28,v.upperArm),pivot(.254,1.28,v.upperArm)],legs=[pivot(-.108,.76,v.thigh),pivot(.108,.76,v.thigh)];
 const q={g,head,arms,legs,ph:Math.random()*6};joints(q);for(const e of q.elbows)mesh(v.foreArm,0,0,0,e);for(const e of q.knees)mesh(v.shin,0,0,0,e);
 g.scale.set(1,opts.h||1,1);return q
 };
 window.upgradeCrowd=function(scene,peds,stallPeople,STL){
   const list=[],groups=new Map(),mat4=new T.Matrix4();
   const add=(q,i)=>{if(!q||!q.g||!q.arms||!q.legs||q.arms.length!==2||q.legs.length!==2||q.legs.some(x=>!x.isGroup)||q.arms.some(x=>!x.isGroup))return;
    const g=q.g,head=new T.Group();head.position.set(0,1.56,0);
    for(const o of g.children.slice())if(!q.arms.includes(o)&&!q.legs.includes(o))g.remove(o);
    g.add(head);q.head=head;q.phone=q.bag=q.coffee=null;
    q.arms.forEach((a,k)=>{a.clear();a.position.set(k?.254:-.254,1.28,0)});
    q.legs.forEach((a,k)=>{a.clear();a.position.set(k?.108:-.108,.76,0)});
    joints(q);const torsoNode=new T.Group();g.add(torsoNode);q.torsoNode=torsoNode;const style=i%12;g.scale.set(0.89+(style%4)*.066,.94+(style%5)*.028,0.92+(style%3)*.055);list.push({q,i:style,nodes:[[torsoNode,'torso'],[head,'head'],...q.arms.map(a=>[a,'arm']),...q.legs.map(a=>[a,'leg'])],nearNodes:[[torsoNode,'torso'],[head,'head'],...q.arms.map(a=>[a,'upperArm']),...q.legs.map(a=>[a,'thigh']),...q.elbows.map(a=>[a,'foreArm']),...q.knees.map(a=>[a,'shin'])]});
   };
   peds.forEach(add);(STL||[]).forEach((s,i)=>{(s.cust||[]).forEach((q,j)=>add(q,i+j))});
   for(let i=0;i<12;i++)for(const low of [false,true])for(const part of (low?['torso','head','arm','leg']:['torso','head','upperArm','foreArm','thigh','shin'])){
     const m=new T.InstancedMesh(variant(i,low)[part],mat,Math.max(2,list.length*2));m.count=0;m.frustumCulled=false;
     m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);groups.set(i+':'+low+':'+part,m);
   }
   return (x,z,playerY)=>{for(const m of groups.values())m.count=0;
    for(const c of list){if(!c.q.g.visible)continue;const d=(c.q.g.position.x-x)**2+(c.q.g.position.z-z)**2;if(d>115*115||Math.abs(playerY-c.q.g.position.y)>120)continue;
     const low=d>24*24;window.poseCivilian(c.q,1/60,c.q.st==='walk'||c.q.st==='leave'||c.q.st==='act');c.q.g.updateMatrixWorld(true);
     for(const [node,part] of (low?c.nodes:c.nearNodes)){const m=groups.get(c.i+':'+low+':'+part);m.setMatrixAt(m.count++,node.matrixWorld)}
    }
    for(const m of groups.values()){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}
   };
 };
})(window.THREE);
