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
      match:[760,.11,"triangle",.07], flip:[480,.05,"sine",.045]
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
const W=canvas.width,H=canvas.height;let ship,bullets,rocks,stars,keys,score,best,gameOver,frame,animationId;
best=Number(localStorage.getItem("pixelplay-space-best")||0);bestEl.textContent=best;
function resetGame(){ship={x:W/2,y:H-58,w:34,h:38,cool:0};bullets=[];rocks=[];stars=Array.from({length:55},()=>({x:Math.random()*W,y:Math.random()*H,s:Math.random()*2+1}));keys={};score=0;frame=0;gameOver=false;scoreEl.textContent="0";cancelAnimationFrame(animationId);loop()}
function shoot(){if(ship.cool<=0&&!gameOver){bullets.push({x:ship.x,y:ship.y-24,r:4,vy:-7});ship.cool=14;playSound("shoot")}}
function spawnRock(){const r=Math.random()*16+16;rocks.push({x:Math.random()*(W-2*r)+r,y:-r,r,vy:Math.random()*1.2+1.2,vx:(Math.random()-.5)*1.2})}
function update(){frame++;if(frame%42===0)spawnRock();stars.forEach(s=>{s.y+=1.2;if(s.y>H){s.y=0;s.x=Math.random()*W}});if(keys.ArrowLeft||keys.KeyA)ship.x-=4.2;if(keys.ArrowRight||keys.KeyD)ship.x+=4.2;if(keys.ArrowUp||keys.KeyW)ship.y-=3.6;if(keys.ArrowDown||keys.KeyS)ship.y+=3.6;ship.x=Math.max(20,Math.min(W-20,ship.x));ship.y=Math.max(30,Math.min(H-25,ship.y));ship.cool--;bullets.forEach(b=>b.y+=b.vy);bullets=bullets.filter(b=>b.y>-20);rocks.forEach(r=>{r.x+=r.vx;r.y+=r.vy});bullets.forEach(b=>rocks.forEach(r=>{if(Math.hypot(b.x-r.x,b.y-r.y)<b.r+r.r){b.dead=true;r.dead=true;score+=10;scoreEl.textContent=score;playSound("hit");if(score>best){best=score;localStorage.setItem("pixelplay-space-best",best);bestEl.textContent=best}}}));bullets=bullets.filter(b=>!b.dead);rocks=rocks.filter(r=>!r.dead&&r.y-r.r<H+20);rocks.forEach(r=>{if(Math.hypot(ship.x-r.x,ship.y-r.y)<r.r+18)endGame()})}
function endGame(){if(!gameOver){gameOver=true;playSound("lose")}}
function drawShip(){ctx.fillStyle="#7c5cff";ctx.beginPath();ctx.moveTo(ship.x,ship.y-24);ctx.lineTo(ship.x+19,ship.y+18);ctx.lineTo(ship.x,ship.y+9);ctx.lineTo(ship.x-19,ship.y+18);ctx.closePath();ctx.fill();ctx.fillStyle="#00c2a8";ctx.fillRect(ship.x-5,ship.y+6,10,18)}
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle="#101522";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";stars.forEach(s=>{ctx.globalAlpha=.35;ctx.fillRect(s.x,s.y,s.s,s.s)});ctx.globalAlpha=1;drawShip();ctx.fillStyle="#ffc857";bullets.forEach(b=>{ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fill()});rocks.forEach(r=>{ctx.fillStyle="#6a7488";ctx.beginPath();ctx.arc(r.x,r.y,r.r,0,Math.PI*2);ctx.fill();ctx.fillStyle="rgba(255,255,255,.22)";ctx.beginPath();ctx.arc(r.x-r.r*.25,r.y-r.r*.25,r.r*.25,0,Math.PI*2);ctx.fill()});if(gameOver){ctx.fillStyle="rgba(16,21,34,.75)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText("Game Over",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText("Press Restart",W/2,H/2+20)}}
function loop(){if(!gameOver)update();draw();animationId=requestAnimationFrame(loop)}
window.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space")shoot()});window.addEventListener("keyup",e=>keys[e.code]=false);canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();ship.x=(e.clientX-r.left)*(canvas.width/r.width);ship.y=(e.clientY-r.top)*(canvas.height/r.height)});canvas.addEventListener("pointerdown",shoot);restartBtn.addEventListener("click",resetGame);resetGame();
