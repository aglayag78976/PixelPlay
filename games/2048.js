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

const boardEl=document.getElementById("board2048"),scoreEl=document.getElementById("score"),bestEl=document.getElementById("best"),restartBtn=document.getElementById("restartBtn");
let board,score,best=Number(localStorage.getItem("pixelplay-2048-best")||0),touchStart=null;
bestEl.textContent=best;
const colors={0:"rgba(255,255,255,.1)",2:"#7c5cff",4:"#00c2a8",8:"#ff965c",16:"#ff5f6d",32:"#ffc857",64:"#5ab0ff",128:"#8bd450",256:"#c77dff",512:"#ff7aa2",1024:"#00a6ff",2048:"#101522"};
function resetGame(){board=Array.from({length:4},()=>Array(4).fill(0));score=0;addTile();addTile();render()}
function emptyCells(){let cells=[];for(let y=0;y<4;y++)for(let x=0;x<4;x++)if(!board[y][x])cells.push([x,y]);return cells}
function addTile(){const cells=emptyCells();if(!cells.length)return;const [x,y]=cells[Math.floor(Math.random()*cells.length)];board[y][x]=Math.random()<.9?2:4}
function render(){boardEl.innerHTML="";for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=board[y][x];const d=document.createElement("div");d.className="tile-2048";d.textContent=v||"";d.style.background=colors[v]||"#101522";d.style.color=v>=1024?"#fff":"#fff";boardEl.appendChild(d)}scoreEl.textContent=score;if(score>best){best=score;localStorage.setItem("pixelplay-2048-best",best);bestEl.textContent=best}}
function slide(row){let arr=row.filter(Boolean),merged=[];for(let i=0;i<arr.length;i++){if(arr[i]===arr[i+1]){merged.push(arr[i]*2);score+=arr[i]*2;i++}else merged.push(arr[i])}while(merged.length<4)merged.push(0);return merged}
function move(dir){const old=JSON.stringify(board);if(dir==="left")board=board.map(slide);if(dir==="right")board=board.map(r=>slide([...r].reverse()).reverse());if(dir==="up"){for(let x=0;x<4;x++){let col=slide(board.map(r=>r[x]));for(let y=0;y<4;y++)board[y][x]=col[y]}}if(dir==="down"){for(let x=0;x<4;x++){let col=slide(board.map(r=>r[x]).reverse()).reverse();for(let y=0;y<4;y++)board[y][x]=col[y]}}if(JSON.stringify(board)!==old){addTile();playSound("move");render();if(board.flat().includes(2048))playSound("win");if(!canMove())setTimeout(()=>playSound("lose"),120)}}
function canMove(){if(emptyCells().length)return true;for(let y=0;y<4;y++)for(let x=0;x<4;x++){if(x<3&&board[y][x]===board[y][x+1])return true;if(y<3&&board[y][x]===board[y+1][x])return true}return false}
window.addEventListener("keydown",e=>{if(e.code==="ArrowLeft")move("left");if(e.code==="ArrowRight")move("right");if(e.code==="ArrowUp")move("up");if(e.code==="ArrowDown")move("down")});
boardEl.addEventListener("touchstart",e=>{const t=e.touches[0];touchStart={x:t.clientX,y:t.clientY}},{passive:true});
boardEl.addEventListener("touchend",e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;if(Math.abs(dx)>Math.abs(dy)){if(Math.abs(dx)>25)move(dx>0?"right":"left")}else{if(Math.abs(dy)>25)move(dy>0?"down":"up")}touchStart=null},{passive:true});
restartBtn.addEventListener("click",resetGame);resetGame();
