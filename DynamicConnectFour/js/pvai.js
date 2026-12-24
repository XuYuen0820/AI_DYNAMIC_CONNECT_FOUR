/* Player vs AI mode: Red is the human, Yellow is the search agent. */
(() => {
  "use strict";
  window.DCF_PVAI = {
    isHumanTurn(state) {
      return state.currentPlayer === "R";
    },
    applyHumanMove(state, move, engine) {
      if (state.currentPlayer !== "R") throw new Error("It is the AI's turn.");
      return engine.applyMove(state, move);
    },
    chooseMove(state, engine, algorithm, depth) {
      if (state.currentPlayer !== "Y") throw new Error("It is not the AI's turn.");
      return engine.findBestMove(state, algorithm, depth);
    }
  };
})();
