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
      rotate: [610, 0.055, "triangle", 0.04],
      eat: [760, 0.08, "sine", 0.06],
      line: [720, 0.13, "triangle", 0.07]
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
  } catch (error) {
    // Sound is optional. The game should work even if the browser blocks audio.
  }
}

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const restartBtn = document.getElementById("restartBtn");

const size = 20;
const tiles = canvas.width / size;

let snake;
let apple;
let direction;
let nextDirection;
let score;
let best = Number(localStorage.getItem("pixelplay-snake-best") || 0);
let gameOver;
let loseSoundPlayed;
let intervalId;
let touchStart = null;

bestEl.textContent = best;

function resetGame() {
  snake = [{ x: 10, y: 10 }];
  apple = { x: 15, y: 10 };
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  gameOver = false;
  loseSoundPlayed = false;
  scoreEl.textContent = "0";

  clearInterval(intervalId);
  intervalId = setInterval(update, 115);
  draw();
}

function update() {
  if (gameOver) {
    drawGameOver();
    return;
  }

  direction = nextDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };

  const hitsWall = head.x < 0 || head.x >= tiles || head.y < 0 || head.y >= tiles;
  const hitsSelf = snake.some(part => part.x === head.x && part.y === head.y);

  if (hitsWall || hitsSelf) {
    gameOver = true;
    if (!loseSoundPlayed) {
      playSound("lose");
      loseSoundPlayed = true;
    }
    return;
  }

  snake.unshift(head);

  if (head.x === apple.x && head.y === apple.y) {
    score += 10;
    playSound("eat");
    scoreEl.textContent = score;

    if (score > best) {
      best = score;
      localStorage.setItem("pixelplay-snake-best", best);
      bestEl.textContent = best;
    }

    placeApple();
  } else {
    snake.pop();
  }

  draw();
}

function placeApple() {
  do {
    apple = {
      x: Math.floor(Math.random() * tiles),
      y: Math.floor(Math.random() * tiles)
    };
  } while (snake.some(part => part.x === apple.x && part.y === apple.y));
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#f7fbff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(23, 32, 51, 0.06)";
  for (let i = 0; i <= tiles; i++) {
    ctx.beginPath();
    ctx.moveTo(i * size, 0);
    ctx.lineTo(i * size, canvas.height);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i * size);
    ctx.lineTo(canvas.width, i * size);
    ctx.stroke();
  }

  ctx.fillStyle = "#ff5f6d";
  roundRect(apple.x * size + 3, apple.y * size + 3, size - 6, size - 6, 7);
  ctx.fill();

  snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? "#7c5cff" : "#00c2a8";
    roundRect(part.x * size + 2, part.y * size + 2, size - 4, size - 4, 6);
    ctx.fill();
  });
}

function drawGameOver() {
  draw();

  ctx.fillStyle = "rgba(16, 21, 34, 0.75)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = "700 38px Arial";
  ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2 - 20);

  ctx.font = "17px Arial";
  ctx.fillText("Press Restart or Space", canvas.width / 2, canvas.height / 2 + 20);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function setDirection(x, y) {
  if (direction.x + x === 0 && direction.y + y === 0) return;
  if (nextDirection.x !== x || nextDirection.y !== y) playSound("move");
  nextDirection = { x, y };
}

window.addEventListener("keydown", e => {
  if (e.code === "ArrowUp" || e.code === "KeyW") setDirection(0, -1);
  if (e.code === "ArrowDown" || e.code === "KeyS") setDirection(0, 1);
  if (e.code === "ArrowLeft" || e.code === "KeyA") setDirection(-1, 0);
  if (e.code === "ArrowRight" || e.code === "KeyD") setDirection(1, 0);
  if (e.code === "Space" && gameOver) resetGame();
});

canvas.addEventListener("touchstart", e => {
  const t = e.touches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: true });

canvas.addEventListener("touchmove", e => {
  if (!touchStart) return;

  const t = e.touches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;

  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;

  if (Math.abs(dx) > Math.abs(dy)) {
    setDirection(dx > 0 ? 1 : -1, 0);
  } else {
    setDirection(0, dy > 0 ? 1 : -1);
  }

  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: true });

restartBtn.addEventListener("click", resetGame);
resetGame();
