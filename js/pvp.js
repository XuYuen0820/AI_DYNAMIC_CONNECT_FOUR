/* Player vs Player mode: both colours are controlled by local players. */
(() => {
  "use strict";
  window.DCF_PVP = {
    applyHumanMove(state, move, engine) {
      return engine.applyMove(state, move);
    }
  };
})();
