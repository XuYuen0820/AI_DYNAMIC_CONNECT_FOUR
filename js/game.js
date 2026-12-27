/* Dynamic Connect Four: rules engine and search algorithms */
(() => {
"use strict";

const ROWS = 6, COLS = 7;
const EMPTY = null, RED = "R", YELLOW = "Y";
const NORMAL = "NORMAL", BONUS = "BONUS";
const PLAYING = "PLAYING", RED_WINS = "RED_WINS",
      YELLOW_WINS = "YELLOW_WINS", DRAW = "DRAW";
const WIN_SCORE = 100000;

const clone = s => ({
  board: s.board.map(row => [...row]),
  blockedCells: s.blockedCells.map(x => ({...x})),
  bonusColumn: s.bonusColumn,
  currentPlayer: s.currentPlayer,
  turnPhase: s.turnPhase,
  gameStatus: s.gameStatus
});
const other = p => p === YELLOW ? RED : YELLOW;
const blockedAt = (s,r,c) => s.blockedCells.some(x => x.row===r && x.col===c);

function shuffle(a) {
  for (let i=a.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}

function createInitialState() {
  const cols=shuffle([0,1,2,3,4,5,6]);
  const blockedCells=cols.slice(0,3).map(col=>({
    col, row:Math.floor(Math.random()*ROWS)
  }));
  return {
    board:Array.from({length:ROWS},()=>Array(COLS).fill(EMPTY)),
    blockedCells,
    bonusColumn:Math.floor(Math.random()*COLS),
    currentPlayer:RED,
    turnPhase:NORMAL,
    gameStatus:PLAYING
  };
}

/* Gravity: fill below the blocked cell from bottom upwards.
   Only after the lower segment is full, fill above it. */
function getLandingRow(s,col) {
  if (!Number.isInteger(col) || col<0 || col>=COLS) return -1;
  const block=s.blockedCells.find(x=>x.col===col);
  if (!block) {
    for(let r=ROWS-1;r>=0;r--) if(s.board[r][col]===EMPTY) return r;
    return -1;
  }
  for(let r=ROWS-1;r>block.row;r--)
    if(s.board[r][col]===EMPTY) return r;
  for(let r=block.row-1;r>=0;r--)
    if(s.board[r][col]===EMPTY) return r;
  return -1;
}
function getLegalMoves(s) {
  const moves=[];
  for(let c=0;c<COLS;c++) {
    const r=getLandingRow(s,c);
    if(r!==-1) moves.push({row:r,col:c});
  }
  return moves;
}

function getWinningCells(board,player) {
  const dirs=[[0,1],[1,0],[1,1],[1,-1]];
  const winning=new Set();
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) {
    if(board[r][c]!==player) continue;
    for(const [dr,dc] of dirs) {
      const cells=[[r,c]];
      let ok=true;
      for(let k=1;k<4;k++) {
        const rr=r+dr*k,cc=c+dc*k;
        if(rr<0||rr>=ROWS||cc<0||cc>=COLS||board[rr][cc]!==player) {
          ok=false; break;
        }
        cells.push([rr,cc]);
      }
      if(ok) for(const [rr,cc] of cells) winning.add(`${rr},${cc}`);
    }
  }
  return winning;
}

function hasFour(board,player) {
  return getWinningCells(board,player).size>0;
}

function getStatus(s) {
  if(hasFour(s.board,YELLOW)) return YELLOW_WINS;
  if(hasFour(s.board,RED)) return RED_WINS;
  // Both players share the same board geometry and legal columns.
  if(getLegalMoves(s).length===0) return DRAW;
  return PLAYING;
}

/* Resolve a forced pass. A pending bonus with no legal move is skipped.
   Passes do not consume search depth. */
function normalize(s) {
  if(hasFour(s.board,YELLOW)) { s.gameStatus=YELLOW_WINS; return s; }
  if(hasFour(s.board,RED)) { s.gameStatus=RED_WINS; return s; }

  if(getLegalMoves(s).length===0) {
    s.gameStatus=DRAW;
    return s;
  }
  s.gameStatus=PLAYING;
  return s;
}

function applyMove(s,move) {
  if(s.gameStatus!==PLAYING) throw new Error("The game has ended.");
  const landing=getLandingRow(s,move.col);
  if(landing===-1 || landing!==move.row)
    throw new Error("Illegal move.");

  const n=clone(s), player=n.currentPlayer;
  n.board[move.row][move.col]=player;

  if(hasFour(n.board,player)) {
    n.gameStatus=player===YELLOW?YELLOW_WINS:RED_WINS;
    return n;
  }

  if(n.turnPhase===BONUS) {
    n.currentPlayer=other(player);
    n.turnPhase=NORMAL;
  } else if(move.col===n.bonusColumn) {
    n.currentPlayer=player;
    n.turnPhase=BONUS;
  } else {
    n.currentPlayer=other(player);
    n.turnPhase=NORMAL;
  }
  return normalize(n);
}

function terminalScore(s,depth) {
  if(s.gameStatus===YELLOW_WINS) return WIN_SCORE-depth;
  if(s.gameStatus===RED_WINS) return -WIN_SCORE+depth;
  if(s.gameStatus===DRAW) return 0;
  return null;
}

/* Score all four-cell windows. Windows containing a Blocked Cell
   are excluded. Empty-cell reachability is treated as potential,
   not as a guaranteed immediate winning threat. */
function evaluatePatterns(s) {
  let total=0;
  const dirs=[[0,1],[1,0],[1,1],[1,-1]];
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) for(const [dr,dc] of dirs) {
    const cells=[];
    for(let k=0;k<4;k++) {
      const rr=r+dr*k,cc=c+dc*k;
      if(rr<0||rr>=ROWS||cc<0||cc>=COLS) break;
      cells.push([rr,cc]);
    }
    if(cells.length!==4 || cells.some(([rr,cc])=>blockedAt(s,rr,cc))) continue;
    const vals=cells.map(([rr,cc])=>s.board[rr][cc]);
    const y=vals.filter(v=>v===YELLOW).length;
    const red=vals.filter(v=>v===RED).length;
    const empty=vals.filter(v=>v===EMPTY).length;
    if(y&&red) continue;
    if(y===3&&empty===1) total+=100;
    else if(y===2&&empty===2) total+=10;
    else if(y===1&&empty===3) total+=1;
    else if(red===3&&empty===1) total-=120;
    else if(red===2&&empty===2) total-=10;
    else if(red===1&&empty===3) total-=1;
  }
  return total;
}
function evaluateCenter(s) {
  const weights=[1,2,3,4,3,2,1];
  let score=0;
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) {
    if(s.board[r][c]===YELLOW) score+=weights[c];
    else if(s.board[r][c]===RED) score-=weights[c];
  }
  return score;
}
function evaluateBonus(s) {
  if(getLandingRow(s,s.bonusColumn)===-1) return 0;
  if(s.turnPhase===BONUS) return s.currentPlayer===YELLOW?25:-25;
  return s.currentPlayer===YELLOW?15:-15;
}
function evaluateState(s) {
  const status=getStatus(s);
  if(status!==PLAYING) return terminalScore({...s,gameStatus:status},0);
  return evaluatePatterns(s)+evaluateCenter(s)+evaluateBonus(s);
}

