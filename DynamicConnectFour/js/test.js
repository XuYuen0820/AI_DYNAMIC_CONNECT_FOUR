(() => {
  "use strict";
  const E = window.DynamicConnectFour;
  const C = E.constants;

  function makeState({ board, blockedCells = [], bonusColumn = 3, currentPlayer = C.YELLOW, turnPhase = C.NORMAL } = {}) {
    const emptyBoard = Array.from({ length: C.ROWS }, () => Array(C.COLS).fill(null));
    const s = {
      board: board ? board.map(r => [...r]) : emptyBoard,
      blockedCells: blockedCells.map(x => ({ ...x })),
      bonusColumn,
      currentPlayer,
      turnPhase,
      gameStatus: C.PLAYING
    };
    s.gameStatus = E.getStatus(s);
    return s;
  }

  console.log("=== Dynamic Connect Four Engine Tests ===");

  const s1 = makeState({
    blockedCells: [{ row: 4, col: 2 }],
    bonusColumn: 6,
    currentPlayer: C.RED
  });
  const landing1 = E.getLandingRow(s1, 2); 
  const s1After = E.applyMove(s1, { row: landing1, col: 2 });
  console.log("1. Legal Move (Blocked col 2):", landing1 === 5 && s1After.board[5][2] === C.RED ? "PASS" : "FAIL", `| landed row=${landing1}`);


  let illegalCaught = false;
  try {
    E.applyMove(s1, { row: 3, col: 2 }); 
  } catch (err) {
    illegalCaught = true;
    console.log("2. Illegal Move (wrong row):", "PASS", `| threw: "${err.message}"`);
  }
  if (!illegalCaught) console.log("2. Illegal Move:", "FAIL | did not throw");

  
  const winBoard = Array.from({ length: C.ROWS }, () => Array(C.COLS).fill(null));
  winBoard[5][0] = C.YELLOW;
  winBoard[5][1] = C.YELLOW;
  winBoard[5][2] = C.YELLOW;
  winBoard[5][3] = C.YELLOW;
  const sWin = makeState({ board: winBoard, currentPlayer: C.RED });
  console.log("3. Terminal State (Yellow win):", E.getStatus(sWin) === C.YELLOW_WINS ? "PASS" : "FAIL", `| status=${E.getStatus(sWin)}`);


  const midBoard = Array.from({ length: C.ROWS }, () => Array(C.COLS).fill(null));
  midBoard[5][3] = C.RED;
  midBoard[5][2] = C.YELLOW;
  midBoard[4][3] = C.RED;
  midBoard[4][2] = C.YELLOW;
  const sMid = makeState({
    board: midBoard,
    blockedCells: [{ row: 2, col: 0 }, { row: 3, col: 4 }, { row: 1, col: 6 }],
    bonusColumn: 3,
    currentPlayer: C.YELLOW
  });


  const depth = 4;
  const mm = E.findBestMove(sMid, "minimax", depth);
  const ab = E.findBestMove(sMid, "alphabeta", depth);
  const sameScore = mm.score === ab.score;
  const sameMove = mm.move.col === ab.move.col;
  const fewerNodes = ab.visitedNodes <= mm.visitedNodes;

  console.log("4. Cutoff & Comparison (Depth 4):");
  console.log(`   Minimax    -> col=${mm.move.col + 1}, score=${mm.score}, visitedNodes=${mm.visitedNodes}`);
  console.log(`   Alpha-Beta -> col=${ab.move.col + 1}, score=${ab.score}, visitedNodes=${ab.visitedNodes}`);
  console.log(`   Same score & move: ${sameScore && sameMove ? "PASS" : "FAIL"} | Alpha-Beta <= Minimax nodes: ${fewerNodes ? "PASS" : "FAIL"}`);
})();