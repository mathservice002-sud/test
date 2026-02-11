// ===== Game State =====
let board = [];
let marked = [];
let calledNumbers = [];
let availableNumbers = [];
let bingoCount = 0;
let completedLineSet = new Set();
let autoInterval = null;
let gameWon = false;

// ===== Initialize Game =====
function initGame() {
    board = generateBoard();
    marked = Array.from({ length: 5 }, () => Array(5).fill(false));
    marked[2][2] = true; // Free space
    calledNumbers = [];
    availableNumbers = Array.from({ length: 75 }, (_, i) => i + 1);
    bingoCount = 0;
    completedLineSet = new Set();
    gameWon = false;
    stopAuto();
    renderBoard();
    renderCalledNumbers();
    updateStats();
}

// ===== Generate Bingo Board =====
function generateBoard() {
    const ranges = [
        [1, 15],   // B
        [16, 30],  // I
        [31, 45],  // N
        [46, 60],  // G
        [61, 75],  // O
    ];

    const newBoard = [];
    for (let row = 0; row < 5; row++) {
        newBoard.push([]);
    }

    for (let col = 0; col < 5; col++) {
        const [min, max] = ranges[col];
        const pool = [];
        for (let n = min; n <= max; n++) pool.push(n);
        shuffle(pool);
        for (let row = 0; row < 5; row++) {
            newBoard[row][col] = pool[row];
        }
    }

    newBoard[2][2] = 'FREE'; // Center free space
    return newBoard;
}

// ===== Shuffle Array =====
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

// ===== Render Board =====
function renderBoard() {
    const grid = document.getElementById('bingoGrid');
    grid.innerHTML = '';

    for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
            const cell = document.createElement('div');
            cell.className = 'bingo-cell';
            cell.id = `cell-${row}-${col}`;

            if (board[row][col] === 'FREE') {
                cell.textContent = 'FREE';
                cell.classList.add('free', 'marked');
            } else {
                cell.textContent = board[row][col];
                cell.addEventListener('click', () => toggleCell(row, col));
            }

            if (marked[row][col] && board[row][col] !== 'FREE') {
                cell.classList.add('marked', `col-${col}`);
            }

            // Highlight called numbers
            if (calledNumbers.includes(board[row][col]) && !marked[row][col]) {
                cell.classList.add('called');
            }

            grid.appendChild(cell);
        }
    }
}

// ===== Toggle Cell =====
function toggleCell(row, col) {
    if (board[row][col] === 'FREE') return;
    
    const num = board[row][col];
    
    // Only allow marking if the number has been called
    if (!calledNumbers.includes(num) && !marked[row][col]) {
        // Show a subtle shake animation
        const cell = document.getElementById(`cell-${row}-${col}`);
        cell.style.animation = 'none';
        cell.offsetHeight; // Trigger reflow
        cell.style.animation = 'shake 0.4s ease';
        setTimeout(() => cell.style.animation = '', 400);
        return;
    }

    marked[row][col] = !marked[row][col];
    
    const cell = document.getElementById(`cell-${row}-${col}`);
    if (marked[row][col]) {
        cell.classList.add('marked', `col-${col}`);
        cell.classList.remove('called');
    } else {
        cell.classList.remove('marked', `col-${col}`, 'bingo-line');
        if (calledNumbers.includes(num)) {
            cell.classList.add('called');
        }
    }

    checkBingo();
    updateStats();
}

// ===== Draw Number =====
function drawNumber() {
    if (availableNumbers.length === 0) return;

    const idx = Math.floor(Math.random() * availableNumbers.length);
    const num = availableNumbers.splice(idx, 1)[0];
    calledNumbers.push(num);

    // Animate current number display
    const currentEl = document.getElementById('currentNumber');
    currentEl.textContent = num;
    currentEl.classList.remove('animated');
    void currentEl.offsetHeight;
    currentEl.classList.add('animated');

    // Update called numbers display
    renderCalledNumbers();

    // Highlight matching cells on board
    for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
            if (board[row][col] === num) {
                const cell = document.getElementById(`cell-${row}-${col}`);
                if (!marked[row][col]) {
                    cell.classList.add('called');
                }
            }
        }
    }

    updateStats();
}

// ===== Render Called Numbers =====
function renderCalledNumbers() {
    const container = document.getElementById('calledNumbers');
    container.innerHTML = '';

    // Show most recent first
    const reversed = [...calledNumbers].reverse();
    reversed.forEach(num => {
        const el = document.createElement('div');
        el.className = `called-num ${getColumnClass(num)}`;
        el.textContent = num;
        container.appendChild(el);
    });

    document.getElementById('calledCount').textContent = calledNumbers.length;
}

// ===== Get Column Class for Number =====
function getColumnClass(num) {
    if (num <= 15) return 'col-b';
    if (num <= 30) return 'col-i';
    if (num <= 45) return 'col-n';
    if (num <= 60) return 'col-g';
    return 'col-o';
}

