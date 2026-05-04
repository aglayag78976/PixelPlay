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
const W=canvas.width,H=canvas.height;let plane,clouds,holding,score,best,gameOver,frame,animationId;
best=Number(localStorage.getItem("pixelplay-plane-best")||0);bestEl.textContent=best;
function resetGame(){plane={x:90,y:H/2,vy:0};clouds=[];holding=false;score=0;frame=0;gameOver=false;scoreEl.textContent=0;cancelAnimationFrame(animationId);loop()}
function spawn(){clouds.push({x:W+60,y:Math.random()*(H-90)+45,r:30+Math.random()*16,passed:false})}
function update(){frame++;if(frame%85===0)spawn();plane.vy+=holding?-.18:.16;plane.vy=Math.max(-3.5,Math.min(3.5,plane.vy));plane.y+=plane.vy;clouds.forEach(c=>{c.x-=2.4+score*.03;if(!c.passed&&c.x<plane.x){c.passed=true;score++;scoreEl.textContent=score;playSound("score");if(score>best){best=score;localStorage.setItem("pixelplay-plane-best",best);bestEl.textContent=best}}if(Math.hypot(plane.x-c.x,plane.y-c.y)<c.r+14)end()});clouds=clouds.filter(c=>c.x>-80);if(plane.y<0||plane.y>H)end()}
function end(){if(!gameOver){gameOver=true;playSound("lose")}}
function drawPlane(){ctx.save();ctx.translate(plane.x,plane.y);ctx.rotate(plane.vy*.08);ctx.fillStyle="#fff";ctx.beginPath();ctx.moveTo(26,0);ctx.lineTo(-24,-14);ctx.lineTo(-10,0);ctx.lineTo(-24,14);ctx.closePath();ctx.fill();ctx.strokeStyle="#7c5cff";ctx.stroke();ctx.restore()}
function draw(){ctx.fillStyle="#dff8ff";ctx.fillRect(0,0,W,H);clouds.forEach(c=>{ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(c.x,c.y,c.r,0,Math.PI*2);ctx.arc(c.x+25,c.y+5,c.r*.75,0,Math.PI*2);ctx.fill()});drawPlane();if(gameOver){ctx.fillStyle="rgba(16,21,34,.75)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText("Game Over",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText("Press Restart",W/2,H/2+20)}}
function loop(){if(!gameOver)update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("pointerdown",()=>holding=true);window.addEventListener("pointerup",()=>holding=false);window.addEventListener("keydown",e=>{if(e.code==="Space")holding=true});window.addEventListener("keyup",e=>{if(e.code==="Space")holding=false});restartBtn.addEventListener("click",resetGame);resetGame();
