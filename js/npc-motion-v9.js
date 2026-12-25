/* Short, deterministic reactions layered over crowd and police locomotion. */
window.NPCMotion=(()=>{
 const reacting=new Map(),falling=new Map(),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>x*x*(3-2*x);
 function hit(q,n){if(!q?.g||falling.has(q))return;reacting.set(q,{t:0,life:.48,amp:cl(n/30,.25,1),sign:Math.random()<.5?-1:1})}
 function fall(q){if(!q?.g)return;reacting.delete(q);const g=q.g,y=gyAt(g.position.x,g.position.z,g.position.y);falling.set(q,{t:0,y,startY:g.position.y,x:g.position.x,z:g.position.z,heading:g.rotation.y,sign:Math.random()<.5?-1:1});g.rotation.x=g.rotation.z=0}
 function tick(dt){if(!dt)return;
  for(const [q,a] of reacting){if(!q.g.visible||q.st==='dead'||q.st==='down'||q.st==='web'){reacting.delete(q);continue}a.t+=dt;const f=cl(a.t/a.life,0,1),w=Math.sin(Math.PI*f)*a.amp;q.g.rotation.x=-.12*w;q.g.rotation.z=a.sign*.13*w;q.arms.forEach((r,i)=>{r.rotation.x=-.65*w+(i===0?.2:-.2);r.rotation.z=(i?1:-1)*.22*w});if(q.head)q.head.rotation.x=.15*w;if(f===1){q.g.rotation.x=q.g.rotation.z=0;if(q.head)q.head.rotation.x=0;reacting.delete(q)}}
  for(const [q,a] of falling){const g=q.g;if(q.st!=='dead'&&q.st!=='down'&&!(q.hp===0)){falling.delete(q);continue}a.t+=dt;const f=cl(a.t/.92,0,1),kneel=smooth(cl(f/.38,0,1)),roll=smooth(cl((f-.28)/.65,0,1));g.rotation.order='YXZ';g.rotation.y=a.heading;g.rotation.x=-.30*kneel*(1-roll);g.rotation.z=a.sign*Math.PI*.50*roll;g.position.set(a.x+a.sign*.60*roll,a.y+.12+(a.startY-a.y)*Math.pow(1-f,2),a.z-.18*roll);for(let i=0;i<2;i++){q.legs[i].rotation.x=(-.35-.42*i)*kneel*(1-roll)+(.12+.14*i)*roll;q.arms[i].rotation.x=(-1.12+.35*i)*kneel*(1-roll)-.26*roll;q.arms[i].rotation.z=(i?1:-1)*(.17+.34*roll)}if(q.knees)for(const k of q.knees)k.rotation.x=.95*kneel*(1-roll)+.26*roll;if(q.elbows)for(const e of q.elbows)e.rotation.x=-.7*kneel*(1-roll)-.25*roll;if(f===1)falling.delete(q)}
 }
 return {hit,fall,tick};
})();