function immediateWins(s,player) {
  const found=[];
  for(const m of getLegalMoves(s)) {
    const b=s.board.map(row=>[...row]);
    b[m.row][m.col]=player;
    if(hasFour(b,player)) found.push(m.col);
  }
  return found;
}
function orderMoves(s,moves) {
  const player=s.currentPlayer, enemy=other(player);
  const threats=immediateWins(s,enemy);
  return moves.map(move=>{
    const child=applyMove(s,move);
    const win=child.gameStatus===(player===YELLOW?YELLOW_WINS:RED_WINS);
    const after=immediateWins(child,enemy);
    const block=threats.length>0 && after.length<threats.length;
    const bonus=s.turnPhase===NORMAL && move.col===s.bonusColumn;
    return {move,win,block,bonus,center:Math.abs(3-move.col)};
  }).sort((a,b)=>
    Number(b.win)-Number(a.win) ||
    Number(b.block)-Number(a.block) ||
    Number(b.bonus)-Number(a.bonus) ||
    a.center-b.center ||
    a.move.col-b.move.col
  ).map(x=>x.move);
}

function minimax(s,depth,maxDepth,stats) {
  stats.visitedNodes++;
  const status=getStatus(s);
  if(status!==PLAYING) return terminalScore({...s,gameStatus:status},depth);

  const moves=getLegalMoves(s);
  if(moves.length===0) {
    const passed=clone(s);
    passed.currentPlayer=other(s.currentPlayer);
    passed.turnPhase=NORMAL;
    normalize(passed);
    return minimax(passed,depth,maxDepth,stats);
  }
  if(depth>=maxDepth && s.turnPhase!==BONUS) return evaluateState(s);

  let best=s.currentPlayer===YELLOW?-Infinity:Infinity;
  for(const move of orderMoves(s,moves)) {
    const value=minimax(applyMove(s,move),depth+1,maxDepth,stats);
    best=s.currentPlayer===YELLOW?Math.max(best,value):Math.min(best,value);
  }
  return best;
}

