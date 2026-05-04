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

const boardEl=document.getElementById("memoryBoard"),statusEl=document.getElementById("status"),scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),restartBtn=document.getElementById("restartBtn");
const icons=["🦖","🚀","🎾","🐊","🏀","⭐","🍒","⚡"];let cards,openCards,moves,matched,locked;
function resetGame(){cards=[...icons,...icons].sort(()=>Math.random()-.5).map((icon,i)=>({icon,id:i,open:false,done:false}));openCards=[];moves=0;matched=0;locked=false;scoreEl.textContent="0";bestEl.textContent=icons.length;statusEl.textContent="Find all pairs.";render()}
function render(){boardEl.innerHTML="";cards.forEach((c,i)=>{const b=document.createElement("button");b.className="memory-card"+(c.open?" open":"")+(c.done?" done":"");b.type="button";b.textContent=(c.open||c.done)?c.icon:"?";b.addEventListener("click",()=>flip(i));boardEl.appendChild(b)})}
function flip(i){if(locked||cards[i].open||cards[i].done)return;cards[i].open=true;openCards.push(i);playSound("flip");render();if(openCards.length===2){moves++;scoreEl.textContent=moves;const [a,b]=openCards;if(cards[a].icon===cards[b].icon){cards[a].done=cards[b].done=true;matched++;openCards=[];statusEl.textContent=`Pairs found: ${matched}/${icons.length}`;playSound("match");if(matched===icons.length){statusEl.textContent=`You won in ${moves} moves!`;playSound("win")}render()}else{locked=true;setTimeout(()=>{cards[a].open=cards[b].open=false;openCards=[];locked=false;playSound("tap");render()},650)}}}
restartBtn.addEventListener("click",resetGame);resetGame();
