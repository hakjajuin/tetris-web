const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const nextCanvas = document.getElementById("nextCanvas");
const nextCtx = nextCanvas.getContext("2d");

const holdCanvas = document.getElementById("holdCanvas");
const holdCtx = holdCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const startBtn = document.getElementById("startBtn");

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

let board = [];
let current;
let nextPieces = [];
let holdPiece = null;
let canHold = true;

let score = 0;
let level = 1;
let lines = 0;

let gameRunning = false;
let dropCounter = 0;
let dropInterval = 800;
let lastTime = 0;

const SHAPES = {
    I: [
        [1, 1, 1, 1]
    ],
    O: [
        [1, 1],
        [1, 1]
    ],
    T: [
        [0, 1, 0],
        [1, 1, 1]
    ],
    S: [
        [0, 1, 1],
        [1, 1, 0]
    ],
    Z: [
        [1, 1, 0],
        [0, 1, 1]
    ],
    J: [
        [1, 0, 0],
        [1, 1, 1]
    ],
    L: [
        [0, 0, 1],
        [1, 1, 1]
    ]
};

const COLORS = {
    I: "#00d9ff",
    O: "#f7ef16",
    T: "#a14cff",
    S: "#35f046",
    Z: "#ff4d4d",
    J: "#263cff",
    L: "#ffb13b"
};

function createBoard() {
    board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
    const keys = Object.keys(SHAPES);
    const type = keys[Math.floor(Math.random() * keys.length)];

    return {
        type: type,
        shape: SHAPES[type].map(row => [...row]),
        x: Math.floor(COLS / 2) - 2,
        y: 0
    };
}

function fillNextPieces() {
    while (nextPieces.length < 3) {
        nextPieces.push(randomPiece());
    }
}

function spawnPiece() {
    fillNextPieces();
    current = nextPieces.shift();
    fillNextPieces();

    current.x = Math.floor(COLS / 2) - Math.ceil(current.shape[0].length / 2);
    current.y = 0;

    canHold = true;

    if (collide(current)) {
        gameOver();
    }
}

function drawBlock(ctx, x, y, color, size = BLOCK) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);

    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, size, size);
}

function drawBoard() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#151c2a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            if (board[y][x]) {
                drawBlock(ctx, x * BLOCK, y * BLOCK, board[y][x]);
            }
        }
    }

    if (current) {
        drawPiece(ctx, current, BLOCK);
    }
}

function drawPiece(ctx, piece, size) {
    piece.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                drawBlock(
                    ctx,
                    (piece.x + x) * size,
                    (piece.y + y) * size,
                    COLORS[piece.type],
                    size
                );
            }
        });
    });
}

function drawMiniPiece(ctx, piece, offsetY) {
    if (!piece) return;

    const size = 18;
    const shape = piece.shape;
    const color = COLORS[piece.type];

    const pieceWidth = shape[0].length * size;
    const pieceHeight = shape.length * size;

    const startX = (120 - pieceWidth) / 2;
    const startY = offsetY + (80 - pieceHeight) / 2;

    shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                drawBlock(ctx, startX + x * size, startY + y * size, color, size);
            }
        });
    });
}

function drawNext() {
    nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    nextCtx.fillStyle = "#f8fbff";
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    for (let i = 0; i < 3; i++) {
        drawMiniPiece(nextCtx, nextPieces[i], i * 100 + 10);
    }
}

function drawHold() {
    holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    holdCtx.fillStyle = "#f8fbff";
    holdCtx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);

    drawMiniPiece(holdCtx, holdPiece, 20);
}

function collide(piece) {
    for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
            if (piece.shape[y][x]) {
                const newX = piece.x + x;
                const newY = piece.y + y;

                if (
                    newX < 0 ||
                    newX >= COLS ||
                    newY >= ROWS ||
                    (newY >= 0 && board[newY][newX])
                ) {
                    return true;
                }
            }
        }
    }

    return false;
}

