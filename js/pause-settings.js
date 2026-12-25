(function(){
 const el=id=>document.getElementById(id);
 let prefs={fps:60,look:1,photo:false};
 try{Object.assign(prefs,JSON.parse(localStorage.getItem('spiderV2Prefs')||'{}'));mute=localStorage.getItem('spiderSoundOff')==='1'?1:0}catch(e){}
 window.gamePrefs=prefs;
 const save=()=>{try{localStorage.setItem('spiderV2Prefs',JSON.stringify(prefs));localStorage.setItem('spiderSoundOff',String(mute))}catch(e){}};
 const details=el('menuDetails'),help=el('entryHelp'),fields=el('entryFields'),resume=el('resumeControls');
 const title=document.createElement('h2');title.className='detailTitle';details.append(title);
 const heroBox=document.createElement('div'), settings=document.createElement('div');settings.id='pauseSettings';
 details.append(heroBox,help,settings);help.open=true;
 const mk=(id,label,cb)=>{const b=document.createElement('button');b.id=id;b.type='button';b.textContent=label;b.onclick=cb;return b};
 let selected='',busy=false;
 function show(which){selected=which;details.hidden=which==='room'||!which;fields.classList.toggle('show-room',which==='room');heroBox.hidden=which!=='hero';help.hidden=which!=='controls';settings.hidden=which!=='settings';settings.style.setProperty('display',which==='settings'?'flex':'none','important');title.textContent={hero:'SELECT CHARACTER',controls:'CONTROLS',settings:'SETTINGS'}[which]||'';for(const k of ['hero','controls','settings','room'])el('nav-'+k)?.classList.toggle('selected',which===k);if(which==='hero')paintHeroes();paint()}
 const nav=[['hero','CHANGE CHARACTER'],['controls','CONTROLS'],['settings','SETTINGS'],['room','MULTIPLAYER']];
 const cp=el('checkpointBtn'),menu=el('menuBack');cp.remove();menu.remove();for(const [k,lab] of nav)resume.append(mk('nav-'+k,lab,()=>show(selected===k?'':k)));resume.append(cp,menu);
 const names={spiderman:'Spider-Man',india:'Spider-Man India',miles:'Miles Morales',gwen:'Spider-Gwen',venom:'Venom'}, colors={spiderman:'#e52839',india:'#e69c34',miles:'#c8223a',gwen:'#ddd9ed',venom:'#a5a7b6'};
 const status=document.createElement('div');status.id='heroStatus';const heroes=[];
 for(const id of CHARS){const b=mk('hero-'+id,names[id],async()=>{if(busy||CHAR===id)return;busy=true;status.textContent='LOADING '+names[id].toUpperCase()+'…';paintHeroes();const ok=await window.switchHero(id);busy=false;status.textContent=ok?'CHARACTER EQUIPPED':'MODEL COULD NOT LOAD';paintHeroes()});b.className='hero-choice';b.style.setProperty('--suit',colors[id]);heroBox.append(b);heroes.push([id,b])}heroBox.append(status);
 function paintHeroes(){for(const [id,b] of heroes){b.disabled=busy;b.classList.toggle('current-hero',id===CHAR)}}
 settings.append(mk('pauseGfx','GRAPHICS',()=>{qi=(qi+1)%3;setQ();paint()}),mk('pauseSound','SOUND',()=>{mute^=1;save();audio();paint()}),mk('pauseFPS','FRAME TARGET',()=>{prefs.fps=prefs.fps===30?60:30;save();paint()}),mk('pausePhoto','CINEMATIC HUD',()=>{prefs.photo=!prefs.photo;save();document.body.classList.toggle('photo-mode',prefs.photo);paint()}),mk('pauseTower','TOWER OBSERVATION DECK',()=>{if(!window.aegisTower)return;release(false);zip=null;inRoom=false;p.set(aegisTower.x,aegisTower.y+.15,aegisTower.z);safe.copy(p);v.set(0,0,0);vsm.set(0,0,0);ct.set(p.x,p.y+1.5,p.z);grounded=false;pauseT()}));
 const lab=document.createElement('label');lab.innerHTML='Camera sensitivity<input type="range" min=".5" max="1.8" step=".1" id="lookSensitivity">';settings.append(lab);el('lookSensitivity').oninput=e=>{prefs.look=Number(e.target.value);save()};
 function paint(){el('pauseGfx').textContent='Graphics  /  '+['Low','Medium','High'][qi];el('pauseSound').textContent='Sound  /  '+(mute?'Off':'On');el('pauseFPS').textContent='Frame target  /  '+(prefs.fps===30?'30 FPS':'Display');el('pausePhoto').textContent='Cinematic HUD  /  '+(prefs.photo?'Hidden':'Visible');el('lookSensitivity').value=prefs.look;el('entryGfx').textContent='Graphics  /  '+['Low','Medium','High'][qi]}
 const oldPause=window.pauseT;window.pauseT=function(){oldPause.apply(this,arguments);if(mode==='pause'){show('');el('resumeBtn').focus({preventScroll:true})}else if(document.activeElement?.closest('#ov'))document.activeElement.blur();paint()};
 el('playBtn').addEventListener('click',()=>el('playBtn').blur());el('resumeBtn').addEventListener('click',()=>el('resumeBtn').blur());
 addEventListener('keydown',e=>{if(e.code==='Escape'&&mode==='pause'&&document.activeElement?.closest('#ov')){e.preventDefault();e.stopImmediatePropagation();pauseT()}},true);
 addEventListener('keydown',e=>{if(e.code==='KeyG'&&mode==='play'&&!grounded&&CHAR!=='venom'&&!e.repeat&&!e.target.closest?.('input,select,textarea'))startTrick();if(e.code==='F2'){e.preventDefault();prefs.photo=!prefs.photo;document.body.classList.toggle('photo-mode',prefs.photo);save();paint()}});
 document.body.classList.toggle('photo-mode',!!prefs.photo);show('');paint();
})();
