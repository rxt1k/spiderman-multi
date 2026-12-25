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
 function variant(i,low){const key=i+':'+low;if(cache.has(key))return cache.get(key);const S=skin[i],C=shirts[i],P=pants[i],H=hair[i],short=i%3===0;
  const torso=make(({loft,ell,strip})=>{
    loft([[.72,.145,.10],[.78,.205,.135],[.91,.205,.135],[1.08,.205,.135],[1.22,.235,.14],[1.31,.245,.12],[1.36,.18,.10],[1.40,.072,.06]],C);
    loft([[1.35,.068,.063],[1.47,.067,.065]],S);
    strip(0,.80,.132,.33,.026,.012,P);strip(0,.80,.144,.06,.033,.02,0x88817b);
    if(!low){strip(0,1.08,.139,.012,.42,.01,i%2?0x28313a:0xd2c5b1);strip(-.11,1.13,.145,.09,.085,.011,C);ell(0,1.32,.118,.078,.035,.019,S,10)}
  },low);
  const head=make(({loft,ell,strip})=>{
   // Tapered skull, jaw, cheekbones, forehead and chin.
   loft([[-.145,.035,.039,.015],[-.122,.076,.070,.015],[-.075,.102,.091,.01],[-.005,.112,.105,.006],[.065,.110,.096,0],[.117,.088,.078,-.008],[.147,.032,.033,-.012],[.153,.005,.006,-.012]],S);
   for(const s of [-1,1]){ell(s*.111,-.015,.003,.024,.047,.022,S,low?6:10);
    if(!low){ell(s*.046,.009,.104,.025,.011,.010,0xe4ded3,10);ell(s*.046,.009,.113,.009,.009,.004,0x49322a,8);ell(s*.046,.026,.105,.031,.006,.006,H,8)}}
   if(!low){ell(0,-.02,.117,.018,.034,.025,S,10);ell(0,-.077,.095,.036,.007,.009,0x925a4d,9)}
   loft([[.045,.113,.095,-.01],[.09,.116,.101,-.009],[.132,.091,.083,-.014],[.153,.044,.041,-.015],[.157,.005,.006,-.015]],H);
   if(i===3||i===5)ell(0,.005,-.074,.103,.131,.057,H,low?8:14);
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
  const v={torso,head,arm,leg};cache.set(key,v);return v;
 }
 // Render crowd with per-variant instancing. The old scene nodes are retained as
 // animation/collision pivots, not as individual render meshes.
 window.upgradeCrowd=function(scene,peds,stallPeople,STL){
   const list=[],groups=new Map(),mat4=new T.Matrix4();
   const add=(q,i)=>{if(!q||!q.g||!q.arms||!q.legs||q.arms.length!==2||q.legs.length!==2||q.legs.some(x=>!x.isGroup)||q.arms.some(x=>!x.isGroup))return;
    const g=q.g,head=new T.Group();head.position.set(0,1.56,0);
    for(const o of g.children.slice())if(!q.arms.includes(o)&&!q.legs.includes(o))g.remove(o);
    g.add(head);q.head=head;q.phone=q.bag=q.coffee=null;
    q.arms.forEach((a,k)=>{a.clear();a.position.set(k?.254:-.254,1.28,0)});
    q.legs.forEach((a,k)=>{a.clear();a.position.set(k?.108:-.108,.76,0)});
    list.push({q,i:i%6,nodes:[[g,'torso'],[head,'head'],...q.arms.map(a=>[a,'arm']),...q.legs.map(a=>[a,'leg'])]});
   };
   peds.forEach(add);(STL||[]).forEach((s,i)=>{(s.cust||[]).forEach((q,j)=>add(q,i+j))});
   for(let i=0;i<6;i++)for(const low of [false,true])for(const part of ['torso','head','arm','leg']){
     const m=new T.InstancedMesh(variant(i,low)[part],mat,Math.max(2,list.length*2));m.count=0;m.frustumCulled=false;
     m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);groups.set(i+':'+low+':'+part,m);
   }
   return (x,z,playerY)=>{for(const m of groups.values())m.count=0;
    for(const c of list){if(!c.q.g.visible)continue;const d=(c.q.g.position.x-x)**2+(c.q.g.position.z-z)**2;if(d>115*115||Math.abs(playerY-c.q.g.position.y)>120)continue;
     c.q.g.updateMatrixWorld(true);const low=d>27*27;
     for(const [node,part] of c.nodes){const m=groups.get(c.i+':'+low+':'+part);m.setMatrixAt(m.count++,node.matrixWorld)}
    }
    for(const m of groups.values()){m.visible=m.count>0;if(m.visible)m.instanceMatrix.needsUpdate=true}
   };
 };
})(window.THREE);
