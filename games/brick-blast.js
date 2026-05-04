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
const W=canvas.width,H=canvas.height;let paddle,ball,bricks,score,best,gameOver,won,started,animationId,keys;
best=Number(localStorage.getItem("pixelplay-brick-best")||0);bestEl.textContent=best;
function resetGame(){
  paddle={x:W/2-65,y:H-42,w:130,h:15,speed:6};
  ball={x:W/2,y:H-70,r:9,vx:1.9,vy:-2.9};
  keys={};bricks=[];score=0;gameOver=false;won=false;started=false;scoreEl.textContent="0";
  const rows=5,cols=8,gap=8,bw=(W-70-gap*(cols-1))/cols,bh=22;
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)bricks.push({x:35+c*(bw+gap),y:42+r*(bh+gap),w:bw,h:bh,life:r<2?2:1});
  cancelAnimationFrame(animationId);loop()
}
function update(){
  if(keys.ArrowLeft||keys.KeyA)paddle.x-=paddle.speed;
  if(keys.ArrowRight||keys.KeyD)paddle.x+=paddle.speed;
  paddle.x=Math.max(0,Math.min(W-paddle.w,paddle.x));
  if(!started){ball.x=paddle.x+paddle.w/2;ball.y=paddle.y-16;return}
  ball.x+=ball.vx;ball.y+=ball.vy;
  if(ball.x-ball.r<0){ball.x=ball.r;ball.vx*=-1;playSound("bounce")}
  if(ball.x+ball.r>W){ball.x=W-ball.r;ball.vx*=-1;playSound("bounce")}
  if(ball.y-ball.r<0){ball.y=ball.r;ball.vy*=-1;playSound("bounce")}
  const hitPad=ball.y+ball.r>paddle.y&&ball.y-ball.r<paddle.y+paddle.h&&ball.x>paddle.x&&ball.x<paddle.x+paddle.w&&ball.vy>0;
  if(hitPad){
    const hit=(ball.x-(paddle.x+paddle.w/2))/(paddle.w/2);
    ball.y=paddle.y-ball.r;
    ball.vx=hit*3.5;
    ball.vy=-Math.max(2.9,Math.abs(ball.vy));
    playSound("bounce")
  }
  bricks.forEach(b=>{
    if(b.life<=0)return;
    const hit=ball.x+ball.r>b.x&&ball.x-ball.r<b.x+b.w&&ball.y+ball.r>b.y&&ball.y-ball.r<b.y+b.h;
    if(hit){
      b.life--;ball.vy*=-1;score+=10;scoreEl.textContent=score;playSound("hit");
      if(score>best){best=score;localStorage.setItem("pixelplay-brick-best",best);bestEl.textContent=best}
    }
  });
  if(bricks.every(b=>b.life<=0)){won=true;gameOver=true;playSound("win")}
  if(ball.y-ball.r>H){gameOver=true;playSound("lose")}
}
function drawPaddle(){
  ctx.fillStyle="#00c2a8";ctx.fillRect(paddle.x,paddle.y,paddle.w,paddle.h);
  ctx.fillStyle="rgba(255,255,255,.35)";ctx.fillRect(paddle.x+9,paddle.y+4,paddle.w-18,3);
}
function draw(){
  ctx.clearRect(0,0,W,H);ctx.fillStyle="#101522";ctx.fillRect(0,0,W,H);
  bricks.forEach(b=>{
    if(b.life<=0)return;
    ctx.fillStyle=b.life===2?"#ff965c":"#7c5cff";
    ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.fillStyle="rgba(255,255,255,.2)";
    ctx.fillRect(b.x+5,b.y+4,b.w-10,4);
  });
  drawPaddle();
  ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill();
  if(!started&&!gameOver){ctx.fillStyle="rgba(16,21,34,.72)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 30px Arial";ctx.fillText("Brick Blast",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText("Click or press Space to launch",W/2,H/2+20)}
  if(gameOver){ctx.fillStyle="rgba(16,21,34,.75)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText(won?"You Win!":"Game Over",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText("Press Restart",W/2,H/2+20)}
}
function launch(){if(!gameOver&&!started){started=true;playSound("shoot")}}
function loop(){if(!gameOver)update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();const x=(e.clientX-r.left)*(canvas.width/r.width);paddle.x=Math.max(0,Math.min(W-paddle.w,x-paddle.w/2))});
canvas.addEventListener("pointerdown",launch);window.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space")launch()});window.addEventListener("keyup",e=>keys[e.code]=false);restartBtn.addEventListener("click",resetGame);resetGame();
