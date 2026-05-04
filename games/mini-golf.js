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
const W=canvas.width,H=canvas.height;let ball,hole,walls,dragging,aim,shots,best,won,animationId;
best=Number(localStorage.getItem("pixelplay-golf-best")||0);bestEl.textContent=best||"—";
function resetGame(){ball={x:72,y:H-70,r:12,vx:0,vy:0,moving:false};hole={x:W-80,y:78,r:17};walls=[{x:160,y:105,w:18,h:210},{x:300,y:0,w:18,h:205},{x:405,y:190,w:18,h:210}];dragging=false;aim=null;shots=0;won=false;scoreEl.textContent="0";cancelAnimationFrame(animationId);loop()}
function update(){if(won)return;ball.x+=ball.vx;ball.y+=ball.vy;ball.vx*=.985;ball.vy*=.985;if(Math.hypot(ball.vx,ball.vy)<.05){ball.vx=ball.vy=0;ball.moving=false}
if(ball.x-ball.r<0||ball.x+ball.r>W){ball.vx*=-.75;ball.x=Math.max(ball.r,Math.min(W-ball.r,ball.x));playSound("bounce")}
if(ball.y-ball.r<0||ball.y+ball.r>H){ball.vy*=-.75;ball.y=Math.max(ball.r,Math.min(H-ball.r,ball.y));playSound("bounce")}
walls.forEach(w=>{if(ball.x+ball.r>w.x&&ball.x-ball.r<w.x+w.w&&ball.y+ball.r>w.y&&ball.y-ball.r<w.y+w.h){const left=Math.abs(ball.x-(w.x-ball.r)),right=Math.abs(ball.x-(w.x+w.w+ball.r)),top=Math.abs(ball.y-(w.y-ball.r)),bottom=Math.abs(ball.y-(w.y+w.h+ball.r));const m=Math.min(left,right,top,bottom);if(m===left){ball.x=w.x-ball.r;ball.vx*=-.8}else if(m===right){ball.x=w.x+w.w+ball.r;ball.vx*=-.8}else if(m===top){ball.y=w.y-ball.r;ball.vy*=-.8}else{ball.y=w.y+w.h+ball.r;ball.vy*=-.8}playSound("bounce")}})
if(Math.hypot(ball.x-hole.x,ball.y-hole.y)<hole.r&&Math.hypot(ball.vx,ball.vy)<3){won=true;playSound("win");if(!best||shots<best){best=shots;localStorage.setItem("pixelplay-golf-best",best);bestEl.textContent=best}}}
function p(e){const r=canvas.getBoundingClientRect(),q=e.touches?e.touches[0]:e;return{x:(q.clientX-r.left)*(W/r.width),y:(q.clientY-r.top)*(H/r.height)}}
function start(e){const q=p(e);if(!ball.moving&&!won&&Math.hypot(q.x-ball.x,q.y-ball.y)<28){dragging=true;aim=q}}
function move(e){if(dragging)aim=p(e)}
function release(){if(!dragging||!aim)return;ball.vx=(ball.x-aim.x)*.075;ball.vy=(ball.y-aim.y)*.075;ball.moving=true;dragging=false;shots++;scoreEl.textContent=shots;playSound("shoot")}
function draw(){ctx.fillStyle="#8bd450";ctx.fillRect(0,0,W,H);ctx.fillStyle="#101522";walls.forEach(w=>ctx.fillRect(w.x,w.y,w.w,w.h));ctx.fillStyle="#0b0f19";ctx.beginPath();ctx.arc(hole.x,hole.y,hole.r,0,Math.PI*2);ctx.fill();if(dragging&&aim){ctx.strokeStyle="#fff";ctx.setLineDash([8,8]);ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(ball.x,ball.y);ctx.lineTo(aim.x,aim.y);ctx.stroke();ctx.setLineDash([])}ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,Math.PI*2);ctx.fill();if(won){ctx.fillStyle="rgba(16,21,34,.72)";ctx.fillRect(0,0,W,H);ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="700 34px Arial";ctx.fillText("Hole in!",W/2,H/2-16);ctx.font="16px Arial";ctx.fillText(`Shots: ${shots}`,W/2,H/2+20)}}
function loop(){update();draw();animationId=requestAnimationFrame(loop)}
canvas.addEventListener("mousedown",start);canvas.addEventListener("mousemove",move);window.addEventListener("mouseup",release);canvas.addEventListener("touchstart",start,{passive:true});canvas.addEventListener("touchmove",move,{passive:true});window.addEventListener("touchend",release);restartBtn.addEventListener("click",resetGame);resetGame();
