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

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const restartBtn = document.getElementById("restartBtn");

const W = canvas.width;
const H = canvas.height;

let ball;
let pipes;
let score;
let best;
let gameOver;
let started;
let animationId;
let frame;
let trail;

best = Number(localStorage.getItem("pixelplay-flappy-best") || 0);
bestEl.textContent = best;

function resetGame() {
  ball = {
    x: 95,
    y: H / 2,
    r: 17,
    vy: 0,
    floatPhase: 0
  };

  pipes = [];
  trail = [];
  score = 0;
  frame = 0;
  gameOver = false;
  started = false;

  scoreEl.textContent = "0";

  cancelAnimationFrame(animationId);
  loop();
}

function startOrFlap() {
  if (gameOver) {
    resetGame();
    return;
  }

  if (!started) {
    started = true;
    ball.vy = -6.4;
    playSound("jump");
    return;
  }

  ball.vy = -6.4;
  playSound("jump");
}

function addPipe() {
  const gap = 170;
  const topH = Math.random() * 220 + 70;

  pipes.push({
    x: W + 30,
    w: 66,
    top: topH,
    bottom: topH + gap,
    passed: false
  });
}

function update() {
  frame++;

  if (!started) {
    ball.floatPhase += 0.045;
    ball.y = H / 2 + Math.sin(ball.floatPhase) * 7;
    return;
  }

  ball.vy += 0.25;
  ball.y += ball.vy;

  trail.unshift({
    x: ball.x,
    y: ball.y,
    r: ball.r,
    life: 1
  });

  trail = trail
    .map(t => ({ ...t, life: t.life - 0.06 }))
    .filter(t => t.life > 0)
    .slice(0, 10);

  if (frame % 108 === 0) addPipe();

  pipes.forEach(p => {
    p.x -= 2.15;

    if (!p.passed && p.x + p.w < ball.x) {
      p.passed = true;
      score++;
      scoreEl.textContent = score;
      playSound("score");

      if (score > best) {
        best = score;
        localStorage.setItem("pixelplay-flappy-best", best);
        bestEl.textContent = best;
      }
    }

    const inX = ball.x + ball.r > p.x && ball.x - ball.r < p.x + p.w;
    const inPipe = ball.y - ball.r < p.top || ball.y + ball.r > p.bottom;

    if (inX && inPipe) endGame();
  });

  pipes = pipes.filter(p => p.x + p.w > -30);

  if (ball.y + ball.r > H || ball.y - ball.r < 0) endGame();
}

function endGame() {
  if (!gameOver) {
    gameOver = true;
    playSound("lose");
  }
}

function drawBall() {
  // After Effects-like motion trail
  trail.forEach((t, index) => {
    ctx.save();
    ctx.globalAlpha = t.life * 0.22;
    ctx.fillStyle = index % 2 === 0 ? "#7c5cff" : "#00c2a8";
    ctx.beginPath();
    ctx.arc(t.x - index * 2.5, t.y, t.r * (1 + index * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  // main ball
  ctx.save();
  ctx.translate(ball.x, ball.y);

  ctx.fillStyle = "#4f8cff";
  ctx.beginPath();
  ctx.arc(0, 0, ball.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.62)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, ball.r - 5, -1.05, 1.05);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-ball.r, 0);
  ctx.lineTo(ball.r, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(0, -ball.r);
  ctx.lineTo(0, ball.r);
  ctx.stroke();

  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#dff8ff";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc((i * 95 + frame * 0.28) % (W + 80) - 40, 80 + i * 50, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  pipes.forEach(p => {
    ctx.fillStyle = "#00c2a8";
    roundRect(p.x, 0, p.w, p.top, 12);
    ctx.fill();

    roundRect(p.x, p.bottom, p.w, H - p.bottom, 12);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.22)";
    roundRect(p.x + 8, 0, 10, p.top, 6);
    ctx.fill();

    roundRect(p.x + 8, p.bottom, 10, H - p.bottom, 6);
    ctx.fill();
  });

  drawBall();

  if (!started && !gameOver) {
    ctx.fillStyle = "rgba(16,21,34,0.68)";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "700 34px Arial";
    ctx.fillText("Ready?", W / 2, H / 2 - 36);

    ctx.font = "17px Arial";
    ctx.fillText("Click, tap or press Space to start", W / 2, H / 2 + 4);
  }

  if (gameOver) {
    ctx.fillStyle = "rgba(16,21,34,0.72)";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "700 38px Arial";
    ctx.fillText("Game Over", W / 2, H / 2 - 20);

    ctx.font = "16px Arial";
    ctx.fillText("Click, tap or press Space to restart", W / 2, H / 2 + 20);
  }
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

function loop() {
  if (!gameOver) update();
  draw();
  animationId = requestAnimationFrame(loop);
}

canvas.addEventListener("pointerdown", startOrFlap);

window.addEventListener("keydown", e => {
  if (e.code === "Space") startOrFlap();
});

restartBtn.addEventListener("click", resetGame);

resetGame();
