/* Gameplay HUD is rendered from actual player health and hero charge, independently of legacy overlays. */
(()=>{
 const hud=document.createElement('aside');hud.id='gameStatusV9';hud.innerHTML='<div class="hudHero"><i></i><span id="hudCallsign"></span><b id="hudVelocity">0 <small>KM/H</small></b></div><div class="hudStat"><div><span>VITALITY</span><b id="hudHealthN">100</b></div><div class="hudTrack"><i id="hudHealthF"></i></div></div><div class="hudStat charge" id="hudCharge"><div><span id="hudChargeLabel">SPEED FORCE</span><b id="hudChargeN">100</b></div><div class="hudTrack"><i id="hudChargeF"></i></div></div>';
 document.body.appendChild(hud);
 const names={spiderman:'SPIDER-MAN',india:'SPIDER-MAN INDIA',miles:'MILES MORALES',gwen:'SPIDER-GWEN',venom:'VENOM',flash:'THE FLASH',batman:'BATMAN'},colors={spiderman:'#df3046',india:'#ef9539',miles:'#e12645',gwen:'#c5b4e9',venom:'#b8cfda',flash:'#ffc13c',batman:'#9dabc1'};
 const $=id=>document.getElementById(id),cl=x=>Math.max(0,Math.min(100,Number(x)||0));
 let last='',lastUpdate=0;
 const ov=$('ov'),header=ov.querySelector('.entryhead'),logo=$('entryTitle');header.querySelector('.eyebrow').textContent='SPIDER FINAL';
 const entry=ov.querySelector('.entry');const line=document.createElement('div');line.id='v9MenuLine';line.innerHTML='<span>FREE ROAM</span><span>V9</span>';entry.prepend(line);
 function draw(t){requestAnimationFrame(draw);if(t-lastUpdate<75)return;lastUpdate=t;const playing=mode==='play'||mode==='dead';hud.style.display=playing&&!window.gamePrefs?.photo?'block':'none';if(playing){let h=cl(window.__bat?.hp??100),e=cl(window.SecretGame?.energy?.()??100);$('hudHealthF').style.width=h+'%';$('hudHealthN').textContent=Math.ceil(h)+'/100';$('hudHealthF').style.background=h>35?'#e7ece9':'#f44a4f';$('hudVelocity').innerHTML=Math.round(v.length()*3.6)+' <small>KM/H</small>';$('hudCharge').style.display=SecretRig.has(CHAR)?'block':'none';$('hudChargeLabel').textContent=CHAR==='flash'?'SPEED FORCE':'GADGET CHARGE';$('hudChargeN').textContent=Math.ceil(e)+'%';$('hudChargeF').style.width=e+'%'}
 const key=mode+':'+CHAR;if(key!==last){last=key;hud.style.setProperty('--hero-accent',colors[CHAR]||'#d83c4d');$('hudCallsign').textContent=names[CHAR]||CHAR;ov.style.setProperty('--menu-accent',colors[CHAR]||'#df3046');if(mode==='title'){logo.innerHTML='SPIDER<span>FINAL</span>';header.querySelector('.eyebrow').textContent='OPEN WORLD';}else if(mode==='pause'){logo.innerHTML='PAUSED';header.querySelector('.eyebrow').textContent='SPIDER FINAL';}}
 }
 requestAnimationFrame(draw);
})();
