/* Connect the supplied Venom rig and power kit to the original city game.
   All powers remain optional free-roam abilities. No demo UI or arena. */
(function(){
 let footT=0,V=null, powersPanel=null, buttons=[],tickT=0, lastHP=100, lastSwing=null, hitGate=new WeakMap();
 const keys=[['tendrils','Tendrils','H'],['tongue','Tongue lash','J'],['blast','Needle volley','F'],['slam','Symbiote slam','V'],['shield','Shield','N'],['rage','Rage mode','P'],['stealth','Camouflage','O'],['roar','Terror roar','I'],['leap','Predator leap','K'],['swing','Tendril swing','E']];
 const label={tendrils:'Tendrils',tongue:'Tongue lash',blast:'Needle volley',slam:'Symbiote slam',shield:'Shield',rage:'Rage mode',stealth:'Camouflage',roar:'Terror roar',leap:'Predator leap',swing:'Tendril swing'};
 function targets(){const a=[];for(const q of peds){if(q.g.visible&&q.st!=='web'&&q.st!=='dead'&&Math.abs(q.g.position.y-p.y)<4&&q.g.position.distanceTo(p)<26){q.g.userData.venomNPC=q;a.push(q.g)}}
  const B=window.__bat?.bat;if(B?.on&&B.g?.visible&&B.g.position.distanceTo(p)<26){B.g.userData.venomBatman=true;a.push(B.g)}
  for(const c of (window.__police?.cops||[])){const g=c.P.g;if(c.act&&!c.inCar&&g.visible&&c.sc.root.visible&&g.position.distanceTo(p)<26){g.userData.venomCop=c;a.push(g)}}return a;
 }
 window.attachVenom=function(gl){
  V=new VenomKit(gl,{scene:S,height:2.28,particleLimit:isMob()?48:100,castShadow:qi>=2});
  V.autoFace=false;V.root.position.copy(p);V.root.rotation.y=heading;V.yawTarget=heading;body.visible=false;
  rHand=V.bones[V.rig.index.handR]||null;
  V.on('hit',info=>{const o=info.target;if(!o)return;const q=o.userData.venomNPC;if(q&&q.st!=='web'&&q.st!=='dead'){
   const now=performance.now();if(now-(hitGate.get(q)||-9999)<250)return;hitGate.set(q,now);
   try{if(!window.damageCivilian?.(q,'p',Math.max(38,Math.min(100,info.damage||48)),true))fling(q,'p')}catch(e){} if(window.styleAdd)styleAdd(35,'SYMBIOTE HIT');
  }else if(o.userData.venomCop){window.__police?.damageCop(o.userData.venomCop,Math.min(90,Math.max(26,info.damage||35)))}else if(o.userData.venomBatman){try{window.__bat?.stun?.(info.damage)}catch(e){}}});
  V.on('leap',e=>{release();zip=null;grounded=false;v.set(e.velocity.x*1.65,Math.max(19,e.velocity.y*2.5),e.velocity.z*1.65);p.y+=.12});
  V.on('shake',e=>{shake=Math.max(shake,e.intensity||.15)});
  V.on('power',e=>{if(e.phase==='start'&&e.name!=='swing'){if(window.swingAudio&&!mute)window.swingAudio.growl();toast(label[e.name]||e.name)}});
  V.on('land',e=>{if(e.speed>12&&!mute)window.swingAudio?.landing(e.speed)});
  window.__venom=V;
  document.getElementById('mFire').innerHTML='NEEDLE<br>VOLLEY';document.getElementById('mSling').innerHTML='LEAP';document.getElementById('mSwing').innerHTML='TENDRIL<br>SWING';
  document.querySelector('.venomHelp')?.removeAttribute('hidden');

 };
 window.detachVenom=function(){if(V){const root=V.root;V.dispose();if(typeof disposeHeroModel==='function')disposeHeroModel(root);V=null;window.__venom=null;lastSwing=null;body.visible=true}
  if(powersPanel)powersPanel.hidden=true;const t=document.getElementById('venomToggle');if(t)t.style.display='none';
  document.querySelector('.venomHelp')?.setAttribute('hidden','');
  document.getElementById('mFire').innerHTML='WEB<br>FIRE';document.getElementById('mSling').innerHTML='SLING<br>SHOT';document.getElementById('mSwing').innerHTML='WEB<br>SWING';
 };
 function ensurePanel(){
  if(powersPanel)return;
  powersPanel=document.createElement('div');powersPanel.id='venomPowers';powersPanel.hidden=true;
  const hd=document.createElement('div');hd.className='vphead';hd.textContent='SYMBIOTE ABILITIES';const close=document.createElement('button');close.textContent='×';close.setAttribute('aria-label','Close abilities');close.onclick=()=>powersPanel.hidden=true;hd.appendChild(close);powersPanel.appendChild(hd);
  const grid=document.createElement('div');grid.className='vpgrid';
  for(const [name,title,key] of keys){const b=document.createElement('button');b.type='button';b.innerHTML='<b>'+title+'</b><small>'+key+'</small>';b.onclick=()=>{powersPanel.hidden=true;window.venomCast(name)};grid.appendChild(b);buttons.push({b,name,title,key})}
  powersPanel.appendChild(grid);document.body.appendChild(powersPanel);
  for(const e of ['pointerdown','pointerup','touchstart','touchend','click','mousedown'])powersPanel.addEventListener(e,ev=>ev.stopPropagation());
  const mb=document.createElement('button');mb.className='tb';mb.id='venomToggle';mb.textContent='ABILITIES';mb.title='Venom abilities (X)';mb.onclick=e=>{e.stopPropagation();if(mode==='play')powersPanel.hidden=!powersPanel.hidden};mb.addEventListener('pointerdown',e=>e.stopPropagation());document.body.appendChild(mb);
  document.getElementById('entryHelp').insertAdjacentHTML('beforeend','<div class="venomHelp"><b>Venom</b><br>H tendrils · J tongue lash · F needles · V slam<br>N shield · P rage · O camouflage · I roar<br>K leap · E tendril swing · C melee<br>X opens powers.</div>');
  document.getElementById('mFire').innerHTML='NEEDLE<br>VOLLEY';document.getElementById('mSling').innerHTML='LEAP';document.getElementById('mSwing').innerHTML='TENDRIL<br>SWING';
 }
 window.venomCast=function(name){
  if(!V||mode!=='play'||inRoom)return false;
  if(name==='swing'){if(web){K.KeyE=0;release();return true}const a=findAnchor();if(!a){toast('Look toward a nearby building');return false}if(grounded){v.y=9;grounded=false}att(a);K.KeyE=0;return true}
  if(web&&name!=='shield'&&name!=='stealth')release();
  V.targets=targets();V.yawTarget=heading;
  if(name==='melee'){const r=V.attack();if(r)window.__mp?.send({e:'venomPower',power:'melee'});return r}
  if(!V.ready(name)){toast('Ability cooling down');return false}
  const done=V.cast(name);if(done)window.__mp?.send({e:'venomPower',power:name});if(!done)toast('Finish current action first');return !!done;
 };
 window.venomTick=function(dt,gy){
  if(!V)return;
  ensurePanel();const playing=mode==='play';
  document.getElementById('venomToggle').style.display=playing?'flex':'none';if(!playing)powersPanel.hidden=true;
  V.root.position.copy(p);V.yawTarget=heading;V.groundY=gy;
  // The city physics owns position and momentum; the kit owns pose and effects.
  if(web&&web!==lastSwing){V.swing(web);lastSwing=web}
  else if(!web&&lastSwing){V.releaseSwing();lastSwing=null}
  if(web)webL.visible=false;
  if(!playing){if(mode==='title')V.poseOnly(dt,{speed:0,air:false});return}
  if((tickT-=dt)<0){tickT=.15;V.targets=targets();for(const {b,name,title,key} of buttons){b.disabled=!V.ready(name)&&name!=='swing';b.querySelector('small').textContent=b.disabled?Math.ceil(V.cooldowns[name])+'s':key}}
  if(window.__bat&&V.rageOn&&window.__bat.hp<100)window.__bat.hp=Math.min(100,window.__bat.hp+dt*4);
  V.update(dt);if(grounded&&Math.hypot(v.x,v.z)>3&&!mute){footT-=dt;if(footT<=0){footT=.33;window.swingAudio?.landing(8);}}
 };
 window.addEventListener('keydown',e=>{
  if(CHAR!=='venom'||mode!=='play'||e.repeat||e.target.closest?.('input,select,textarea,button'))return;
  const k=e.key.toUpperCase();if(k==='X'){if(powersPanel){powersPanel.hidden=!powersPanel.hidden;e.stopImmediatePropagation();e.preventDefault()}return}
  if(k==='C'){window.venomCast('melee');e.stopImmediatePropagation();e.preventDefault();return}
  const power=keys.find(x=>x[2]===k&&k!=='E');if(power){window.venomCast(power[0]);e.stopImmediatePropagation();e.preventDefault()}
 },true);
})();
