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
const W=canvas.width,H=canvas.height;let racket,ball,score,best,gameOver,animationId,keys;
best=Number(localStorage.getItem("pixelplay-paddle-best")||0);bestEl.textContent=best;
function resetBall(){ball={x:Math.random()*(W-90)+45,y:36,r:13,vx:(Math.random()-.5)*2.1,vy:1.15}}
function resetGame(){racket={x:W/2-65,y:H-46,w:130,h:16,speed:6.4};score=0;keys={};gameOver=false;scoreEl.textContent="0";resetBall();cancelAnimationFrame(animationId);loop()}
function update(){
  if(keys.ArrowLeft||keys.KeyA)racket.x-=racket.speed;
  if(keys.ArrowRight||keys.KeyD)racket.x+=racket.speed;
  racket.x=Math.max(0,Math.min(W-racket.w,racket.x));
  ball.vy+=0.07+Math.min(score*.003,0.035);
  ball.x+=ball.vx;ball.y+=ball.vy;
  if(ball.x-ball.r<0){ball.x=ball.r;ball.vx=Math.abs(ball.vx)*.9;playSound("bounce")}
  if(ball.x+ball.r>W){ball.x=W-ball.r;ball.vx=-Math.abs(ball.vx)*.9;playSound("bounce")}
  const caught=ball.y+ball.r>racket.y&&ball.y-ball.r<racket.y+racket.h&&ball.x>racket.x&&ball.x<racket.x+racket.w&&ball.vy>0;
  if(caught){
    const hit=(ball.x-(racket.x+racket.w/2))/(racket.w/2);
    ball.y=racket.y-ball.r;
    ball.vx=hit*(4.2+Math.min(score*.08,2.2));
    ball.vy=-(4.35+Math.min(score*.12,2.4));
    score++;
    scoreEl.textContent=score;
    racket.w=Math.max(58,130-score*4);
    racket.x=Math.max(0,Math.min(W-racket.w,racket.x));
    playSound("hit");
    if(score>best){best=score;localStorage.setItem("pixelplay-paddle-best",best);bestEl.textContent=best}
  }
  if(ball.y-ball.r>H){gameOver=true;playSound("lose")}
}
function drawRacket(){
  ctx.fillStyle="#7c5cff";
  ctx.fillRect(racket.x,racket.y,racket.w,racket.h);
  ctx.fillStyle="#101522";
  ctx.fillRect(racket.x+racket.w/2-8,racket.y+14,16,38);
  ctx.fillStyle="rgba(255,255,255,.35)";
  ctx.fillRect(racket.x+8,racket.y+4,Math.max(0,racket.w-16),3);
}
function draw(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle="#eef7ff";ctx.fillRect(0,0,W,H);
  ctx.fillStyle="rgba(124,92,255,.08)";
  for(let i=0;i<10;i++){ctx.beginPath();ctx.arc((i*65)%W,42+i*38,4,0,Math.PI*2);ctx.fill()}
  drawRacket();
  ctx.fillStyle="#ff965c";ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="rgba(16,21,34,.35)";ctx.lineWidth=2;ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r-4,-.8,.8);ctx.stroke();
  if(gameOver){ctx.fillStyle="rgba(16,21,34,.75)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText("Game Over",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText("Press Restart",W/2,H/2+20)}
}
function loop(){if(!gameOver)update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)*(canvas.width/r.width);racket.x=Math.max(0,Math.min(W-racket.w,x-racket.w/2))});
window.addEventListener("keydown",e=>keys[e.code]=true);window.addEventListener("keyup",e=>keys[e.code]=false);restartBtn.addEventListener("click",resetGame);resetGame();