function mergePiece() {
    current.shape.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value) {
                board[current.y + y][current.x + x] = COLORS[current.type];
            }
        });
    });
}

function movePiece(dir) {
    current.x += dir;

    if (collide(current)) {
        current.x -= dir;
    }
}

function dropPiece() {
    current.y++;

    if (collide(current)) {
        current.y--;
        mergePiece();
        clearLines();
        spawnPiece();
    }

    dropCounter = 0;
}

function hardDrop() {
    while (!collide(current)) {
        current.y++;
    }

    current.y--;
    mergePiece();
    clearLines();
    spawnPiece();
}

function rotatePiece() {
    const oldShape = current.shape;

    const rotated = current.shape[0].map((_, i) =>
        current.shape.map(row => row[i]).reverse()
    );

    current.shape = rotated;

    if (collide(current)) {
        current.x++;

        if (collide(current)) {
            current.x -= 2;

            if (collide(current)) {
                current.x++;
                current.shape = oldShape;
            }
        }
    }
}

function holdCurrentPiece() {
    if (!canHold) return;

    if (!holdPiece) {
        holdPiece = {
            type: current.type,
            shape: SHAPES[current.type].map(row => [...row]),
            x: 0,
            y: 0
        };

        spawnPiece();
    } else {
        const temp = holdPiece;

        holdPiece = {
            type: current.type,
            shape: SHAPES[current.type].map(row => [...row]),
            x: 0,
            y: 0
        };

        current = {
            type: temp.type,
            shape: SHAPES[temp.type].map(row => [...row]),
            x: Math.floor(COLS / 2) - 2,
            y: 0
        };
    }

    canHold = false;
    drawHold();
}

function clearLines() {
    let cleared = 0;

    for (let y = ROWS - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== null)) {
            board.splice(y, 1);
            board.unshift(Array(COLS).fill(null));
            cleared++;
            y++;
        }
    }

    if (cleared > 0) {
        lines += cleared;
        score += cleared * 100 * level;
        level = Math.floor(lines / 5) + 1;
        dropInterval = Math.max(150, 800 - (level - 1) * 70);

        updateScore();
    }
}

function updateScore() {
    scoreEl.textContent = score;
    levelEl.textContent = level;
    linesEl.textContent = lines;
}

function update(time = 0) {
    if (!gameRunning) return;

    const delta = time - lastTime;
    lastTime = time;
    dropCounter += delta;

    if (dropCounter > dropInterval) {
        dropPiece();
    }

    drawBoard();
    drawNext();
    drawHold();

    requestAnimationFrame(update);
}

function startGame() {
    createBoard();
    score = 0;
    level = 1;
    lines = 0;
    holdPiece = null;
    nextPieces = [];
    canHold = true;
    gameRunning = true;
    dropInterval = 800;

    fillNextPieces();
    spawnPiece();
    updateScore();

    startBtn.textContent = "RESTART";
    typingFocusOff();

    lastTime = 0;
    requestAnimationFrame(update);
}

function gameOver() {
    gameRunning = false;
    alert("게임 종료!");
}

function typingFocusOff() {
    document.body.focus();
}

document.addEventListener("keydown", (e) => {
    if (!gameRunning || !current) return;

    if (e.key === "ArrowLeft") {
        movePiece(-1);
    } else if (e.key === "ArrowRight") {
        movePiece(1);
    } else if (e.key === "ArrowDown") {
        dropPiece();
    } else if (e.key === "ArrowUp") {
        rotatePiece();
    } else if (e.code === "Space") {
        e.preventDefault();
        hardDrop();
    } else if (e.key.toLowerCase() === "c") {
        holdCurrentPiece();
    }

    drawBoard();
    drawNext();
    drawHold();
});

startBtn.addEventListener("click", startGame);

createBoard();
drawBoard();
drawNext();
drawHold();
updateScore();