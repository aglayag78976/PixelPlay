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
let hoop;
let dragging;
let aimPoint;
let score;
let best;
let scored;
let animationId;

best = Number(localStorage.getItem("pixelplay-basket-best") || 0);
bestEl.textContent = best;

function resetBall() {
  ball = {
    x: 78,
    y: H - 72,
    r: 17,
    vx: 0,
    vy: 0,
    moving: false
  };

  dragging = false;
  aimPoint = null;
  scored = false;
}

function resetGame() {
  score = 0;
  scoreEl.textContent = "0";

  // Bigger and lower basket, so the shot is actually playable.
  hoop = {
    x: W - 150,
    y: 210,
    w: 100,
    h: 12
  };

  resetBall();
  cancelAnimationFrame(animationId);
  loop();
}

function update() {
  if (!ball.moving) return;

  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vy += 0.18;
  ball.vx *= 0.998;

  // floor bounce
  if (ball.y + ball.r > H - 24) {
    ball.y = H - 24 - ball.r;
    ball.vy *= -0.48;
    ball.vx *= 0.76;
    playSound("bounce");

    if (Math.abs(ball.vy) < 0.9 && Math.abs(ball.vx) < 0.9) {
      setTimeout(resetBall, 420);
    }
  }

  // side wall bounce
  if (ball.x - ball.r < 0) {
    ball.x = ball.r;
    ball.vx *= -0.55;
  }

  if (ball.x + ball.r > W) {
    ball.x = W - ball.r;
    ball.vx *= -0.55;
  }

  // rim collision
  const rims = [
    { x: hoop.x, y: hoop.y },
    { x: hoop.x + hoop.w, y: hoop.y }
  ];

  rims.forEach(rim => {
    const dist = Math.hypot(ball.x - rim.x, ball.y - rim.y);

    if (dist < ball.r + 6 && ball.vy > 0) {
      ball.vy *= -0.38;
      ball.vx += ball.x < rim.x ? -1.05 : 1.05;
      playSound("bounce");
    }
  });

  // score: the center of the ball passes downward through the basket opening
  const throughHoop =
    ball.x > hoop.x + 10 &&
    ball.x < hoop.x + hoop.w - 10 &&
    ball.y > hoop.y - 8 &&
    ball.y < hoop.y + 38 &&
    ball.vy > 0;

  if (throughHoop && !scored) {
    scored = true;
    score++;
    scoreEl.textContent = score;
    playSound("win");

    if (score > best) {
      best = score;
      localStorage.setItem("pixelplay-basket-best", best);
      bestEl.textContent = best;
    }

    setTimeout(resetBall, 650);
  }

  if (ball.y - ball.r > H + 80) resetBall();
}

function draw() {
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = "#eef7ff";
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = "#d8e8ff";
  ctx.fillRect(0, H - 24, W, 24);

  // Player area
  ctx.fillStyle = "rgba(124,92,255,0.08)";
  roundRect(24, H - 138, 155, 108, 22);
  ctx.fill();

  ctx.fillStyle = "rgba(16,21,34,0.45)";
  ctx.font = "13px Arial";
  ctx.textAlign = "left";
  ctx.fillText("Drag from the ball", 38, H - 114);
  ctx.fillText("towards the basket", 38, H - 94);

  // backboard
  ctx.fillStyle = "#ffffff";
  roundRect(hoop.x + hoop.w + 10, hoop.y - 60, 14, 100, 6);
  ctx.fill();

  // hoop
  ctx.strokeStyle = "#ff5f6d";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(hoop.x, hoop.y);
  ctx.lineTo(hoop.x + hoop.w, hoop.y);
  ctx.stroke();

  // net
  ctx.strokeStyle = "rgba(255,95,109,0.55)";
  ctx.lineWidth = 2;

  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(hoop.x + i * 15, hoop.y + 5);
    ctx.lineTo(hoop.x + 18 + i * 7, hoop.y + 58);
    ctx.stroke();
  }

  if (dragging && aimPoint) {
    const power = getShotVector(aimPoint);

    // Aim line goes TOWARDS the basket, not outside the canvas.
    ctx.strokeStyle = "#7c5cff";
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(ball.x, ball.y);
    ctx.lineTo(aimPoint.x, aimPoint.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrow tip
    drawArrowHead(ball.x, ball.y, aimPoint.x, aimPoint.y);

    // Predicted arc
    let px = ball.x;
    let py = ball.y;
    let vx = power.vx;
    let vy = power.vy;

    ctx.strokeStyle = "rgba(124,92,255,0.33)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px, py);

    for (let i = 0; i < 58; i++) {
      px += vx;
      py += vy;
      vy += 0.18;
      ctx.lineTo(px, py);
    }

    ctx.stroke();
  }

  drawBall(ball.x, ball.y, ball.r);
}

function drawBall(x, y, r) {
  ctx.fillStyle = "#ff965c";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "rgba(16,21,34,0.35)";
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(x, y, r - 5, -0.9, 0.9);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x + r, y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x, y + r);
  ctx.stroke();
}

function drawArrowHead(x1, y1, x2, y2) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const size = 13;

  ctx.fillStyle = "#7c5cff";
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function getShotVector(point) {
  const dx = point.x - ball.x;
  const dy = point.y - ball.y;

  // Direct aiming: drag toward the basket, release, and the ball flies in that direction.
  return {
    vx: dx * 0.06,
    vy: dy * 0.06
  };
}

function getPointer(e) {
  const rect = canvas.getBoundingClientRect();
  const point = e.touches ? e.touches[0] : e;

  return {
    x: (point.clientX - rect.left) * (canvas.width / rect.width),
    y: (point.clientY - rect.top) * (canvas.height / rect.height)
  };
}

function clampAimPoint(p) {
  const dx = p.x - ball.x;
  const dy = p.y - ball.y;
  const maxDistance = 250;
  const distance = Math.hypot(dx, dy);

  let x = p.x;
  let y = p.y;

  if (distance > maxDistance) {
    const scale = maxDistance / distance;
    x = ball.x + dx * scale;
    y = ball.y + dy * scale;
  }

  return {
    x: Math.max(20, Math.min(W - 20, x)),
    y: Math.max(20, Math.min(H - 20, y))
  };
}

function startDrag(e) {
  const p = getPointer(e);

  if (Math.hypot(p.x - ball.x, p.y - ball.y) < ball.r + 24 && !ball.moving) {
    dragging = true;
    aimPoint = clampAimPoint(p);
  }
}

function moveDrag(e) {
  if (!dragging) return;
  aimPoint = clampAimPoint(getPointer(e));
}

function releaseDrag() {
  if (!dragging || !aimPoint) return;

  const shot = getShotVector(aimPoint);
  ball.vx = shot.vx;
  ball.vy = shot.vy;
  ball.moving = true;
  dragging = false;

  playSound("shoot");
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
  update();
  draw();
  animationId = requestAnimationFrame(loop);
}

canvas.addEventListener("mousedown", startDrag);
canvas.addEventListener("mousemove", moveDrag);
window.addEventListener("mouseup", releaseDrag);

canvas.addEventListener("touchstart", startDrag, { passive: true });
canvas.addEventListener("touchmove", moveDrag, { passive: true });
window.addEventListener("touchend", releaseDrag);

restartBtn.addEventListener("click", resetGame);

resetGame();