// ===== Check Bingo =====
function checkBingo() {
    let newBingoCount = 0;
    const lineNames = [];
    const bingoCells = new Set();

    // Check rows
    for (let row = 0; row < 5; row++) {
        if (marked[row].every(v => v)) {
            newBingoCount++;
            lineNames.push(`가로 ${row + 1}줄`);
            for (let col = 0; col < 5; col++) bingoCells.add(`${row}-${col}`);
        }
    }

    // Check columns
    for (let col = 0; col < 5; col++) {
        let complete = true;
        for (let row = 0; row < 5; row++) {
            if (!marked[row][col]) { complete = false; break; }
        }
        if (complete) {
            newBingoCount++;
            lineNames.push(`세로 ${col + 1}줄`);
            for (let row = 0; row < 5; row++) bingoCells.add(`${row}-${col}`);
        }
    }

    // Check diagonal (top-left to bottom-right)
    let diag1 = true;
    for (let i = 0; i < 5; i++) {
        if (!marked[i][i]) { diag1 = false; break; }
    }
    if (diag1) {
        newBingoCount++;
        lineNames.push('대각선 ↘');
        for (let i = 0; i < 5; i++) bingoCells.add(`${i}-${i}`);
    }

    // Check diagonal (top-right to bottom-left)
    let diag2 = true;
    for (let i = 0; i < 5; i++) {
        if (!marked[i][4 - i]) { diag2 = false; break; }
    }
    if (diag2) {
        newBingoCount++;
        lineNames.push('대각선 ↙');
        for (let i = 0; i < 5; i++) bingoCells.add(`${i}-${4 - i}`);
    }

    bingoCount = newBingoCount;

    // Highlight bingo line cells
    for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
            const cell = document.getElementById(`cell-${row}-${col}`);
            if (bingoCells.has(`${row}-${col}`)) {
                cell.classList.add('bingo-line');
            } else {
                cell.classList.remove('bingo-line');
            }
        }
    }

    // Update completed lines display
    const linesContainer = document.getElementById('completedLines');
    if (lineNames.length > 0) {
        linesContainer.innerHTML = lineNames.map(name => 
            `<span class="line-badge">✅ ${name}</span>`
        ).join('');
    } else {
        linesContainer.innerHTML = '<p class="no-lines">아직 완성된 라인이 없습니다</p>';
    }

    document.getElementById('bingoCount').textContent = bingoCount;
    document.getElementById('bingoLines').textContent = bingoCount;

    // Update progress
    const progress = Math.min((bingoCount / 5) * 100, 100);
    document.getElementById('progressBar').style.width = progress + '%';
    document.getElementById('progressText').textContent = Math.round(progress) + '%';

    // Check win condition
    if (bingoCount >= 5 && !gameWon) {
        gameWon = true;
        stopAuto();
        setTimeout(() => showWinModal(), 500);
    }
}

// ===== Update Stats =====
function updateStats() {
    let markedCountVal = 0;
    for (let row = 0; row < 5; row++) {
        for (let col = 0; col < 5; col++) {
            if (marked[row][col]) markedCountVal++;
        }
    }

    document.getElementById('markedCount').textContent = markedCountVal;
    document.getElementById('remainCount').textContent = 25 - markedCountVal;
    document.getElementById('totalDrawn').textContent = calledNumbers.length;
}

// ===== Auto Draw =====
function toggleAuto() {
    const btn = document.getElementById('autoBtn');
    if (autoInterval) {
        stopAuto();
    } else {
        btn.classList.add('active');
        btn.querySelector('.btn-text').textContent = '자동 중지';
        btn.querySelector('.btn-icon').textContent = '⏹️';
        autoInterval = setInterval(() => {
            if (availableNumbers.length === 0) {
                stopAuto();
                return;
            }
            drawNumber();
        }, 2000);
    }
}

function stopAuto() {
    if (autoInterval) {
        clearInterval(autoInterval);
        autoInterval = null;
    }
    const btn = document.getElementById('autoBtn');
    btn.classList.remove('active');
    btn.querySelector('.btn-text').textContent = '자동 추첨';
    btn.querySelector('.btn-icon').textContent = '⚡';
}

// ===== Win Modal =====
function showWinModal() {
    document.getElementById('modalDrawCount').textContent = calledNumbers.length;
    let mc = 0;
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (marked[r][c]) mc++;
    document.getElementById('modalMarkCount').textContent = mc;
    document.getElementById('winModal').style.display = 'flex';
    launchConfetti();
}

function closeModal() {
    document.getElementById('winModal').style.display = 'none';
    const canvas = document.getElementById('confettiCanvas');
    if (canvas) canvas.remove();
}

// ===== Confetti Effect =====
function launchConfetti() {
    const canvas = document.createElement('canvas');
    canvas.id = 'confettiCanvas';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const confettiPieces = [];
    const colors = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe', '#f5af19', '#38ef7d', '#ec4899', '#10b981'];

    for (let i = 0; i < 200; i++) {
        confettiPieces.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            w: Math.random() * 10 + 5,
            h: Math.random() * 6 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            speed: Math.random() * 3 + 2,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.2,
            drift: (Math.random() - 0.5) * 2,
        });
    }

    let frame = 0;
    function animateConfetti() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let active = false;

        confettiPieces.forEach(piece => {
            piece.y += piece.speed;
            piece.x += piece.drift;
            piece.angle += piece.spin;

            if (piece.y < canvas.height + 20) active = true;

            ctx.save();
            ctx.translate(piece.x, piece.y);
            ctx.rotate(piece.angle);
            ctx.fillStyle = piece.color;
            ctx.globalAlpha = Math.max(0, 1 - piece.y / canvas.height);
            ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
            ctx.restore();
        });

        frame++;
        if (active && frame < 300) {
            requestAnimationFrame(animateConfetti);
        } else {
            const c = document.getElementById('confettiCanvas');
            if (c) c.remove();
        }
    }

    animateConfetti();
}

// ===== Reset Game =====
function resetGame() {
    stopAuto();
    initGame();
}

// ===== Add shake keyframe dynamically =====
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        20% { transform: translateX(-6px); }
        40% { transform: translateX(6px); }
        60% { transform: translateX(-4px); }
        80% { transform: translateX(4px); }
    }
`;
document.head.appendChild(style);

// ===== Start Game =====
initGame();
