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
      slice:[760,.08,"triangle",.06], stack:[620,.07,"sine",.05], save:[220,.11,"square",.05]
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

const boardEl=document.getElementById("moleBoard"),statusEl=document.getElementById("status"),scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),restartBtn=document.getElementById("restartBtn");
let holes=[],active=-1,bonus=false,score=0,lives=5,gameOver=false,showTimer=null,hideTimer=null,speed=1050;
function resetGame(){
  clearTimeout(showTimer);clearTimeout(hideTimer);
  boardEl.innerHTML="";holes=[];active=-1;bonus=false;score=0;lives=5;gameOver=false;speed=1050;
  scoreEl.textContent="0";bestEl.textContent=lives;statusEl.textContent="Hit the active mole!";
  for(let i=0;i<9;i++){const h=document.createElement("button");h.className="mole-hole";h.type="button";h.addEventListener("click",()=>hit(i));holes.push(h);boardEl.appendChild(h)}
  scheduleMole(650)
}
function scheduleMole(delay){showTimer=setTimeout(showMole,delay)}
function showMole(){
  if(gameOver)return;
  active=Math.floor(Math.random()*9);bonus=Math.random()<.18;render();
  hideTimer=setTimeout(()=>{
    if(active!==-1){
      active=-1;render();lives--;bestEl.textContent=lives;playSound("lose");
      statusEl.textContent=`Missed! Lives left: ${lives}`;
      if(lives<=0){endGame();return}
    }
    speed=Math.max(360,speed-28);
    scheduleMole(Math.max(180,speed*.45));
  },speed)
}
function render(){holes.forEach((h,i)=>{h.classList.toggle("active",i===active&&!gameOver);h.classList.toggle("bonus",i===active&&bonus&&!gameOver)})}
function hit(i){
  if(gameOver)return;
  if(i===active){
    clearTimeout(hideTimer);
    score+=bonus?3:1;scoreEl.textContent=score;statusEl.textContent=bonus?"+3 Golden mole!":"+1 Nice hit!";
    playSound(bonus?"win":"hit");active=-1;render();
    speed=Math.max(360,speed-34);
    scheduleMole(Math.max(160,speed*.38));
  }else{
    lives--;bestEl.textContent=lives;statusEl.textContent=`Wrong hole! Lives left: ${lives}`;playSound("tap");
    if(lives<=0)endGame()
  }
}
function endGame(){gameOver=true;clearTimeout(showTimer);clearTimeout(hideTimer);active=-1;render();statusEl.textContent=`Game over! Final score: ${score}`;playSound("lose")}
restartBtn.addEventListener("click",resetGame);resetGame();
