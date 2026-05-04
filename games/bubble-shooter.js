let audioContext;
function playSound(type = "tap") {
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const sounds = {
      tap:[520,.055,"sine",.05], jump:[680,.08,"triangle",.06], score:[880,.12,"sine",.07],
      win:[980,.18,"triangle",.08], lose:[170,.22,"sawtooth",.05], move:[360,.035,"square",.025],
      shoot:[260,.08,"square",.04], hit:[720,.09,"triangle",.07], bounce:[430,.06,"sine",.04],
      save:[220,.11,"square",.05], pop:[780,.07,"triangle",.06]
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

const canvas=document.getElementById("game"),ctx=canvas.getContext("2d"),scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),restartBtn=document.getElementById("restartBtn");
const W=canvas.width,H=canvas.height,colors=["#7c5cff","#00c2a8","#ff965c","#ff5f6d","#ffc857"];let bubbles,shot,next,score,best,aim,animationId;
best=Number(localStorage.getItem("pixelplay-bubble-best")||0);bestEl.textContent=best;
function resetGame(){bubbles=[];for(let y=0;y<5;y++)for(let x=0;x<8;x++)bubbles.push({x:32+x*50+(y%2)*25,y:40+y*44,r:18,color:colors[Math.floor(Math.random()*colors.length)]});shot=null;next={x:W/2,y:H-45,r:18,color:colors[Math.floor(Math.random()*colors.length)]};score=0;aim={x:W/2,y:H-200};scoreEl.textContent=0;cancelAnimationFrame(animationId);loop()}
function shoot(){if(shot)return;const dx=aim.x-next.x,dy=aim.y-next.y,d=Math.hypot(dx,dy)||1;shot={...next,vx:dx/d*6,vy:dy/d*6};next={x:W/2,y:H-45,r:18,color:colors[Math.floor(Math.random()*colors.length)]};playSound("shoot")}
function update(){if(!shot)return;shot.x+=shot.vx;shot.y+=shot.vy;if(shot.x-shot.r<0||shot.x+shot.r>W)shot.vx*=-1;let hit=shot.y-shot.r<0?true:false;bubbles.forEach(b=>{if(Math.hypot(shot.x-b.x,shot.y-b.y)<shot.r+b.r-2)hit=true});if(hit){bubbles.push({x:shot.x,y:shot.y,r:18,color:shot.color});popMatches(shot.color,shot.x,shot.y);shot=null}}
function popMatches(color,x,y){const near=bubbles.filter(b=>b.color===color&&Math.hypot(b.x-x,b.y-y)<75);if(near.length>=3){bubbles=bubbles.filter(b=>!near.includes(b));score+=near.length*10;scoreEl.textContent=score;playSound("pop");if(score>best){best=score;localStorage.setItem("pixelplay-bubble-best",best);bestEl.textContent=best}}}
function drawBubble(b){ctx.fillStyle=b.color;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill();ctx.fillStyle="rgba(255,255,255,.35)";ctx.beginPath();ctx.arc(b.x-6,b.y-6,5,0,Math.PI*2);ctx.fill()}
function draw(){ctx.fillStyle="#eef7ff";ctx.fillRect(0,0,W,H);ctx.strokeStyle="#7c5cff";ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(next.x,next.y);ctx.lineTo(aim.x,aim.y);ctx.stroke();ctx.setLineDash([]);bubbles.forEach(drawBubble);if(shot)drawBubble(shot);drawBubble(next)}
function loop(){update();draw();animationId=requestAnimationFrame(loop)}
function setAim(e){const r=canvas.getBoundingClientRect(),p=e.touches?e.touches[0]:e;aim={x:(p.clientX-r.left)*(W/r.width),y:(p.clientY-r.top)*(H/r.height)}}
canvas.addEventListener("mousemove",setAim);canvas.addEventListener("pointerdown",e=>{setAim(e);shoot()});canvas.addEventListener("touchmove",setAim,{passive:true});restartBtn.addEventListener("click",resetGame);resetGame();
