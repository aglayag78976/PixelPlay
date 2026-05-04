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
const linesEl = document.getElementById("lines");
const restartBtn = document.getElementById("restartBtn");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const colors = [
  null,
  "#7c5cff",
  "#00c2a8",
  "#ff965c",
  "#ff5f6d",
  "#ffc857",
  "#5ab0ff",
  "#8bd450"
];

const pieces = [
  [[1, 1, 1, 1]],
  [[2, 2], [2, 2]],
  [[0, 3, 0], [3, 3, 3]],
  [[4, 0, 0], [4, 4, 4]],
  [[0, 0, 5], [5, 5, 5]],
  [[0, 6, 6], [6, 6, 0]],
  [[7, 7, 0], [0, 7, 7]]
];

let board;
let piece;
let score;
let lines;
let dropCounter;
let dropInterval;
let lastTime;
let gameOver;
let loseSoundPlayed;
let animationId;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
  const matrix = pieces[Math.floor(Math.random() * pieces.length)].map(row => [...row]);
  return {
    matrix,
    x: Math.floor(COLS / 2) - Math.ceil(matrix[0].length / 2),
    y: 0
  };
}

function resetGame() {
  board = createBoard();
  piece = randomPiece();
  score = 0;
  lines = 0;
  dropCounter = 0;
  dropInterval = 650;
  lastTime = 0;
  gameOver = false;
  loseSoundPlayed = false;
  scoreEl.textContent = "0";
  linesEl.textContent = "0";

  cancelAnimationFrame(animationId);
  update();
}

function collide(board, piece) {
  const m = piece.matrix;

  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m[y].length; x++) {
      if (m[y][x] !== 0) {
        const newY = y + piece.y;
        const newX = x + piece.x;

        if (
          newX < 0 ||
          newX >= COLS ||
          newY >= ROWS ||
          (newY >= 0 && board[newY][newX] !== 0)
        ) {
          return true;
        }
      }
    }
  }

  return false;
}

function merge(board, piece) {
  piece.matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        board[y + piece.y][x + piece.x] = value;
      }
    });
  });
}

function rotate(matrix) {
  const result = matrix[0].map((_, i) => matrix.map(row => row[i]).reverse());
  return result;
}

function playerRotate() {
  playSound("rotate");
  const oldMatrix = piece.matrix;
  const oldX = piece.x;
  piece.matrix = rotate(piece.matrix);

  let offset = 1;
  while (collide(board, piece)) {
    piece.x += offset;
    offset = -(offset + (offset > 0 ? 1 : -1));

    if (Math.abs(offset) > piece.matrix[0].length + 1) {
      piece.matrix = oldMatrix;
      piece.x = oldX;
      return;
    }
  }
}

function playerMove(dir) {
  piece.x += dir;
  if (collide(board, piece)) {
    piece.x -= dir;
  } else {
    playSound("move");
  }
}

function playerDrop() {
  piece.y++;
  playSound("tap");

  if (collide(board, piece)) {
    piece.y--;
    merge(board, piece);
    clearLines();
    piece = randomPiece();

    if (collide(board, piece)) {
      gameOver = true;
      if (!loseSoundPlayed) {
        playSound("lose");
        loseSoundPlayed = true;
      }
    }
  }

  dropCounter = 0;
}

function clearLines() {
  let cleared = 0;

  outer: for (let y = ROWS - 1; y >= 0; y--) {
    for (let x = 0; x < COLS; x++) {
      if (board[y][x] === 0) continue outer;
    }

    const row = board.splice(y, 1)[0].fill(0);
    board.unshift(row);
    cleared++;
    y++;
  }

  if (cleared > 0) {
    lines += cleared;
    playSound("line");
    score += cleared * 100 * cleared;
    scoreEl.textContent = score;
    linesEl.textContent = lines;
    dropInterval = Math.max(180, dropInterval - cleared * 18);
  }
}

function drawBlock(x, y, value) {
  ctx.fillStyle = colors[value];
  roundRect(x * BLOCK + 2, y * BLOCK + 2, BLOCK - 4, BLOCK - 4, 7);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.22)";
  roundRect(x * BLOCK + 5, y * BLOCK + 5, BLOCK - 10, 6, 4);
  ctx.fill();
}

function drawMatrix(matrix, offset) {
  matrix.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) drawBlock(x + offset.x, y + offset.y, value);
    });
  });
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#101522";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  for (let x = 0; x <= COLS; x++) {
    ctx.beginPath();
    ctx.moveTo(x * BLOCK, 0);
    ctx.lineTo(x * BLOCK, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= ROWS; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * BLOCK);
    ctx.lineTo(canvas.width, y * BLOCK);
    ctx.stroke();
  }

  drawMatrix(board, { x: 0, y: 0 });
  drawMatrix(piece.matrix, piece);

  if (gameOver) {
    ctx.fillStyle = "rgba(16, 21, 34, 0.78)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.font = "700 34px Arial";
    ctx.fillText("Game Over", canvas.width / 2, canvas.height / 2 - 20);

    ctx.font = "16px Arial";
    ctx.fillText("Press Restart or Space", canvas.width / 2, canvas.height / 2 + 20);
  }
}

function update(time = 0) {
  const deltaTime = time - lastTime;
  lastTime = time;

  if (!gameOver) {
    dropCounter += deltaTime;
    if (dropCounter > dropInterval) playerDrop();
  }

  draw();
  animationId = requestAnimationFrame(update);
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

window.addEventListener("keydown", e => {
  if (e.code === "ArrowLeft" || e.code === "KeyA") playerMove(-1);
  if (e.code === "ArrowRight" || e.code === "KeyD") playerMove(1);
  if (e.code === "ArrowDown" || e.code === "KeyS") playerDrop();
  if (e.code === "ArrowUp" || e.code === "KeyW") playerRotate();
  if (e.code === "Space" && gameOver) resetGame();
});

restartBtn.addEventListener("click", resetGame);
resetGame();
