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

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const restartBtn = document.getElementById("restartBtn");

const W = canvas.width;
const H = canvas.height;

let player;
let lasers;
let keys;
let score;
let best;
let gameOver;
let frame;
let animationId;
let spawnTimer;

best = Number(localStorage.getItem("pixelplay-lasers-best") || 0);
bestEl.textContent = best;

function resetGame() {
  player = { x: W / 2, y: H / 2, r: 13 };
  lasers = [];
  keys = {};
  score = 0;
  frame = 0;
  spawnTimer = 35;
  gameOver = false;
  scoreEl.textContent = 0;

  cancelAnimationFrame(animationId);
  loop();
}

function maxLasers() {
  return Math.min(12, 2 + Math.floor(score / 5));
}

function spawnDelay() {
  return Math.max(24, 62 - score * 0.8);
}

function laserSpeed() {
  return 0.55 + Math.min(2.1, score * 0.028);
}

function spawnLaser() {
  const horizontal = Math.random() < 0.5;
  const fromStart = Math.random() < 0.5;

  lasers.push({
    horizontal,
    pos: horizontal ? Math.random() * H : Math.random() * W,
    dir: fromStart ? 1 : -1,
    speed: laserSpeed() + Math.random() * 0.35,
    warning: 38,
    active: 120 + Math.min(80, score * 2),
    age: 0
  });
}

function update() {
  frame++;

  const moveSpeed = 4.1;

  if (keys.ArrowLeft || keys.KeyA) player.x -= moveSpeed;
  if (keys.ArrowRight || keys.KeyD) player.x += moveSpeed;
  if (keys.ArrowUp || keys.KeyW) player.y -= moveSpeed;
  if (keys.ArrowDown || keys.KeyS) player.y += moveSpeed;

  player.x = Math.max(player.r, Math.min(W - player.r, player.x));
  player.y = Math.max(player.r, Math.min(H - player.r, player.y));

  if (frame % 30 === 0 && !gameOver) {
    score++;
    scoreEl.textContent = score;

    if (score > best) {
      best = score;
      localStorage.setItem("pixelplay-lasers-best", best);
      bestEl.textContent = best;
    }
  }

  spawnTimer--;

  if (spawnTimer <= 0) {
    const freeSlots = maxLasers() - lasers.length;

    if (freeSlots > 0) {
      spawnLaser();

      if (score >= 12 && freeSlots > 1 && Math.random() < 0.3) {
        spawnLaser();
      }

      if (score >= 28 && freeSlots > 2 && Math.random() < 0.22) {
        spawnLaser();
      }
    }

    spawnTimer = spawnDelay();
  }

  lasers.forEach(laser => {
    laser.age++;

    if (laser.warning > 0) {
      laser.warning--;
      return;
    }

    laser.pos += laser.speed * laser.dir;

    if (laser.horizontal) {
      if (laser.pos < 18) {
        laser.pos = 18;
        laser.dir = 1;
      }

      if (laser.pos > H - 18) {
        laser.pos = H - 18;
        laser.dir = -1;
      }

      if (Math.abs(player.y - laser.pos) < player.r + 5) {
        endGame();
      }
    } else {
      if (laser.pos < 18) {
        laser.pos = 18;
        laser.dir = 1;
      }

      if (laser.pos > W - 18) {
        laser.pos = W - 18;
        laser.dir = -1;
      }

      if (Math.abs(player.x - laser.pos) < player.r + 5) {
        endGame();
      }
    }
  });

  lasers = lasers.filter(laser => laser.warning > 0 || laser.age < laser.active + 38);
}

function endGame() {
  if (!gameOver) {
    gameOver = true;
    playSound("lose");
  }
}

function drawGrid() {
  ctx.strokeStyle = "rgba(255,255,255,.06)";
  ctx.lineWidth = 1;

  for (let x = 0; x < W; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }

  for (let y = 0; y < H; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
}

function drawLaserLine(x1, y1, x2, y2, warning) {
  ctx.save();

  if (warning) {
    ctx.strokeStyle = "rgba(255,255,255,.34)";
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.shadowBlur = 28;
  ctx.shadowColor = "#ff2f6d";
  ctx.strokeStyle = "rgba(255,47,109,.25)";
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.shadowBlur = 18;
  ctx.strokeStyle = "rgba(255,47,109,.72)";
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.shadowBlur = 9;
  ctx.strokeStyle = "#ff5f8f";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  ctx.restore();
}

function drawLasers() {
  lasers.forEach(laser => {
    const warning = laser.warning > 0;

    if (laser.horizontal) {
      drawLaserLine(0, laser.pos, W, laser.pos, warning);
    } else {
      drawLaserLine(laser.pos, 0, laser.pos, H, warning);
    }
  });
}

function drawPlayer() {
  ctx.save();

  ctx.shadowBlur = 18;
  ctx.shadowColor = "#00c2a8";
  ctx.fillStyle = "#00c2a8";
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,.75)";
  ctx.beginPath();
  ctx.arc(player.x - 4, player.y - 4, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#101522";
  ctx.fillRect(0, 0, W, H);

  drawGrid();
  drawLasers();
  drawPlayer();

  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.font = "13px Arial";
  ctx.textAlign = "left";
  ctx.fillText(`Lasers: ${lasers.length}/${maxLasers()}`, 14, 22);

  if (gameOver) {
    ctx.fillStyle = "rgba(16,21,34,.76)";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.font = "700 34px Arial";
    ctx.fillText("Game Over", W / 2, H / 2 - 16);

    ctx.font = "16px Arial";
    ctx.fillText("Press Restart", W / 2, H / 2 + 20);
  }
}

function loop() {
  if (!gameOver) update();
  draw();
  animationId = requestAnimationFrame(loop);
}

canvas.addEventListener("pointermove", e => {
  const r = canvas.getBoundingClientRect();
  player.x = (e.clientX - r.left) * (W / r.width);
  player.y = (e.clientY - r.top) * (H / r.height);
});

window.addEventListener("keydown", e => keys[e.code] = true);
window.addEventListener("keyup", e => keys[e.code] = false);

restartBtn.addEventListener("click", resetGame);

resetGame();
