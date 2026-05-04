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
const W=canvas.width,H=canvas.height;
let ball,keeper,dragging,aim,score,best,gameOver,animationId,goalFlash,difficulty,shotActive;
best=Number(localStorage.getItem("pixelplay-goal-best")||0);bestEl.textContent=best;
function resetBall(){ball={x:W/2,y:H-58,r:15,vx:0,vy:0,moving:false};dragging=false;aim=null;goalFlash=0;shotActive=false}
function resetGame(){score=0;difficulty=0;gameOver=false;keeper={x:W/2-34,y:93,w:68,h:18,vx:1.7,targetX:W/2-34,reaction:0};scoreEl.textContent="0";resetBall();cancelAnimationFrame(animationId);loop()}
function predictBallAtKeeper(){
  if(!ball.moving||ball.vy>=0) return W/2;
  const frames=(keeper.y+keeper.h-ball.y)/ball.vy;
  return ball.x+ball.vx*frames;
}
function updateKeeper(){
  difficulty=Math.min(1,score/8);
  const baseSpeed=1.55+difficulty*3.2;
  if(ball.moving&&ball.vy<0&&ball.y<H-95){
    keeper.reaction++;
    const delay=Math.max(3,22-score*1.7);
    if(keeper.reaction>delay){
      const predicted=predictBallAtKeeper();
      keeper.targetX=predicted-keeper.w/2;
    }
  }else{
    keeper.reaction=0;
    keeper.targetX+=keeper.vx;
    if(keeper.targetX<145||keeper.targetX+keeper.w>W-145)keeper.vx*=-1;
  }
  keeper.targetX=Math.max(135,Math.min(W-135-keeper.w,keeper.targetX));
  const dx=keeper.targetX-keeper.x;
  keeper.x+=Math.max(-baseSpeed,Math.min(baseSpeed,dx));
}
function update(){
  updateKeeper();
  if(goalFlash>0)goalFlash--;
  if(ball.moving){
    ball.x+=ball.vx;ball.y+=ball.vy;ball.vx*=.988;ball.vy*=.988;
    const hitKeeper=ball.x+ball.r>keeper.x&&ball.x-ball.r<keeper.x+keeper.w&&ball.y-ball.r<keeper.y+keeper.h&&ball.y+ball.r>keeper.y;
    if(hitKeeper){playSound("save");ball.vy=Math.abs(ball.vy)*.65;ball.vx+=(ball.x<keeper.x+keeper.w/2?-2:2);setTimeout(resetBall,520)}
    const inGoal=ball.y-ball.r<72&&ball.x>135&&ball.x<W-135;
    if(inGoal){score++;scoreEl.textContent=score;goalFlash=24;playSound("win");if(score>best){best=score;localStorage.setItem("pixelplay-goal-best",best);bestEl.textContent=best}setTimeout(resetBall,520)}
    if(ball.y<0||ball.x<-45||ball.x>W+45||ball.y>H+45)setTimeout(resetBall,450)
  }
}
function getPointer(e){const r=canvas.getBoundingClientRect(),p=e.touches?e.touches[0]:e;return{x:(p.clientX-r.left)*(canvas.width/r.width),y:(p.clientY-r.top)*(canvas.height/r.height)}}
function startDrag(e){const p=getPointer(e);if(!ball.moving&&Math.hypot(p.x-ball.x,p.y-ball.y)<ball.r+26){dragging=true;aim=p}}
function moveDrag(e){if(dragging)aim=getPointer(e)}
function releaseDrag(){
  if(!dragging||!aim)return;
  const dx=aim.x-ball.x,dy=aim.y-ball.y,dist=Math.hypot(dx,dy)||1,max=165,scale=Math.min(max,dist)/dist;
  ball.vx=dx*scale*.075;ball.vy=dy*scale*.075;ball.moving=true;dragging=false;shotActive=true;playSound("shoot")
}
function drawGoal(){
  ctx.strokeStyle="#fff";ctx.lineWidth=7;ctx.strokeRect(130,42,W-260,78);
  ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1;
  for(let x=140;x<W-130;x+=18){ctx.beginPath();ctx.moveTo(x,42);ctx.lineTo(x,120);ctx.stroke()}
  for(let y=58;y<120;y+=16){ctx.beginPath();ctx.moveTo(130,y);ctx.lineTo(W-130,y);ctx.stroke()}
  if(goalFlash>0){ctx.fillStyle="rgba(0,194,168,.25)";ctx.fillRect(130,42,W-260,78)}
}
function drawBall(){ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle="#101522";ctx.lineWidth=2;ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r-5,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(ball.x-ball.r,ball.y);ctx.lineTo(ball.x+ball.r,ball.y);ctx.stroke()}
function draw(){
  ctx.clearRect(0,0,W,H);ctx.fillStyle="#2f9d59";ctx.fillRect(0,0,W,H);
  ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2,0);ctx.lineTo(W/2,H);ctx.stroke();ctx.beginPath();ctx.arc(W/2,H/2,70,0,Math.PI*2);ctx.stroke();
  drawGoal();
  ctx.fillStyle="#7c5cff";ctx.fillRect(keeper.x,keeper.y,keeper.w,keeper.h);
  ctx.fillStyle="#101522";ctx.fillRect(keeper.x+keeper.w/2-8,keeper.y-24,16,24);
  ctx.fillStyle="rgba(255,255,255,.35)";ctx.fillRect(keeper.x+8,keeper.y+4,keeper.w-16,3);
  if(dragging&&aim){ctx.strokeStyle="#ffc857";ctx.lineWidth=4;ctx.setLineDash([8,8]);ctx.beginPath();ctx.moveTo(ball.x,ball.y);ctx.lineTo(aim.x,aim.y);ctx.stroke();ctx.setLineDash([])}
  drawBall();
}
function loop(){if(!gameOver)update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("mousedown",startDrag);canvas.addEventListener("mousemove",moveDrag);window.addEventListener("mouseup",releaseDrag);
canvas.addEventListener("touchstart",startDrag,{passive:true});canvas.addEventListener("touchmove",moveDrag,{passive:true});window.addEventListener("touchend",releaseDrag);
restartBtn.addEventListener("click",resetGame);resetGame();
