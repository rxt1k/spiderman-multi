/* Original, data-driven motion signatures. No new external character assets.
 * Same poses apply to local and networked heroes; web physics is untouched. */
window.HeroMotion=(()=>{
 const profiles={
 spiderman:{stride:1.0,lean:.12,bob:.032,bank:.13,breath:.025,arm:1.0,style:0},
 india:{stride:1.13,lean:.08,bob:.055,bank:.21,breath:.038,arm:1.18,style:1},
 miles:{stride:1.08,lean:.20,bob:.042,bank:.25,breath:.032,arm:1.26,style:2},
 gwen:{stride:.94,lean:.03,bob:.022,bank:.20,breath:.022,arm:.83,style:3}};
 const get=c=>profiles[c]||profiles.spiderman;
 function swing(c,time,vy,speed){const n=get(c).style,up=Math.max(0,Math.min(1,vy/25)),down=Math.max(0,Math.min(1,-vy/30)),pulse=Math.sin(time*4)*.08;
  if(n===1)return {la:[.82,.18,.30],lf:[.3,.8,.5],lu:[.34,-.55+up*.22,.47],ll:[.12,-.46,-.86],ru:[-.38,-.84,.13],rl:[-.18,-.86,-.43]};
  if(n===2)return {la:[.86,-.05,.52],lf:[.36,-.28,.86],lu:[.42,-.52+up*.34,-.36+pulse],ll:[.22,-.45,-.84],ru:[-.12,-.63,.55],rl:[-.06,-.38,-.88]};
  if(n===3)return {la:[.73,-.34,-.60],lf:[.73,-.25,-.49],lu:[.03,-.94+up*.24,-.21],ll:[.02,-.72,-.64],ru:[-.08,-.77,.44],rl:[-.08,-.87,-.30]};
  return {la:[.7,-.5,.25],lf:[.2,-.3,.9],lu:[.14,-.92+up*.38,-.25+up*.58],ll:[.04,-.55+up*.3,-.75],ru:[-.14,-.85+up*.25,.13+down*.28],rl:[0,-.90+up*.24,-.35]};
 }
 function fall(c,vy,time){const n=get(c).style,pulse=Math.sin(time*3)*.035;
  // V4's stable spread-eagle dive; variations retain the same believable head-first silhouette.
  const p={ra:[-1,.15,.25],rf:[-1,.1,.2],la:[1,.15,.25],lf:[1,.1,.2],lu:[.4,.1,-.9],ll:[.35,.05,-.9],ru:[-.4,.1,-.9],rl:[-.35,.05,-.9]};
  if(n===1){p.la=[.95,.24,.18];p.lf=[.8,.16,.4];p.ru=[-.22,.12,-.95];p.rl=[-.12,.35,-.73]}
  else if(n===2){p.ra=[-.8,.22,.45];p.rf=[-.75,.12,.43];p.lu=[.28,.3,-.83];p.ll=[.15,.45,-.67]}
  else if(n===3){p.ra=[-.83,.13,-.14];p.la=[.83,.13,-.14];p.rf=[-.9,.06,-.18];p.lf=[.9,.06,-.18];p.lu=[.18,.08,-1];p.ru=[-.18,.08,-1];p.ll=[.15,.04,-1];p.rl=[-.15,.04,-1]}
  p.la[1]+=pulse;p.ra[1]-=pulse;return p;
 }
 function locomote(c,o,speed,clock){const q=get(c),r=Math.min(1,speed/9),t=clock*(q.style===1?11:q.style===2?10:8);const sway=Math.sin(t);
  o.rotation.x+=q.lean*r;o.rotation.z+=sway*q.bank*r*.38;o.position.y+=Math.abs(Math.sin(t))*q.bob*r+Math.sin(clock*2)*q.breath*(1-r);
 }
 function apply(b,pose,fn){for(const key of Object.keys(pose))if(b[key])fn(b[key],...pose[key])}
 return {get,swing,fall,locomote,apply};
})();
