/* Sound design from filtered noise, body impacts and subtle cable resonances.
   No music or external audio file required. */
window.createSwingAudio=function(ac){
 const master=ac.createGain();master.gain.value=.65;const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-10;limiter.ratio.value=6;master.connect(limiter);limiter.connect(ac.destination);
 let shotBuffer=null;fetch('audio/web-shot.wav').then(r=>{if(!r.ok)throw Error('web shot');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>shotBuffer=b).catch(()=>{});
 const sr=ac.sampleRate,noise=ac.createBuffer(1,sr*3,sr),data=noise.getChannelData(0);
 let brown=0;for(let i=0;i<data.length;i++){brown=(brown+Math.random()*.06-.03)*.985;data[i]=Math.max(-1,Math.min(1,brown*4+(Math.random()*2-1)*.55))}
 const loop=ac.createBufferSource();loop.buffer=noise;loop.loop=true;
 function layer(type,hz,q){const f=ac.createBiquadFilter(),g=ac.createGain();f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=0;loop.connect(f);f.connect(g);g.connect(master);return {f,g}}
 const wind=layer('bandpass',700,.42),rush=layer('highpass',1600,.6),cable=layer('bandpass',430,7),road=layer('lowpass',165,.6),rain=layer('highpass',4200,.6);loop.start();
 const set=(p,v,t=.08)=>p.setTargetAtTime(v,ac.currentTime,t);
 function burst(type,dur,vol,start,end,q=1){
  const t=ac.currentTime,src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();src.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(start,t);f.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0003,vol),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);src.connect(f);f.connect(g);g.connect(master);src.start(t,Math.random()*.7,dur+.01);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect()};
 }
 function tone(freq,end,dur,vol){const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);g.gain.setValueAtTime(Math.max(.0001,vol),t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(master);o.start(t);o.stop(t+dur);o.onended=()=>{o.disconnect();g.disconnect()}}
 return {
  update(speed,alt,attached,tension,weather,muted,playing){
   const active=playing&&!muted?1:0,s=Math.min(1,speed/90);
   set(master.gain,active*.7);set(wind.g.gain,s*s*.31);set(wind.f.frequency,280+1700*s);set(rush.g.gain,Math.max(0,s-.30)*.19);set(cable.g.gain,attached?Math.min(.08,tension*.0018):0);set(cable.f.frequency,200+Math.min(1100,tension*12));
   set(road.g.gain,.13*Math.exp(-Math.max(0,alt)/43));set(rain.g.gain,weather*.11);
  },
  shot(heavy=false){master.gain.cancelScheduledValues(ac.currentTime);master.gain.setValueAtTime(.85,ac.currentTime);
   if(shotBuffer){const a=ac.createBufferSource(),g=ac.createGain();a.buffer=shotBuffer;a.playbackRate.value=heavy?.7:.94+Math.random()*.12;g.gain.value=1.25;a.connect(g);g.connect(ac.destination);a.start();a.onended=()=>{a.disconnect();g.disconnect()}}
   else{burst('bandpass',.18,.95,heavy?2600:6100,heavy?350:1200,2.1);burst('highpass',.055,.45,2500,700,1);tone(heavy?125:760,heavy?48:120,.12,.23)}
  },
  snap(){burst('bandpass',.10,.19,3600,900,2.6);tone(330,105,.08,.04)},
  landing(strength){burst('lowpass',.19,.17+Math.min(.24,strength*.012),550,95,.85);tone(95,33,.18,.15)},
  step(run){burst('lowpass',.08,run?.12:.08,1400,300,1.2)},
  growl(){burst('bandpass',.54,.32,480,125,3);tone(94,37,.45,.1)}
 };
};
