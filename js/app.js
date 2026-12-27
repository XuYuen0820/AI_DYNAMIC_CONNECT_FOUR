(() => {
"use strict";
const Engine=window.DynamicConnectFour;
const $=id=>document.getElementById(id);

let state;
let busy=false;
let settings={mode:"pvai",algorithm:"alphabeta",depth:4};
const settingValue=name=>settings[name];
const isPvAI=()=>settings.mode==="pvai";

function startGame() {
  state=Engine.createInitialState();
  $("aiDecision").textContent="Not started";
  $("aiScore").textContent="—";
  $("visitedNodes").textContent="0";
  $("message").textContent="Red goes first. Choose a column.";
  render();
}
function render() {
  const C=Engine.constants;
  const boardEl=$("board");
  boardEl.innerHTML="";
  const legal=Engine.getLegalMoves(state);
  const legalCols=new Set(legal.map(m=>m.col));
  const winningPlayer=state.gameStatus===C.RED_WINS?"R":
    state.gameStatus===C.YELLOW_WINS?"Y":null;
  const winningCells=winningPlayer
    ? Engine.getWinningCells(state.board,winningPlayer)
    : new Set();

  for(let r=0;r<C.ROWS;r++) for(let c=0;c<C.COLS;c++) {
    const cell=document.createElement("div");
    cell.className="cell";
    const humanCanMove = !busy && state.gameStatus===C.PLAYING &&
      !(isPvAI() && state.currentPlayer!=="R") &&
      legalCols.has(c);
    cell.setAttribute("role","button");
    cell.setAttribute("tabindex", humanCanMove ? "0" : "-1");
    cell.setAttribute("aria-label", `Column ${c+1}${humanCanMove ? ", choose this column" : ", unavailable"}`);
    if(humanCanMove) cell.classList.add("selectable");
    cell.addEventListener("click",()=>humanMove(c));
    cell.addEventListener("keydown",event=>{
      if(humanCanMove && (event.key==="Enter" || event.key===" ")) {
        event.preventDefault();
        humanMove(c);
      }
    });
    if(Engine.getLandingRow(state,c)!==-1 && c===state.bonusColumn)
      cell.classList.add("bonus-target");
    if(state.blockedCells.some(x=>x.row===r&&x.col===c)) {
      cell.classList.add("blocked");
      cell.setAttribute("aria-label",`Blocked cell row ${r+1}, column ${c+1}`);
    } else if(state.board[r][c]) {
      const disc=document.createElement("span");
      const isWinning=winningCells.has(`${r},${c}`);
      disc.className=`disc ${state.board[r][c]==="R"?"red":"yellow"}${isWinning?" winning-disc":""}`;
      cell.appendChild(disc);
      cell.setAttribute("aria-label",`${state.board[r][c]==="R"?"Red":"Yellow"} disc${isWinning?", part of the winning four":""}`);
      if(isWinning) cell.classList.add("winning-cell");
    } else {
      cell.setAttribute("aria-label",`Empty row ${r+1}, column ${c+1}`);
    }
    boardEl.appendChild(cell);
  }

  $("bonusLabel").textContent=`Bonus Column: ${state.bonusColumn+1}`;
  $("turnDisc").className=`disc ${state.currentPlayer==="R"?"red":"yellow"}`;
  $("turnText").textContent=state.gameStatus===C.PLAYING
    ? `${state.currentPlayer==="R"?"Red":"Yellow"}'s turn`
    : "Game finished";
  $("phaseText").textContent=state.turnPhase===C.BONUS?"Bonus action":"Normal action";
  const status=Engine.getStatus(state);
  $("gameStatus").textContent=status===C.PLAYING?"Game in progress":
    status===C.DRAW?"Draw":status==="RED_WINS"?"Red wins":"Yellow wins";
  $("gameStatus").style.background=status===C.PLAYING?"#edf3ff":"#e8f7ed";
  $("gameStatus").style.color=status===C.PLAYING?"#2457c5":"#217344";

  if(status!==C.PLAYING) {
    $("message").textContent=status===C.DRAW?"No legal moves remain. The game is a draw.":`${status==="RED_WINS"?"Red":"Yellow"} connected four! The winning four are highlighted.`;
  }
}

function humanMove(col) {
  if(busy || state.gameStatus!==Engine.constants.PLAYING) return;
  if(isPvAI() && !window.DCF_PVAI.isHumanTurn(state)) return;
  const move=Engine.getLegalMoves(state).find(m=>m.col===col);
  if(!move) return;
  try {
    state=isPvAI()
      ? window.DCF_PVAI.applyHumanMove(state,move,Engine)
      : window.DCF_PVP.applyHumanMove(state,move,Engine);
    render();
    if(state.gameStatus===Engine.constants.PLAYING &&
       isPvAI() &&
       state.currentPlayer==="Y") {
      window.setTimeout(runAI,120);
    }
  } catch(err) {
    $("message").textContent=err.message;
  }
}

function runAI() {
  if(state.gameStatus!==Engine.constants.PLAYING || state.currentPlayer!=="Y") return;
  busy=true;
  render();
  $("message").textContent="AI is thinking…";
  // Run the search after yielding to the browser so the thinking message can render.
  window.setTimeout(()=>{
    try {
      const algorithm=settingValue("algorithm");
      const depth=Number(settingValue("depth"));
      const result=window.DCF_PVAI.chooseMove(state,Engine,algorithm,depth);
      $("aiDecision").textContent=result.move?`Column ${result.move.col+1}`:"No move";
      $("aiScore").textContent=String(result.score);
      $("visitedNodes").textContent=result.visitedNodes.toLocaleString();
      $("usedAlgorithm").textContent=algorithm==="minimax"?"Minimax":"Alpha-Beta";
      if(result.move) state=Engine.applyMove(state,result.move);
      $("message").textContent=result.move
        ? `AI selected column ${result.move.col+1}.`
        : "AI has no legal move.";
    } catch(err) {
      $("message").textContent=`AI error: ${err.message}`;
      console.error(err);
    } finally {
      busy=false;
      render();

      // If the AI landed in the Bonus Column, applyMove keeps Yellow
      // as the current player and changes turnPhase to BONUS. Run the AI
      // again so it can make its mandatory extra placement before Red acts.
      if(state.gameStatus===Engine.constants.PLAYING &&
         isPvAI() &&
         state.currentPlayer==="Y") {
        window.setTimeout(runAI,120);
      }
    }
  },30);
}

$("restartBtn").addEventListener("click",startGame);
document.querySelectorAll("[data-setting]").forEach(button=>{
  button.addEventListener("click",()=>{
    const name=button.dataset.setting;
    const value=button.dataset.value;
    settings[name]=name==="depth"?Number(value):value;
    document.querySelectorAll(`[data-setting="${name}"]`).forEach(option=>{
      const selected=option===button;
      option.classList.toggle("active",selected);
      option.setAttribute("aria-pressed",String(selected));
    });
    if(name==="mode") startGame();
    if(name==="algorithm") $("usedAlgorithm").textContent=value==="minimax"?"Minimax":"Alpha-Beta";
  });
});
startGame();
})();