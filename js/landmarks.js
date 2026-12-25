/* Original architecture, designed for free-roam rather than copying a film/game tower. */
window.addAegisTower=function(T,S,B,roofs,x,z){
 const wall=new T.MeshLambertMaterial({color:0x263946}),trim=new T.MeshLambertMaterial({color:0xc0c9cd}),dark=new T.MeshLambertMaterial({color:0x172430}),glow=new T.MeshBasicMaterial({color:0x90dbff});
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=256;const g=canvas.getContext('2d');
 const gr=g.createLinearGradient(0,0,128,256);gr.addColorStop(0,'#647e93');gr.addColorStop(.44,'#324b64');gr.addColorStop(1,'#172d45');g.fillStyle=gr;g.fillRect(0,0,128,256);
 for(let j=0;j<9;j++)for(let i=0;i<4;i++){g.fillStyle=(i+j*5)%7===0?'#b2d1dd':'#3b556e';g.fillRect(i*32+2,j*28+3,28,25);g.fillStyle='#668499';g.fillRect(i*32+3,j*28+4,2,23);}
 const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;
 const glass=new T.MeshLambertMaterial({map:texture,color:0xc4d6e3});
 function box(w,h,d,y,mat,ox=0,oz=0,solid=false,base=0){
  const geo=new T.BoxGeometry(w,h,d);if(mat===glass){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2,uv.getY(i)*Math.max(1,h/28))}
  const m=new T.Mesh(geo,mat);m.position.set(x+ox,y,z+oz);m.castShadow=m.receiveShadow=true;S.add(m);
  if(solid)B.push({x0:x+ox-w/2,x1:x+ox+w/2,z0:z+oz-d/2,z1:z+oz+d/2,h:y+h/2,y0:base});
  return m;
 }
 box(38,12,36,6,wall,0,0,true);box(30,108,28,66,glass,0,0,true,12);box(22,38,21,139,glass,-2,0,true,120);box(18,9,18,162.5,dark,-2,0,true,158);
 for(const side of [-1,1]){
  box(1.5,108,1.5,66,trim,side*14.8,side*13.8);box(1.5,108,1.5,66,trim,side*14.8,-side*13.8);
  box(.28,100,.18,66,glow,side*13.6,14.1);
  box(25,.9,1.35,119.6,trim,0,side*14.2);
 }
 for(let y=24;y<120;y+=24){box(30.8,.42,28.8,y,trim)}
 box(21,1.4,20,168,dark,-2,0,true,167);
 box(1.3,18,1.3,177,trim,-2,0);box(1.5,.5,1.5,186,glow,-2,0);
 // Observation terrace/landing pad.
 const pad=new T.Mesh(new T.CircleGeometry(7.8,48),new T.MeshLambertMaterial({color:0x37434a}));pad.rotation.x=-Math.PI/2;pad.position.set(x-2,168.76,z);S.add(pad);
 const padMark=new T.Mesh(new T.RingGeometry(6.8,7,48),new T.MeshBasicMaterial({color:0xe1c466,side:T.DoubleSide}));padMark.rotation.x=-Math.PI/2;padMark.position.copy(pad.position);padMark.position.y+=.025;S.add(padMark);
 // Original mark, no existing franchise logo.
 const cv=document.createElement('canvas');cv.width=512;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#10212e';c.fillRect(0,0,512,128);c.fillStyle='#c5efff';c.font='700 66px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('AEGIS',256,53);c.font='600 20px Arial';c.fillText('T O W E R',256,100);
 const sign=new T.Mesh(new T.PlaneGeometry(16,4),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv)}));sign.position.set(x-2,153,z+10.6);S.add(sign);const sign2=sign.clone();sign2.rotation.y=Math.PI;sign2.position.z=z-10.6;S.add(sign2);
 roofs.push({x:x-2,z,h:168.7,w:21,d:20});return {x:x-2,z,y:169,name:'Aegis Tower'};
};
