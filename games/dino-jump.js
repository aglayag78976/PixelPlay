let audioContext;
function playSound(type = "tap") {
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const sounds = {
      tap:[520,.055,"sine",.05], jump:[680,.08,"triangle",.06], score:[880,.12,"sine",.07],
      win:[980,.18,"triangle",.08], lose:[170,.22,"sawtooth",.05], move:[360,.035,"square",.025],
      shoot:[260,.08,"square",.04], hit:[720,.09,"triangle",.07], bounce:[430,.06,"sine",.04]
    };
    const [frequency, duration, wave, volume] = sounds[type] || sounds.tap;
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {}
}

const canvas=document.getElementById("game"),ctx=canvas.getContext("2d"),scoreElement=document.getElementById("score"),bestElement=document.getElementById("best"),restartBtn=document.getElementById("restartBtn");
const W=canvas.width,H=canvas.height;let keys={},platforms=[],particles=[],spikes=[],score=0,bestScore=Number(localStorage.getItem("pixelplay-dino-best")||0),gameOver=false,loseSoundPlayed=false,animationId;
bestElement.textContent=bestScore;
const gravity=.34,jumpPower=-11.4;
const dino={x:W/2-22,y:H-120,w:44,h:48,vx:0,vy:jumpPower,speed:.48,maxSpeed:4.6,facing:1};
function random(min,max){return Math.random()*(max-min)+min}
function resetGame(){platforms=[];particles=[];spikes=[];score=0;gameOver=false;loseSoundPlayed=false;dino.x=W/2-22;dino.y=H-120;dino.vx=0;dino.vy=jumpPower;dino.facing=1;createPlatforms();scoreElement.textContent="0";cancelAnimationFrame(animationId);gameLoop()}
function createPlatforms(){platforms.push({x:W/2-55,y:H-55,w:110,h:16,type:"safe"});let y=H-130;for(let i=0;i<12;i++){addPlatform(y);y-=random(55,78)}}
function addPlatform(y){const p={x:random(20,W-110),y,w:random(82,112),h:16,type:Math.random()<.16?"moving":"safe",vx:Math.random()<.5?-0.75:0.75};platforms.push(p);if(score>220&&Math.random()<.23){spikes.push({x:p.x+p.w/2-13,y:p.y-18,w:26,h:18,platform:p})}}
function addPlatformAtTop(){const highestY=Math.min(...platforms.map(p=>p.y));addPlatform(highestY-random(58,82))}
function drawBackground(){ctx.clearRect(0,0,W,H);ctx.fillStyle="rgba(255,255,255,.42)";for(let i=0;i<8;i++){const x=(i*75+score*.18)%(W+90)-80,y=55+i*72;drawCloud(x,y,.75)}ctx.fillStyle="rgba(30,124,74,.08)";for(let i=0;i<18;i++){ctx.beginPath();ctx.arc((i*47+score*.1)%W,30+i*38,2,0,Math.PI*2);ctx.fill()}}
function drawCloud(x,y,s){ctx.beginPath();ctx.arc(x,y,18*s,0,Math.PI*2);ctx.arc(x+18*s,y-8*s,22*s,0,Math.PI*2);ctx.arc(x+42*s,y,19*s,0,Math.PI*2);ctx.fill()}
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}
function drawPlatform(p){ctx.save();ctx.fillStyle=p.type==="moving"?"#67b7ff":"#60c878";ctx.strokeStyle="rgba(22,48,31,.18)";ctx.lineWidth=2;roundRect(p.x,p.y,p.w,p.h,9);ctx.fill();ctx.stroke();ctx.fillStyle="rgba(255,255,255,.35)";roundRect(p.x+8,p.y+3,p.w-16,4,4);ctx.fill();ctx.restore()}
function drawSpike(s){ctx.fillStyle="#ff5f6d";ctx.beginPath();ctx.moveTo(s.x,s.y+s.h);ctx.lineTo(s.x+s.w/2,s.y);ctx.lineTo(s.x+s.w,s.y+s.h);ctx.closePath();ctx.fill();ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(s.x+8,s.y+s.h-2);ctx.lineTo(s.x+s.w/2,s.y+6);ctx.lineTo(s.x+s.w-8,s.y+s.h-2);ctx.closePath();ctx.fill()}
function drawDino(){ctx.save();ctx.translate(dino.x+dino.w/2,dino.y+dino.h/2);ctx.scale(dino.facing,1);ctx.fillStyle="#43b86b";ctx.beginPath();ctx.moveTo(-18,10);ctx.lineTo(-38,3);ctx.lineTo(-18,-3);ctx.closePath();ctx.fill();ctx.fillStyle="#52c978";roundRect(-18,-12,34,34,12);ctx.fill();ctx.fillStyle="#5bd481";roundRect(4,-30,30,24,9);ctx.fill();ctx.fillStyle="#fff";roundRect(20,-17,13,8,3);ctx.fill();ctx.fillStyle="#16301f";ctx.beginPath();ctx.arc(24,-23,3,0,Math.PI*2);ctx.fill();ctx.fillStyle="#2f9d59";for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(-12+i*10,-12);ctx.lineTo(-7+i*10,-23);ctx.lineTo(-2+i*10,-12);ctx.closePath();ctx.fill()}ctx.fillStyle="#2f9d59";roundRect(-12,16,8,16,4);ctx.fill();roundRect(4,16,8,16,4);ctx.fill();ctx.restore()}
function createParticles(x,y){for(let i=0;i<8;i++)particles.push({x,y,vx:random(-1.6,1.6),vy:random(-2.4,-.5),life:22,size:random(2,4)})}
function updateParticles(){particles.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.1;p.life--});particles=particles.filter(p=>p.life>0)}
function drawParticles(){particles.forEach(p=>{ctx.globalAlpha=p.life/22;ctx.fillStyle="#ffb84d";ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1})}
function updateDino(){dino.speed=Math.min(.72,.48+score/9000);dino.maxSpeed=Math.min(5.7,4.6+score/2500);if(keys.ArrowLeft||keys.KeyA){dino.vx-=dino.speed;dino.facing=-1}if(keys.ArrowRight||keys.KeyD){dino.vx+=dino.speed;dino.facing=1}dino.vx*=.91;dino.vx=Math.max(-dino.maxSpeed,Math.min(dino.maxSpeed,dino.vx));dino.x+=dino.vx;dino.y+=dino.vy;dino.vy+=gravity;if(dino.x>W)dino.x=-dino.w;if(dino.x+dino.w<0)dino.x=W;
if(dino.vy>0){platforms.forEach(p=>{const bottom=dino.y+dino.h,wasAbove=bottom-dino.vy<=p.y,isInsideX=dino.x+dino.w>p.x&&dino.x<p.x+p.w,touchesY=bottom>=p.y&&bottom<=p.y+p.h+8;if(wasAbove&&isInsideX&&touchesY){dino.vy=jumpPower;playSound("jump");createParticles(dino.x+dino.w/2,dino.y+dino.h)}})}
spikes.forEach(s=>{
  const currentBottom=dino.y+dino.h;
  const previousBottom=currentBottom-dino.vy;
  const overlapX=dino.x+dino.w-10>s.x&&dino.x+10<s.x+s.w;
  const landedFromAbove=dino.vy>0&&previousBottom<=s.y+3&&currentBottom>=s.y&&currentBottom<=s.y+s.h+8;
  if(overlapX&&landedFromAbove)endGame();
});
if(dino.y<H*.42){const diff=H*.42-dino.y;dino.y=H*.42;platforms.forEach(p=>p.y+=diff);spikes.forEach(s=>s.y+=diff);particles.forEach(p=>p.y+=diff);score+=Math.floor(diff);scoreElement.textContent=score;if(score>bestScore){bestScore=score;localStorage.setItem("pixelplay-dino-best",bestScore);bestElement.textContent=bestScore}}if(dino.y>H+70)endGame()}
function endGame(){gameOver=true;if(!loseSoundPlayed){playSound("lose");loseSoundPlayed=true}}
function updatePlatforms(){platforms.forEach(p=>{if(p.type==="moving"){p.x+=p.vx;const s=spikes.find(sp=>sp.platform===p);if(s)s.x+=p.vx;if(p.x<=8||p.x+p.w>=W-8)p.vx*=-1}});platforms=platforms.filter(p=>p.y<H+40);spikes=spikes.filter(s=>s.y<H+40);while(platforms.length<13)addPlatformAtTop()}
function drawGameOver(){ctx.save();ctx.fillStyle="rgba(22,48,31,.72)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 42px Arial";ctx.fillText("Game Over",W/2,H/2-46);ctx.font="20px Arial";ctx.fillText(`Your score: ${score}`,W/2,H/2-8);ctx.font="15px Arial";ctx.fillText("Press Restart or Space",W/2,H/2+28);ctx.restore()}
function gameLoop(){drawBackground();if(!gameOver){updateDino();updatePlatforms();updateParticles()}platforms.forEach(drawPlatform);spikes.forEach(drawSpike);drawParticles();drawDino();if(gameOver)drawGameOver();animationId=requestAnimationFrame(gameLoop)}
window.addEventListener("keydown",e=>{keys[e.code]=true;if(gameOver&&e.code==="Space")resetGame()});window.addEventListener("keyup",e=>keys[e.code]=false);restartBtn.addEventListener("click",resetGame);
canvas.addEventListener("pointermove",e=>{const rect=canvas.getBoundingClientRect(),scaleX=W/rect.width,pointerX=(e.clientX-rect.left)*scaleX;dino.x+=(pointerX-(dino.x+dino.w/2))*.13;dino.facing=pointerX>dino.x+dino.w/2?1:-1});canvas.addEventListener("pointerdown",e=>canvas.setPointerCapture(e.pointerId));resetGame();
