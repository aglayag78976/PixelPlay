let audioContext;

function playSound(type = "tap") {
  try {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    const sounds = {
      tap: [520, 0.055, "sine", 0.05],
      jump: [680, 0.08, "triangle", 0.06],
      score: [880, 0.12, "sine", 0.07],
      win: [980, 0.18, "triangle", 0.08],
      lose: [170, 0.22, "sawtooth", 0.05],
      move: [360, 0.035, "square", 0.025],
      shoot: [260, 0.08, "square", 0.04],
      hit: [720, 0.09, "triangle", 0.07],
      bounce: [430, 0.06, "sine", 0.04]
    };

    const [frequency, duration, wave, volume] = sounds[type] || sounds.tap;

    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  } catch (error) {}
}

const mouth = document.getElementById("mouth");
const crocFace = document.getElementById("crocFace");
const message = document.getElementById("message");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const restartBtn = document.getElementById("restartBtn");

let badTooth = 0;
let score = 0;
let best = Number(localStorage.getItem("pixelplay-croc-best") || 0);
let gameOver = false;

bestEl.textContent = best;

function resetGame() {
  mouth.innerHTML = "";
  crocFace.classList.remove("closed");
  score = 0;
  gameOver = false;
  badTooth = Math.floor(Math.random() * 10);
  scoreEl.textContent = "0";
  message.textContent = "Choose a tooth carefully.";

  for (let i = 0; i < 10; i++) {
    const tooth = document.createElement("button");
    tooth.className = "tooth";
    tooth.type = "button";
    tooth.setAttribute("aria-label", `Tooth ${i + 1}`);
    tooth.addEventListener("click", () => pressTooth(i, tooth));
    mouth.appendChild(tooth);
  }
}

function pressTooth(index, tooth) {
  if (gameOver || tooth.classList.contains("pressed")) return;

  if (index === badTooth) {
    tooth.classList.add("pressed");
    crocFace.classList.add("closed");
    message.textContent = "Snap! The crocodile closed its mouth!";
    gameOver = true;
    playSound("lose");
    return;
  }

  tooth.classList.add("pressed");
  score++;
  scoreEl.textContent = score;
  message.textContent = "Safe! Try another tooth.";
  playSound("tap");

  if (score > best) {
    best = score;
    localStorage.setItem("pixelplay-croc-best", best);
    bestEl.textContent = best;
  }

  if (score === 9) {
    message.textContent = "Amazing! You found all safe teeth!";
    gameOver = true;
    playSound("win");
  }
}

restartBtn.addEventListener("click", resetGame);
resetGame();
