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

const boardEl = document.getElementById("board");
const statusEl = document.getElementById("status");
const turnEl = document.getElementById("turn");
const winnerEl = document.getElementById("winner");
const restartBtn = document.getElementById("restartBtn");
const twoPlayersBtn = document.getElementById("twoPlayersBtn");
const botBtn = document.getElementById("botBtn");

let board = Array(9).fill("");
let currentPlayer = "X";
let gameOver = false;
let cells = [];
let mode = "two";
let botThinking = false;

const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];

function createBoard() {
  boardEl.innerHTML = "";
  cells = [];

  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("button");
    cell.className = "tic-cell";
    cell.type = "button";
    cell.setAttribute("aria-label", `Cell ${i + 1}`);
    cell.addEventListener("click", () => makeMove(i));
    cells.push(cell);
    boardEl.appendChild(cell);
  }
}

function setMode(newMode) {
  mode = newMode;
  twoPlayersBtn.classList.toggle("active", mode === "two");
  botBtn.classList.toggle("active", mode === "bot");
  restartGame();
}

function renderBoard() {
  cells.forEach((cell, index) => {
    cell.textContent = board[index];
    cell.disabled = gameOver || Boolean(board[index]) || botThinking;
  });
}

function makeMove(index) {
  if (board[index] || gameOver || botThinking) return;

  placeMove(index, currentPlayer);

  if (!gameOver && mode === "bot" && currentPlayer === "O") {
    botThinking = true;
    renderBoard();
    statusEl.textContent = "Bot is thinking...";

    setTimeout(() => {
      const move = getBotMove();
      placeMove(move, "O");
      botThinking = false;
      renderBoard();
    }, 420);
  }
}

function placeMove(index, player) {
  if (index === undefined || board[index] || gameOver) return;

  board[index] = player;
  playSound("tap");

  const winner = checkWinner();

  if (winner) {
    gameOver = true;
    playSound(winner === "X" ? "win" : mode === "bot" ? "lose" : "win");
    statusEl.textContent = mode === "bot" && winner === "O" ? "Bot wins!" : `Player ${winner} wins!`;
    winnerEl.textContent = winner;
  } else if (board.every(Boolean)) {
    gameOver = true;
    playSound("lose");
    statusEl.textContent = "It is a draw!";
    winnerEl.textContent = "Draw";
  } else {
    currentPlayer = player === "X" ? "O" : "X";
    statusEl.textContent = mode === "bot" && currentPlayer === "O" ? "Bot's turn" : `Player ${currentPlayer}'s turn`;
    turnEl.textContent = currentPlayer;
  }

  renderBoard();
}

function getBotMove() {
  const empty = board.map((v, i) => v ? null : i).filter(v => v !== null);

  // 1. Win if possible
  for (const i of empty) {
    board[i] = "O";
    if (checkWinner() === "O") {
      board[i] = "";
      return i;
    }
    board[i] = "";
  }

  // 2. Block player win
  for (const i of empty) {
    board[i] = "X";
    if (checkWinner() === "X") {
      board[i] = "";
      return i;
    }
    board[i] = "";
  }

  // 3. Take center
  if (empty.includes(4)) return 4;

  // 4. Take a corner
  const corners = [0, 2, 6, 8].filter(i => empty.includes(i));
  if (corners.length) return corners[Math.floor(Math.random() * corners.length)];

  // 5. Random
  return empty[Math.floor(Math.random() * empty.length)];
}

function checkWinner() {
  for (const [a, b, c] of winningLines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function restartGame() {
  board = Array(9).fill("");
  currentPlayer = "X";
  gameOver = false;
  botThinking = false;
  statusEl.textContent = "Player X starts";
  turnEl.textContent = "X";
  winnerEl.textContent = "—";
  renderBoard();
}

twoPlayersBtn.addEventListener("click", () => setMode("two"));
botBtn.addEventListener("click", () => setMode("bot"));
restartBtn.addEventListener("click", restartGame);

createBoard();
restartGame();
