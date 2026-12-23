'use strict';
const canvas=document.querySelector('#board'),ctx=canvas.getContext('2d');
const gifts = [
 ['#ff8fab','Kosmos',8], ['#fffef1','Aster',12], ['#b799ef','Violet',5],
 ['#ffc343','Dahlia',14], ['#ff8062','Poppy',6], ['#86c8ed','Floks',5]
];
const collected = new Set();
let statusText = 'Siap bermain';
function flower([color,name,n]) {
 const petals = Array.from({length:n}, (_,i) =>
   `<ellipse cx="32" cy="18" rx="${Math.min(13,69/n)}" ry="15" transform="rotate(${360*i/n} 32 32)" fill="${color}" stroke="#82452b55"/>`).join('');
 return `<svg viewBox="0 0 64 64" aria-label="${name}">${petals}<circle cx="32" cy="32" r="10" fill="#f7b639" stroke="#b86a32"/><circle cx="29" cy="29" r="4" fill="#ffe290"/></svg>`;
}
gifts.forEach((gift,i)=>{
 document.querySelector('#slots').insertAdjacentHTML('beforeend',`<div class="slot" data-slot="${i}">${flower(gift)}${gift[1]}</div>`);
 document.querySelector('#prizes').insertAdjacentHTML('beforeend',`<div class="prize-card" id="flower-${i}">${flower(gift)}</div>`);
});
let charging=false,charge=0,chargeTime=0,launchPower=0.5,worldTime=0,master=null;
let pins=[],ball=null,playing=false,count=0,last=0,accumulator=0,particles=[],audio=null,music=false,musicTimer=null,noteIndex=0;
function randomize(){pins=[];for(let row=0;row<8;row++){let n=row%2?7:6;for(let col=0;col<n;col++)pins.push({x:65+col*76+(row%2?0:38)+(Math.random()-.5)*23,y:155+row*45+(Math.random()-.5)*12,glow:0});}}
function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}}
function bloom(x,y,r,color,angle){
 ctx.save();
 ctx.translate(x,y);
 ctx.rotate(angle);
 for(let i=0;i<8;i++){
   ctx.rotate(Math.PI/4);
   ctx.beginPath();
   ctx.ellipse(0,-r*.54,r*.25,r*.52,0,0,7);
   ctx.fillStyle=color;
   ctx.fill();
   ctx.strokeStyle='#78452142';
   ctx.lineWidth=1;
   ctx.stroke();
 }
 ctx.beginPath();
 ctx.arc(0,0,r*.39,0,7);
 ctx.fillStyle='#ec9d29';
 ctx.fill();
 ctx.restore();
}
function bumperPosition(i){return {x:130+i*180+Math.sin(worldTime*1.6+i*2)*45,y:487+Math.cos(worldTime*1.3+i)*9};}
function draw(){
 ctx.clearRect(0,0,620,640);
 if(night) drawFireflies();
 ctx.textAlign='center';
 ctx.fillStyle=night?'#fff0bf':'#285744';
 ctx.font='italic bold 42px Georgia';
 ctx.fillText(night?'Moon Garden':'Bloom Garden',310,59);
 ctx.font='bold 18px sans-serif';
 ctx.fillText(statusText,310,94);
 for(const side of [-1,1]){
   for(let i=0;i<5;i++){
     bloom(310+side*(170+i*27),52+i*i*5,23-i*2,gifts[[0,1,2,3,1][i]][0],i+.1*Math.sin(worldTime));
   }
   for(let j=0;j<8;j++){
     ctx.beginPath();
     ctx.ellipse(310+side*296,180+j*45,7,17,side*(j%2?-.5:.5),0,7);
     ctx.fillStyle=night?'#ad9ff299':'#65945e88';
     ctx.fill();
   }
 }
roundRect(559,245,31,282,15,'#0b2925','#b08c55');ctx.strokeStyle='#d7c2a1';ctx.lineWidth=2;ctx.beginPath();for(let j=0;j<14;j++){const y=520-j*(charging?3+charge*2:4);const x=574+(j%2?10:-10);if(j===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)}ctx.stroke();roundRect(560,519,29,9,4,'#dc6b51');
for(let i=0;i<3;i++){
 const b=bumperPosition(i);
 bloom(b.x,b.y,24,gifts[i][0],worldTime*.4);
}
for(const p of pins){if(p.glow>0)p.glow=Math.max(0,p.glow-.025);ctx.beginPath();ctx.arc(p.x+2,p.y+4,7,0,Math.PI*2);ctx.fillStyle='#35553336';ctx.fill();let g=ctx.createRadialGradient(p.x-2,p.y-2,1,p.x,p.y,7);g.addColorStop(0,p.glow?'#fff7cf':'#ffffef');g.addColorStop(.45,night?'#b0dfff':'#6ca688');g.addColorStop(1,night?'#968ad7':'#224e3e');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,6+p.glow*2,0,Math.PI*2);ctx.fill();}
ctx.strokeStyle='#a98d5d';ctx.lineWidth=3;for(let i=1;i<6;i++){ctx.beginPath();ctx.moveTo(i*620/6,533);ctx.lineTo(i*620/6,640);ctx.stroke();ctx.beginPath();ctx.arc(i*620/6,533,4,0,Math.PI*2);ctx.fillStyle='#eab351';ctx.fill();}
if(playing && ball){ctx.beginPath();ctx.ellipse(ball.x+7,ball.y+13,13,6,0,0,7);ctx.fillStyle='#001a20aa';ctx.fill();for(let i=0;i<ball.trail.length;i++){const t=ball.trail[i];ctx.globalAlpha=i/ball.trail.length*.25;ctx.beginPath();ctx.arc(t.x,t.y,9*i/ball.trail.length,0,Math.PI*2);ctx.fillStyle='#ffe5a4';ctx.fill();}ctx.globalAlpha=1;let g=ctx.createRadialGradient(ball.x-3,ball.y-4,1,ball.x,ball.y,11);g.addColorStop(0,'#fffef4');g.addColorStop(.3,'#fce2a0');g.addColorStop(.7,'#c69449');g.addColorStop(1,'#80602f');ctx.shadowColor='#ffda7b';ctx.shadowBlur=14;ctx.beginPath();ctx.arc(ball.x,ball.y,10,0,Math.PI*2);ctx.fillStyle=g;ctx.fill();ctx.shadowBlur=0;}
else{
 ctx.beginPath();ctx.arc(574,448,12,0,7);ctx.fillStyle='#ffc646';ctx.fill();
}
for(const p of particles){ctx.globalAlpha=p.life;ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,4,6)}ctx.globalAlpha=1;}
function tone(freq,duration=.08,volume=.04,type='sine'){if(!audio||!music)return;const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(volume,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(master||audio.destination);o.start();o.stop(audio.currentTime+duration);}
const melody=[523,659,784,0,880,784,659,587,523,0,392,494,587,659,0,392];
function initAudio(){if(!audio){audio=new(window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=Number(document.querySelector('#volume').value)/100;const compressor=audio.createDynamicsCompressor();compressor.threshold.value=-16;compressor.ratio.value=5;master.connect(compressor);compressor.connect(audio.destination);}if(audio.resume)audio.resume().catch(()=>{});}
function toggleMusic(){try{initAudio();}catch(e){statusText='Audio tidak tersedia di browser ini';return;}music=!music;document.querySelector('#sound').setAttribute('aria-pressed',String(music));document.querySelector('#sound').setAttribute('aria-label',music?'Matikan musik':'Aktifkan musik');document.querySelector('#sound span').textContent=music?'Musik aktif':'Musik mati';clearInterval(musicTimer);if(music){const beat=()=>{const f=melody[noteIndex++%melody.length];if(f){tone(f,.5,.20,'triangle');tone(f*2,.3,.05);}if(noteIndex%4===0){tone(130.81,.8,.15,'triangle');tone(261.63,.65,.07);}};beat();musicTimer=setInterval(beat,270);}}
function beginCharge(){if(playing||charging)return;try{if(!audio)toggleMusic();else initAudio();}catch(e){}charging=true;chargeTime=0;charge=.12;document.querySelector('#shoot').classList.add('charging');statusText='Lepaskan untuk melontar';}
function releaseCharge(){if(!charging)return;charging=false;launchPower=Math.max(.12,charge);document.querySelector('#shoot').classList.remove('charging');shoot();}
function cancelCharge(){charging=false;charge=0;document.querySelector('#shoot').classList.remove('charging');statusText='Siap bermain';}
function shoot(){if(playing)return;try{if(!audio)toggleMusic();}catch(e){}randomize();playing=true;ball={x:574,y:500,vx:0,vy:0,phase:'launch',age:0,power:launchPower,trail:[]};tone(180+launchPower*400,.4,.18,'triangle');document.querySelectorAll('.slot').forEach(s=>s.classList.remove('active'));document.querySelector('#shoot').disabled=true;document.querySelector('#shuffle').disabled=true;statusText='Bola sedang meluncur';document.querySelector('#result-title').textContent='Menanti mekar…';document.querySelector('#result-text').textContent='Bola sedang memilih bunga.';accumulator=0;}
function finish(){const index=Math.min(5,Math.max(0,Math.floor(ball.x/(620/6))));playing=false;count++;document.querySelector('#count').textContent=String(count).padStart(2,'0');document.querySelector('#result-title').textContent=gifts[index][1]+'!';document.querySelector('#latest').innerHTML=flower(gifts[index]);
collected.add(index);
document.querySelector('#flower-'+index).classList.add('found');
document.querySelector('#total').textContent=collected.size+' / 6';
document.querySelector('#result-text').textContent=`${collected.size===6?"Semua bunga sudah terkumpul!":"Bunga masuk keranjang. Main lagi, yuk!"}`;document.querySelector(`[data-slot="${index}"]`).classList.add('active');document.querySelector('#shoot').disabled=false;document.querySelector('#shuffle').disabled=false;statusText=gifts[index][1]+' mekar!  ·  '+collected.size+' / 6';[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.4,.06),i*110));for(let i=0;i<55;i++)particles.push({x:ball.x,y:550,vx:(Math.random()-.5)*230,vy:-Math.random()*260,life:1,color:['#eed3a0','#c85d46','#8daf81'][i%3]});}
function update(dt){worldTime+=dt;if(charging){chargeTime+=dt;charge=.12+.88*(.5-.5*Math.cos(chargeTime*3));document.querySelector('#power-fill').style.width=(charge*100)+'%';document.querySelector('#power-value').textContent=Math.round(charge*100)+'%';}
if(playing&&ball.phase==='launch'){ball.age+=dt;const t=Math.min(1,ball.age/(1.1-ball.power*.35));ball.x=574-(130+ball.power*300)*Math.pow(t,3);ball.y=500-390*Math.sin(t*Math.PI/2);if(t===1){ball.phase='drop';ball.vx=-70-ball.power*150;ball.vy=-45;ball.age=0;}return;}
if(playing){ball.age+=dt;const suspense=ball.y>425&&ball.y<530?.62:1;dt*=suspense;ball.vy+=370*dt;ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;if(ball.y<85){ball.y=85;ball.vy=Math.abs(ball.vy)*.7;}if(ball.x<35){ball.x=35;ball.vx=Math.abs(ball.vx)*.8}if(ball.x>585){ball.x=585;ball.vx=-Math.abs(ball.vx)*.8}for(const p of pins){let dx=ball.x-p.x,dy=ball.y-p.y,d=Math.hypot(dx,dy);if(d<16&&d>0){let nx=dx/d,ny=dy/d,v=ball.vx*nx+ball.vy*ny;ball.x=p.x+nx*16.2;ball.y=p.y+ny*16.2;if(v<0){ball.vx-=1.72*v*nx;ball.vy-=1.72*v*ny;ball.vx+=(Math.random()-.5)*12;p.glow=1;tone(650+p.x,.05,.018);}}}for(let i=0;i<3;i++){const b=bumperPosition(i),dx=ball.x-b.x,dy=ball.y-b.y,d=Math.hypot(dx,dy);if(d<30&&d>0){const nx=dx/d,ny=dy/d,v=ball.vx*nx+ball.vy*ny;ball.x=b.x+nx*30.5;ball.y=b.y+ny*30.5;if(v<0){ball.vx-=1.9*v*nx;ball.vy-=1.9*v*ny;ball.vx+=Math.cos(worldTime*1.6+i*2)*65;tone(220+i*110,.15,.12,'triangle');}}}
if(ball.age>30){ball.vy=Math.max(ball.vy,180);}
if(ball.y>523){for(let i=1;i<6;i++){let x=i*620/6,dx=ball.x-x;if(Math.abs(dx)<12){ball.x=x+(dx>=0?12:-12);ball.vx=(dx>=0?1:-1)*Math.abs(ball.vx)*.6;}}}ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>12)ball.trail.shift();if(ball.y>580)finish();}for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=200*dt;p.life-=dt*.7}particles=particles.filter(p=>p.life>0);}
function frame(t){accumulator+=Math.min((t-last)/1000,.04);last=t;while(accumulator>=1/120){update(1/120);accumulator-=1/120}draw();requestAnimationFrame(frame)}
const shootButton=document.querySelector('#shoot');
shootButton.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();shootButton.setPointerCapture(e.pointerId);beginCharge();});
shootButton.addEventListener('pointerup',releaseCharge);shootButton.addEventListener('pointercancel',cancelCharge);
shootButton.addEventListener('click',e=>{if(e.detail===0&&!charging&&!playing){launchPower=.55;shoot();}});
document.querySelector('#shuffle').addEventListener('click',()=>{if(!playing&&!charging){randomize();ball=null;statusText='Pin sudah diacak'}});
document.querySelector('#sound').addEventListener('click',toggleMusic);
document.querySelector('#volume').addEventListener('input',e=>{if(master)master.gain.value=Number(e.target.value)/100;document.querySelector('#volume-value').textContent=e.target.value+'%';});
document.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','TEXTAREA'].includes(document.activeElement.tagName)){e.preventDefault();if(!e.repeat)beginCharge();}});
document.addEventListener('keyup',e=>{if(e.code==='Space'&&charging){e.preventDefault();releaseCharge();}});
window.addEventListener('blur',()=>{if(charging)cancelCharge();});randomize();requestAnimationFrame(frame);

let night = true;
const themeButton = document.querySelector('#theme');
themeButton.addEventListener('click', () => {
  night = !night;
  document.body.classList.toggle('night', night);
  themeButton.setAttribute('aria-pressed', String(night));
  themeButton.textContent = night ? '☀　Tema siang' : '☾　Tema malam';
  document.querySelector('#edition').textContent = night ? 'MOONLIT GARDEN' : 'GARDEN PINBALL';
});

function drawFireflies() {
  ctx.save();
  ctx.fillStyle = '#ffedaa';
  ctx.shadowColor = '#ffca58';
  ctx.shadowBlur = 8;
  for (let i = 0; i < 48; i++) {
    const phase = worldTime * .7 + i * 2.4;
    ctx.globalAlpha = .45 + Math.sin(phase) * .35;
    ctx.beginPath();
    ctx.arc(40 + (i * 137) % 500 + Math.cos(phase) * 7,
      120 + (i * 71) % 400 + Math.sin(phase) * 12, i % 3 ? 1 : 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
