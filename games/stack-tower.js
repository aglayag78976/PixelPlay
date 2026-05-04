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
      slice:[760,.08,"triangle",.06], stack:[620,.07,"sine",.05]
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
const W=canvas.width,H=canvas.height;
let blocks,current,score,best,gameOver,animationId,speed,direction,cameraY;
best=Number(localStorage.getItem("pixelplay-stack-best")||0);bestEl.textContent=best;
function resetGame(){blocks=[{x:80,y:H-50,w:260,h:28,color:"#101522"}];score=0;speed=2;direction=1;cameraY=0;gameOver=false;scoreEl.textContent="0";spawnBlock();cancelAnimationFrame(animationId);loop()}
function spawnBlock(){const last=blocks[blocks.length-1];current={x:0,y:last.y-32,w:last.w,h:28,color:score%2?"#00c2a8":"#7c5cff"};direction=1;speed=Math.min(5.4,2+score*.16)}
function drop(){
  if(gameOver){resetGame();return}
  const last=blocks[blocks.length-1];
  const overlap=Math.min(current.x+current.w,last.x+last.w)-Math.max(current.x,last.x);
  if(overlap<=0){gameOver=true;playSound("lose");return}
  current.w=overlap;
  current.x=Math.max(current.x,last.x);
  blocks.push({...current});
  score++;
  scoreEl.textContent=score;
  playSound("stack");
  if(score>best){best=score;localStorage.setItem("pixelplay-stack-best",best);bestEl.textContent=best}
  if(current.y-cameraY<160)cameraY-=32;
  spawnBlock();
}
function update(){if(gameOver)return;current.x+=speed*direction;if(current.x<0){current.x=0;direction=1}if(current.x+current.w>W){current.x=W-current.w;direction=-1}}
function drawBlock(b){ctx.fillStyle=b.color;ctx.fillRect(b.x,b.y-cameraY,b.w,b.h);ctx.fillStyle="rgba(255,255,255,.25)";ctx.fillRect(b.x+8,b.y-cameraY+5,Math.max(0,b.w-16),4)}
function draw(){
  ctx.clearRect(0,0,W,H);ctx.fillStyle="#eef7ff";ctx.fillRect(0,0,W,H);
  blocks.forEach(drawBlock);drawBlock(current);
  if(gameOver){ctx.fillStyle="rgba(16,21,34,.75)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText("Game Over",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText("Click, tap or Space to restart",W/2,H/2+20)}
}
function loop(){update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("pointerdown",drop);window.addEventListener("keydown",e=>{if(e.code==="Space")drop()});restartBtn.addEventListener("click",resetGame);resetGame();
