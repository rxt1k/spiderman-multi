/* Free-roam powers for the two code-unlocked heroes. Shared world, no missions. */
(()=>{
 const is=()=>SecretRig.has(CHAR),flash=()=>CHAR==='flash',C=(x,a,b)=>Math.max(a,Math.min(b,x)),V=()=>new T.Vector3(),origin=V(),lastSafe=V(),dir=V();
 let energy=100,slow=false,freeze=false,over=false,fly=false,glide=false,dash=0,slam=false,field=0,storm=0,fieldClock=0,atk=0,cd=0,phaseWas=false,carried=null,character='',trailT=0,burstT=0,prev=V(),holdSprint=false,action="",actionT=0,actionLen=.6;
 const flashFX=createFlashEffects(T,S,cam);window.flashFX=flashFX;let combo=0,batThrow=0,land=0,spin=0,prevHeading=0,smokeT=0,sprintMax=155;const lines=[],rings=[],mat=new T.LineBasicMaterial({color:0xffdb66,transparent:true,opacity:.93,depthWrite:false,toneMapped:false});
 for(let i=0;i<26;i++){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(27),3));const m=new T.Line(g,mat.clone());m.frustumCulled=false;m.visible=false;S.add(m);lines.push({m,t:0,ttl:1})}
 const rg=new T.TorusGeometry(1,.035,5,40);
 for(let i=0;i<8;i++){const m=new T.Mesh(rg,new T.MeshBasicMaterial({color:0xffd963,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.visible=false;S.add(m);rings.push({m,t:0,ttl:1,r:1})}
 const dome=new T.Mesh(new T.SphereGeometry(9,18,10),new T.MeshBasicMaterial({color:0xffda58,wireframe:true,transparent:true,opacity:.15,depthWrite:false}));dome.visible=false;S.add(dome);let li=0,ri=0;function bolt(a,b,color=0xffe874,ttl=.3){if(flash()){flashFX.zap(a,b,Math.max(ttl,.35),Math.min(3,Math.max(.8,a.distanceTo(b)*.05)));return}const q=lines[li++%lines.length],at=q.m.geometry.attributes.position;for(let i=0;i<9;i++){let k=i/8,j=i===0||i===8?0:.45+Math.min(2,a.distanceTo(b)*.018);at.setXYZ(i,a.x+(b.x-a.x)*k+(Math.random()-.5)*j,a.y+(b.y-a.y)*k+(Math.random()-.5)*j,a.z+(b.z-a.z)*k+(Math.random()-.5)*j)}at.needsUpdate=true;q.m.material.color.setHex(color);q.m.material.opacity=1;q.t=q.ttl=ttl;q.m.visible=true}
 function wave(pos,r=18,color=0xffda62){const q=rings[ri++%rings.length];q.m.position.copy(pos);q.m.position.y+=.22;q.m.material.color.setHex(color);q.t=q.ttl=.65;q.r=r;q.m.visible=true;q.m.scale.setScalar(.1)}
 const projectiles=[],smokes=[],smokeTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),v=g.createRadialGradient(32,32,2,32,32,32);v.addColorStop(0,'#d3dbe5b0');v.addColorStop(.5,'#adb8c77a');v.addColorStop(1,'#9faab900');g.fillStyle=v;g.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 const sh=new T.Shape(),half=[[0,.14],[.18,.2],[.55,.1],[.42,-.04],[.3,.03],[.17,-.12],[0,-.2]];sh.moveTo(0,.14);for(const q of half.slice(1))sh.lineTo(q[0],q[1]);for(const q of half.slice(0,-1).reverse())sh.lineTo(-q[0],q[1]);sh.closePath();
 const bg=new T.ShapeGeometry(sh),bm=new T.MeshStandardMaterial({color:0x141923,metalness:.8,roughness:.3,side:T.DoubleSide,emissive:0x2f3442,emissiveIntensity:.3});
 for(let i=0;i<6;i++){const m=new T.Mesh(bg,bm);m.visible=false;m.rotation.x=-Math.PI/2;S.add(m);projectiles.push({m,t:0,end:V(),vel:V(),target:null})}
 for(let i=0;i<22;i++){const m=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,depthWrite:false,opacity:.6,color:0x687789}));m.visible=false;S.add(m);smokes.push({m,t:0,v:V()})}
 function throwBat(){const q=projectiles.find(o=>o.t<=0)||projectiles[0],a=p.clone().add(new T.Vector3(0,1.35,0)),t=ray(45)[0];q.m.position.copy(a);q.end.copy(t?t.g.position.clone().add(new T.Vector3(0,1,0)):a.clone().addScaledVector(_fw(),34));q.vel.copy(q.end).sub(a).normalize().multiplyScalar(48);q.target=t;q.t=Math.min(.97,a.distanceTo(q.end)/48);q.m.visible=true;batThrow=.55}
 function smoke(){smokeT=3;for(const q of smokes){q.t=2+Math.random()*2;q.m.position.copy(p).add(new T.Vector3((Math.random()-.5)*2,.3,(Math.random()-.5)*2));q.v.set((Math.random()-.5)*3,.8+Math.random()*.9,(Math.random()-.5)*3);q.m.visible=true;q.m.scale.setScalar(.9)}}
 function grapple(){if(zip){zip=null;webL.visible=false;glide=true;return}const f=_fw();let best=null,score=-Infinity;for(const b of nearR(p.x,p.z,3)){if(b.h<p.y+3||b.x1-b.x0<7||b.z1-b.z0<7)continue;const x=(b.x0+b.x1)/2,z=(b.z0+b.z1)/2,dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),a=(dx*f.x+dz*f.z)/(d||1);if(d>125||a<.08)continue;const sc=a*3-d*.012-(b.h-p.y)*.002;if(sc>score){score=sc;best=b}}if(!best){zipGo();return}zip={t:new T.Vector3((best.x0+best.x1)/2,best.h+2.4,(best.z0+best.z1)/2),T:0};webL.visible=true;grounded=false;glide=false;v.y=Math.max(v.y,15);snd(500,1400,.13,'sawtooth',.10)}
 const bar=document.createElement('div');bar.id='secretEnergy';bar.innerHTML='<strong></strong><span><i></i></span><b>100</b>';document.body.appendChild(bar);
 const panel=document.createElement('div');panel.id='secretPowers';panel.hidden=true;document.body.appendChild(panel);for(const type of ['pointerdown','mousedown','touchstart'])panel.addEventListener(type,e=>e.stopPropagation());
 const toggle=document.createElement('button');toggle.id='secretToggle';toggle.className='tb';toggle.textContent='ABILITIES';toggle.onclick=e=>{e.stopPropagation();panel.hidden=!panel.hidden;if(!panel.hidden&&document.pointerLockElement){window.freeCursor=true;document.exitPointerLock()}};document.body.appendChild(toggle);
 const flashKeys={F:'Lightning dash',Q:'Slow time',R:'Vortex',G:'Air slam',C:'Chain lightning',V:'Thunderstorm',Z:'Overcharge',T:'Lightning flight',B:'Blink',X:'Tesla dome',H:'Punch',J:'Grab / throw',U:'Throw lightning',Y:'Freeze time',N:'Super leap'};
 const batKeys={E:'Grapple',Q:'Glide',F:'Batarang',C:'Melee',V:'Ground strike',U:'Detective vision',B:'Smoke bomb',N:'Leap',R:'Recenter'};
 function reset(id){if(carried){carried.st='walk';carried=null}character=id;action="";actionT=0;flashFX.reset();combo=0;batThrow=land=spin=smokeT=0;energy=100;slow=freeze=over=fly=glide=slam=phaseWas=false;dash=field=storm=atk=cd=0;holdSprint=false;window.secretMobilePhase=false;prev.copy(p);lastSafe.copy(p);panel.hidden=true;bar.style.display='none';panel.replaceChildren();
 for(const [key,label] of Object.entries(id==='flash'?flashKeys:batKeys)){const b=document.createElement('button');b.textContent=key+'  ·  '+label;b.onclick=e=>{e.stopPropagation();cast(key)};panel.append(b)}
 if(is()){$('mSwing').textContent=flash()?'SPRINT':'GRAPPLE';$('mFire').textContent=flash()?'LIGHTNING':'BATARANG';$('mSling').textContent=flash()?'PHASE':'GLIDE'}
 }
 const charge=n=>{if(energy<n||cd>0)return false;energy-=n;cd=.16;return true};
 const ray=(range,wide=false)=>{const f=_fw(),list=[];const add=(q,k,g)=>{if(!g.visible||q.st==='dead'||q.st==='down'||q.st==='held'||q.st==='web'||q.st==='away')return;const d=g.position.distanceTo(p);if(d>range)return;if(!wide&&(g.position.x-p.x)*f.x+(g.position.z-p.z)*f.z<d*.22)return;list.push({q,k,g,d})};
 for(const q of peds)add(q,'p',q.g);for(const c of(window.__police?.cops||[]))if(c.act&&!c.inCar&&c.sc.root.visible)add(c,'cop',c.P.g);
 for(const s of STL)if(s.g.visible)for(const q of s.cust)add(q,'c',q.g);
 return list.sort((a,b)=>a.d-b.d)};
 function hit(t,n,flingIt=false){if(!t)return;if(t.k==='cop')window.__police?.damageCop(t.q,n);else window.damageCivilian?.(t.q,t.k,n,true);if(!mute)snd(180,70,.10,'square',.13)}
 function fire(range,n,count=1,wide=false){let a=p.clone().add(new T.Vector3(0,1.25,0)),list=ray(range,wide).slice(0,count);if(flash()&&count>1){for(const c of cars.filter(c=>c.g.visible&&!c.secretThrow&&c.g.position.distanceTo(p)<range).slice(0,Math.min(count,6))){const b=c.g.position.clone().add(new T.Vector3(0,.8,0));bolt(a,b);const d=c.g.position.clone().sub(p).setY(0).normalize().multiplyScalar(15);c.secretThrow={t:1.1,vy:10,v:d};a=b}}if(!list.length){const f=_fw();bolt(a,a.clone().addScaledVector(f,Math.min(range,23)),flash()?0xffd963:0xbdcbd8);return}
 for(const t of list){const b=t.g.position.clone().add(new T.Vector3(0,.95,0));bolt(a,b,flash()?0xffd963:0xc9d4e4);hit(t,n,n>40);a=b}}
 function area(r,n,count=8){if(flash()&&r>18)for(const c of cars.filter(c=>c.g.visible&&!c.secretThrow&&c.g.position.distanceTo(p)<r).slice(0,5)){c.secretThrow={t:1.15,vy:10,v:c.g.position.clone().sub(p).setY(0).normalize().multiplyScalar(12)}}wave(p,r,flash()?0xffd963:0x9eacc7);for(const t of ray(r,true).slice(0,count)){bolt(p.clone().add(new T.Vector3(0,1,0)),t.g.position.clone().add(new T.Vector3(0,1,0)),flash()?0xffb52c:0x8fa5c6);hit(t,n,true)}shake=Math.max(shake,.12)}
 function leap(){grounded=false;v.y=flash()?38:22;v.addScaledVector(_fw(),flash()?24:12);p.y+=.15}
 function cast(k){if(mode!=='play'||inRoom||!is())return;const costs=flash()?{F:17,R:25,G:20,C:20,V:35,B:25,X:30,H:4,U:14,N:8}:{F:8,C:3,V:18,B:20};if(costs[k]&&(energy<costs[k]||cd>0))return;
 if(flash()){switch(k){
 case 'Q':slow=!slow;freeze=false;break;case 'Y':freeze=!freeze;slow=false;break;
 case 'Z':over=!over;break;case 'T':fly=!fly;if(fly)leap();break;
 case 'F':if(charge(17)){dash=.45;v.addScaledVector(_fw(),100);fire(25,42,2);wave(p,9);burstT=.35}break;
 case 'R':if(charge(25))area(25,42,10);break;
 case 'G':if(charge(20)){if(grounded){area(14,55)}else{slam=true;v.y=-75}}break;
 case 'C':if(charge(20))fire(48,35,6,true);break;
 case 'V':if(charge(35)){storm=2.8;fieldClock=0;area(30,28)}break;
 case 'B':if(charge(25)){const a=p.clone(),f=_fw();p.addScaledVector(f,65);p.x=C(p.x,-35,N*64-24);p.z=C(p.z,-35,N*64-24);p.y=Math.max(p.y,gyAt(p.x,p.z,1000)+.18);v.set(0,0,0);bolt(a.clone().add(new T.Vector3(0,1,0)),p.clone().add(new T.Vector3(0,1,0)));wave(p,17);lastSafe.copy(p);ct.copy(p).add(new T.Vector3(0,1.5,0))}break;
 case 'X':if(charge(30)){field=5;fieldClock=0;area(12,25)}break;
 case 'H':if(charge(4)){hit(ray(6,true)[0],46,true);atk=.3}break;
 case 'U':if(charge(14))fire(65,60);break;
 case 'N':if(charge(8))leap();break;
 case 'J':if(carried){const q=carried;carried=null;q.st='walk';if(!damageCivilian(q,'p',40,true))fling(q,'p')}else{const t=ray(6,true).find(t=>t.k==='p');if(t){carried=t.q;carried.st='held';carried.flee=0}}break;
 }}else{switch(k){case 'E':if(cd<=0){cd=.25;grapple()}break;case 'Q':glide=!glide;break;case 'F':if(charge(8)){throwBat()}break;case 'C':if(charge(3)){combo=(combo+1)%3;const t=ray(6,true)[0];if(t){const f=t.g.position.clone().sub(p).setY(0);if(f.length()>2)v.addScaledVector(f.normalize(),7)}hit(t,combo===2?55:38,combo===2);atk=.54}break;case 'V':if(charge(18)){if(grounded)area(10,50);else{slam=true;v.y=-48}}break;case 'U':actSense();break;case 'B':if(charge(20)){smoke();wave(p,9,0x8590a0);for(const t of ray(12,true)){if(t.k==='p')t.q.flee=5;else if(t.k==='cop')t.q.atk=3}glide=true}break;case 'N':leap();break;case 'R':yaw=heading+Math.PI;pitch=.3;break}}
 if(flash()){action=k;actionLen=({H:.46,J:.75,U:.7,C:.65,F:.46,G:.7,V:1.1,X:.9,R:.9,N:.7,B:.55,Z:.65,T:.75,Q:.6,Y:.6})[k]||.5;actionT=actionLen;flashFX.cast(k,p);}if(!['Q','Y','Z','T','R'].includes(k)&&!mute)snd(flash()?1000:300,flash()?100:65,.18,'sawtooth',.13);
 window.__mp?.send({e:'secretFX',c:CHAR,k,x:p.x,y:p.y,z:p.z});
 }
 // Special heroes have their own movement solver. Existing Spider/Venom solver is untouched.
 function inside(x,y,z){return near1(x,z).find(b=>x>b.x0-.36&&x<b.x1+.36&&z>b.z0-.36&&z<b.z1+.36&&y<b.h-.05&&y+1.65>(b.y0||0)+.03)}
 function step(h){if(!is())return false;if(character!==CHAR)reset(CHAR);if(inRoom){inRoom=false;p.set(270,75,245);safe.copy(p);lastSafe.copy(p)}
 const [ix,iz]=axes(),fx=-Math.sin(yaw),fz=-Math.cos(yaw);dir.set(fx*iz+Math.cos(yaw)*ix,0,fz*iz-Math.sin(yaw)*ix);if(dir.lengthSq()>1)dir.normalize();
 const sprint=K.ShiftLeft||K.ShiftRight||holdSprint||(flash()&&K.KeyE&&isMob()),phase=flash()&&(K.KeyE&&!isMob()||K.KeyL||window.secretMobilePhase)&&energy>0,spd=flash()?(sprint&&energy>0?(over?sprintMax*1.32:sprintMax):19):(sprint?17:9);
 const oldY=p.y,was=grounded;onW=false;wallF=0;fr.web=0;cool=0;if(web)release(false);
 if(fr.jump>0){fr.jump=0;if(grounded||coy>0){v.y=flash()?17:12;grounded=false;coy=0}else if(!dj){v.y=flash()?24:14;dj=1}}
 if(grounded){dj=0;coy=.12}else coy=Math.max(0,coy-h);
 if(zip&&!flash()){zip.T+=h;const a=zip.t.clone().sub(p);if(a.length()<3||zip.T>4.5){zip=null;webL.visible=false;v.y=Math.max(v.y,8);glide=true}else{const dist=a.length(),target=a.normalize().multiplyScalar(Math.min(54,Math.max(21,dist*2)));target.y=Math.max(target.y,zip.t.y-p.y>3?17:target.y);v.lerp(target,1-Math.exp(-9*h))}}
 else{const acc=1-Math.exp(-(sprint&&flash()?4.5:9)*h);if(dash>0){dash-=h;v.addScaledVector(dir,60*h)}else{const gs=!flash()&&glide&&!grounded?Math.max(19,Math.min(30,spd+9)):spd;const gd=!flash()&&glide&&!grounded&&dir.lengthSq()<.1?dir.set(fx,0,fz):dir;const a=!flash()&&glide&&!grounded?1-Math.exp(-2.8*h):acc;v.x+=(gd.x*gs-v.x)*a;v.z+=(gd.z*gs-v.z)*a}
 if(fly&&flash()){v.y+=((iz>0?-Math.sin(pitch)*spd:0)-v.y)*Math.min(1,h*4);grounded=false}
 else if(!grounded)v.y-=h*((!flash()&&glide)?7:25);if(!flash()&&glide&&!grounded)v.y=Math.max(v.y,-7);}
 if(slam)v.y=Math.min(v.y,-45);
 let nx=C(p.x+v.x*h,-40,N*64-21),nz=C(p.z+v.z*h,-40,N*64-21),ny=p.y+v.y*h;
 if(phase){energy=Math.max(0,energy-h*9);if(!inside(p.x,p.y,p.z))lastSafe.copy(p)}
 if(!phase&&phaseWas&&inside(p.x,p.y,p.z)){p.copy(lastSafe);nx=p.x;nz=p.z;ny=p.y;v.set(0,0,0)}phaseWas=phase;
 grounded=false;
 if(!phase){const coll=inside(nx,Math.max(oldY,ny),nz);if(coll&&oldY<coll.h-.12){if(zip&&!flash()){nx=p.x;nz=p.z;ny=Math.max(ny,p.y+h*32);v.y=32}else if(flash()&&sprint&&energy>0&&dir.lengthSq()>.1){ny=Math.max(ny,oldY+h*Math.min(75,spd));v.y=35;onW=true;nx=p.x;nz=p.z}else{if(inside(nx,oldY,p.z)){nx=p.x;v.x=0}if(inside(p.x,oldY,nz)){nz=p.z;v.z=0}if(inside(nx,oldY,nz)){nx=p.x;nz=p.z;v.x=v.z=0}}}
 let ground=0;for(const b of near1(nx,nz))if(nx>b.x0&&nx<b.x1&&nz>b.z0&&nz<b.z1&&b.h<=oldY+.12&&b.h>ground)ground=b.h;
 if(ny<=ground&&v.y<=0){ny=ground;v.y=0;grounded=true}}
 if(ny<0){ny=0;v.y=0;grounded=true}p.set(nx,Math.min(ny,480),nz);
 if(!phase&&!inside(p.x,p.y,p.z))lastSafe.copy(p);if(grounded&&!phase){if(!was)land=.28;if(p.y>5)safe.copy(p);if(!was&&slam){slam=false;area(17,62)}}
 if(flash()&&(sprint||fly||over||slow||freeze))energy=Math.max(0,energy-h*(freeze?18:fly?9:over?7:slow?5:3));else energy=Math.min(100,energy+h*12);
 if(energy<=.01){fly=over=slow=freeze=false;holdSprint=false}
 return true}
 function tick(dt){flashFX.tick(dt,{active:flash()&&mode==='play',pos:p,vel:v,speed:Math.hypot(v.x,v.z),over,field,freeze,dash:dash>0,phase:phaseWas,grounded,root:secretRig?.root,heading});for(const q of projectiles){if(q.t>0){q.t-=dt;q.m.position.addScaledVector(q.vel,dt);q.m.rotation.z+=28*dt;if(q.t<=0){q.m.visible=false;if(q.target&&q.target.g.visible&&q.target.g.position.distanceTo(q.end)<4)hit(q.target,42)}}}for(const q of smokes){if(q.t>0){q.t-=dt;q.m.position.addScaledVector(q.v,dt);q.m.scale.setScalar(1.1+(4-q.t)*2);q.m.material.opacity=Math.min(.55,q.t*.23);q.m.visible=q.t>0}}for(const q of lines){if(q.t>0){q.t-=dt;q.m.material.opacity=C(q.t/q.ttl,0,1);q.m.visible=q.t>0&&mode==='play'}}for(const q of rings){if(q.t>0){q.t-=dt;q.m.visible=q.t>0&&mode==='play';q.m.material.opacity=C(q.t/q.ttl,0,1)*.8;q.m.scale.setScalar(Math.max(.1,(1-q.t/q.ttl)*q.r))}}dome.visible=false;if(dome.visible){dome.position.copy(p);dome.rotation.y+=dt*.45;dome.material.opacity=.12+Math.sin(performance.now()*.014)*.04}if(!is()||mode!=='play'){if(mode!=='play'){holdSprint=false;window.secretMobilePhase=false}bar.style.display=toggle.style.display='none';panel.hidden=true;return}
 if(character!==CHAR)reset(CHAR);actionT=Math.max(0,actionT-dt);cd=Math.max(0,cd-dt);atk=Math.max(0,atk-dt);batThrow=Math.max(0,batThrow-dt);land=Math.max(0,land-dt);smokeT=Math.max(0,smokeT-dt);burstT=Math.max(0,burstT-dt);
 const speed=Math.hypot(v.x,v.z);const turn=Math.atan2(Math.sin(heading-prevHeading),Math.cos(heading-prevHeading));prevHeading=heading;spin=flash()&&speed>32?spin*.98+Math.abs(turn):0;if(spin>5.8&&energy>18){spin=0;energy-=14;area(18,35);flashFX.cast('R',p)}trailT-=dt;if(flash()&&(speed>23||phaseWas||fly||over)&&trailT<=0){trailT=isMob()?.055:.034;const b=p.clone().add(new T.Vector3(0,1,0));const a=prev.clone().add(new T.Vector3(0,.7,0));bolt(a,b,over?0xff8426:0xffdd52,.35);if(speed>80)bolt(a.clone().add(new T.Vector3(.7,.3,0)),b,0xffffff,.23);if(speed>110&&burstT===0){wave(p,12);burstT=1.1;if(!mute)snd(75,25,.5,'sine',.3)}prev.copy(p)}else if(speed<15)prev.copy(p);
 if(field>0||storm>0){field-=dt;storm-=dt;fieldClock-=dt;if(fieldClock<=0){fieldClock=1.1;area(storm>0?25:12,storm>0?18:12,4)}}
 if(carried){if(carried.st==='dead'||!carried.g.visible)carried=null;else{carried.g.position.copy(p).add(new T.Vector3(Math.cos(heading)*.8,.7,-Math.sin(heading)*.8));carried.g.rotation.x=.45}}
 bar.style.display='flex';toggle.style.display='flex';bar.querySelector('strong').textContent=flash()?'SPEED FORCE':'GADGET CHARGE';bar.querySelector('i').style.width=energy+'%';bar.querySelector('b').textContent=Math.ceil(energy);
 }
 window.SecretGame={step,tick,cast,reset,check:is,attack:()=>atk>0?Math.min(.74,Math.max(.01,1-atk/.54)):0,energy:()=>energy,poseState:()=>({glide,combo,action,actionQ:actionT>0?1-actionT/actionLen:-1,fly,freeze,slow,dashing:dash>0,slam,carrying:!!carried,throwQ:batThrow>0?1-batThrow/.55:-1,land:land/.28,zipT:zip?.T||0,wall:onW,vy:v.y,phase:phaseWas,over}),smoke:()=>smokeT>0,timeScale:()=>flash()?(freeze?.025:slow?.22:1):1,sprint:on=>holdSprint=on,movePhase:on=>window.secretMobilePhase=on};
 // Capture abilities before normal web/trick controls. Movement keys, help and weather remain shared.
 addEventListener('keydown',e=>{if(!is()||mode!=='play'||e.repeat||e.target.closest?.('input,select,textarea'))return;if(e.code==='KeyE'&&flash()||e.code==='KeyL'&&flash())return;if(flash()&&(e.code==='BracketLeft'||e.code==='BracketRight')){sprintMax=C(sprintMax+(e.code==='BracketRight'?15:-15),70,215);toast('SPRINT LIMIT '+Math.round(sprintMax*3.6)+' KM/H');e.preventDefault();e.stopImmediatePropagation();return}const k=e.key.toUpperCase();if(Object.hasOwn(flash()?flashKeys:batKeys,k)){e.preventDefault();e.stopImmediatePropagation();cast(k)}},true);
 const old=window.__mpEv;window.__mpEv=function(m){if(m?.e==='secretFX'&&SecretRig.has(m.c)&&[m.x,m.y,m.z].every(Number.isFinite)){const loc=new T.Vector3(m.x,m.y,m.z);if(loc.distanceTo(p)<150){wave(loc,7,m.c==='flash'?0xffcf52:0x90a0b6);bolt(loc.clone().add(new T.Vector3(0,3,0)),loc,m.c==='flash'?0xffdd52:0x90a0b6,.28)}return}return old?.apply(this,arguments)};
 reset(CHAR);
})();