function alphaBeta(s,depth,maxDepth,alpha,beta,stats) {
  stats.visitedNodes++;
  const status=getStatus(s);
  if(status!==PLAYING) return terminalScore({...s,gameStatus:status},depth);

  const moves=getLegalMoves(s);
  if(moves.length===0) {
    const passed=clone(s);
    passed.currentPlayer=other(s.currentPlayer);
    passed.turnPhase=NORMAL;
    normalize(passed);
    return alphaBeta(passed,depth,maxDepth,alpha,beta,stats);
  }
  if(depth>=maxDepth && s.turnPhase!==BONUS) return evaluateState(s);

  const isMax=s.currentPlayer===YELLOW;
  let best=isMax?-Infinity:Infinity;
  for(const move of orderMoves(s,moves)) {
    const value=alphaBeta(applyMove(s,move),depth+1,maxDepth,alpha,beta,stats);
    if(isMax) {
      best=Math.max(best,value);
      alpha=Math.max(alpha,best);
    } else {
      best=Math.min(best,value);
      beta=Math.min(beta,best);
    }
    if(alpha>=beta) break;
  }
  return best;
}

function findBestMove(root,algorithm="alphabeta",maxDepth=4) {
  const s=clone(root);
  const stats={visitedNodes:1};
  const status=getStatus(s);
  if(status!==PLAYING) return {move:null,score:terminalScore({...s,gameStatus:status},0),visitedNodes:1,rootScores:[]};
  if(s.currentPlayer!==YELLOW) throw new Error("AI is configured as Yellow.");
  const moves=orderMoves(s,getLegalMoves(s));
  if(!moves.length) return {move:null,score:null,visitedNodes:1,rootScores:[]};

  let bestMove=null,bestScore=-Infinity;
  const rootScores=[];
  for(const move of moves) {
    const child=applyMove(s,move);
    // Full window per root child gives exact scores and safe global tie resolution.
    const score=algorithm==="minimax"
      ? minimax(child,1,maxDepth,stats)
      : alphaBeta(child,1,maxDepth,-Infinity,Infinity,stats);
    rootScores.push({column:move.col+1,score});
    if(score>bestScore || (score===bestScore && (!bestMove || move.col<bestMove.col))) {
      bestScore=score; bestMove=move;
    }
  }
  return {move:bestMove,score:bestScore,visitedNodes:stats.visitedNodes,rootScores};
}

window.DynamicConnectFour={
  createInitialState,clone,getLandingRow,getLegalMoves,applyMove,
  getStatus,hasFour,getWinningCells,evaluateState,minimax,alphaBeta,findBestMove,
  constants:{ROWS,COLS,RED,YELLOW,NORMAL,BONUS,PLAYING,RED_WINS,YELLOW_WINS,DRAW}
};
})();