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

const canvas=document.getElementById("game"),ctx=canvas.getContext("2d"),scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),restartBtn=document.getElementById("restartBtn");
const W=canvas.width,H=canvas.height;let wave,obstacles,score,best,gameOver,started,holding,frame,animationId,trail,speed,nextObstacle;
best=Number(localStorage.getItem("pixelplay-wave-best")||0);bestEl.textContent=best;
function resetGame(){wave={x:90,y:H/2,size:15,vy:0};obstacles=[];trail=[];score=0;frame=0;speed=1.65;nextObstacle=110;holding=false;started=false;gameOver=false;scoreEl.textContent="0";cancelAnimationFrame(animationId);loop()}
function startHold(){holding=true;if(gameOver){resetGame();return}if(!started){started=true;playSound("jump")}}
function stopHold(){holding=false}
function addObstacle(){const gap=Math.max(116,150-score*1.5),top=Math.random()*(H-gap-80)+40;obstacles.push({x:W+20,w:42,top,bottom:top+gap,passed:false})}
function update(){frame++;if(!started){wave.y=H/2+Math.sin(frame*.04)*8;return}
speed=Math.min(4.15,1.65+score*.13+frame*.0008);
wave.vy=holding?-2.55:2.55;wave.y+=wave.vy;
trail.unshift({x:wave.x,y:wave.y,life:1});trail=trail.map(t=>({...t,life:t.life-.06})).filter(t=>t.life>0).slice(0,14);
nextObstacle--;if(nextObstacle<=0){addObstacle();nextObstacle=Math.max(78,130-score*2)}
obstacles.forEach(o=>{o.x-=speed;if(!o.passed&&o.x+o.w<wave.x){o.passed=true;score++;scoreEl.textContent=score;playSound("score");if(score>best){best=score;localStorage.setItem("pixelplay-wave-best",best);bestEl.textContent=best}}const inX=wave.x+wave.size>o.x&&wave.x-wave.size<o.x+o.w,hit=wave.y-wave.size<o.top||wave.y+wave.size>o.bottom;if(inX&&hit)endGame()});
obstacles=obstacles.filter(o=>o.x+o.w>-30);if(wave.y<0||wave.y>H)endGame()}
function endGame(){if(!gameOver){gameOver=true;playSound("lose")}}
function diamond(x,y,s,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+s,y);ctx.lineTo(x,y+s);ctx.lineTo(x-s,y);ctx.closePath();ctx.fill()}
function drawSpikes(o){ctx.fillStyle="#ff5f6d";for(let y=0;y<o.top;y+=28){ctx.beginPath();ctx.moveTo(o.x,y);ctx.lineTo(o.x+o.w,y+14);ctx.lineTo(o.x,y+28);ctx.closePath();ctx.fill()}for(let y=o.bottom;y<H;y+=28){ctx.beginPath();ctx.moveTo(o.x+o.w,y);ctx.lineTo(o.x,y+14);ctx.lineTo(o.x+o.w,y+28);ctx.closePath();ctx.fill()}}
function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle="#101522";ctx.fillRect(0,0,W,H);ctx.strokeStyle="rgba(255,255,255,.06)";for(let x=0;x<W;x+=34){ctx.beginPath();ctx.moveTo((x-frame*speed*.5)%W,0);ctx.lineTo((x-frame*speed*.5)%W,H);ctx.stroke()}obstacles.forEach(drawSpikes);trail.forEach((t,i)=>{ctx.globalAlpha=t.life*.32;diamond(t.x-i*2,t.y,wave.size*(.9+i*.02),"#00c2a8")});ctx.globalAlpha=1;diamond(wave.x,wave.y,wave.size,"#7c5cff");diamond(wave.x+2,wave.y-2,wave.size*.42,"#fff");if(!started&&!gameOver){ctx.fillStyle="rgba(16,21,34,.72)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 32px Arial";ctx.fillText("Wave Dash",W/2,H/2-22);ctx.font="16px Arial";ctx.fillText("Slow start. Hold to fly up.",W/2,H/2+16)}if(gameOver){ctx.fillStyle="rgba(16,21,34,.75)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText("Game Over",W/2,H/2-18);ctx.font="16px Arial";ctx.fillText("Click Restart or hold again",W/2,H/2+20)}}
function loop(){if(!gameOver)update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("pointerdown",startHold);window.addEventListener("pointerup",stopHold);window.addEventListener("keydown",e=>{if(e.code==="Space")startHold()});window.addEventListener("keyup",e=>{if(e.code==="Space")stopHold()});restartBtn.addEventListener("click",resetGame);resetGame();
