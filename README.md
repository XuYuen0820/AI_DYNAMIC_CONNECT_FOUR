# Dynamic Connect Four

A browser-based Connect Four variant featuring a randomly selected Bonus Column, three Blocked Cells, special gravity, and an AI opponent using Minimax or Alpha-Beta Pruning.

## Requirements

- A modern web browser (Chrome, Edge, Firefox, or Safari).
- No installation, server, or external library is required.

## How to run

1. Download and extract the ZIP file.
2. Open `index.html` in a web browser.
3. Choose the game mode, AI algorithm, and search depth using the setting buttons.
4. Press **New Game** to generate a new board layout.

## Game rules

- Board size: 6 rows × 7 columns.
- Red always moves first.
- Connect four discs horizontally, vertically, or diagonally to win.
- Each new game generates one Bonus Column and three Blocked Cells in three different columns.
- A normal move in the Bonus Column grants the same player one extra action.
- A Bonus Action cannot trigger another Bonus Action.
- Discs fill the empty cells below a Blocked Cell from bottom to top first. Once that lower section is full, discs fill above the Blocked Cell.
- If a player has no legal move, their turn is skipped. If neither player has a legal move, the game is a draw.
- A win is checked immediately after each placement, before awarding a bonus action.

## AI configuration

- AI player: Yellow (MAX).
- Opponent: Red (MIN).
- Search depth: 4 placements by default.
- Algorithms: Minimax and Alpha-Beta Pruning.
- Move ordering: immediate win, block opponent immediate win, Bonus Column, center-first, then lowest column index.
- Evaluation perspective: Yellow.
- Terminal scores: Yellow win = `100000 - depth`; Red win = `-100000 + depth`; draw = `0`.
- Search depth is a minimum horizon: if the final placement grants a pending Bonus Action, the AI completes that action before heuristic evaluation.
- Passes do not increase depth.

## Project structure

```text
DynamicConnectFour/
├── index.html
├── test.html
├── README.md
├── css/
│   └── styles.css
└── js/
    ├── game.js
    ├── app.js
    ├── pvp.js
    ├── test.js
    └── pvai.js
```

## Notes and limitations

- The heuristic pattern score currently treats empty cells in four-cell windows as potential opportunities; it does not fully prove that each empty cell is immediately reachable under the special gravity rules.
- Move ordering is a search-ordering heuristic. It does not change the legal move set.
- The node count records states entered by the search, including the root and evaluated states, but not branches skipped by Alpha-Beta pruning.
- For a formal assignment submission, test both algorithms on identical fixed states, with identical depth and move ordering. Record observed scores and visited-node counts rather than copying example values.


## Mode-specific code

- `pvp.js` contains the Player vs Player move handling.
- `pvai.js` contains the Player vs AI turn checks and AI move selection.
- `app.js` manages the shared interface, settings buttons, rendering, and game lifecycle.
- `game.js` contains the shared game rules and search algorithms.

## Links

- **GitHub Repository:** `https://github.com/XuYuen0820/AI_DYNAMIC_CONNECT_FOUR`
- **Live GitHub Pages:** `https://xuyuen0820.github.io/AI_DYNAMIC_CONNECT_FOUR/`
- **Source ZIP:** Available on the repository via **Code → Download ZIP**

## Team Contributions

- **Rules Designer (LIEW SHAN NENG):** Designed the Bonus Column, Blocked Cells, and special gravity rules; documented edge cases, paper rounds, and the final game rules summary in `README.md`.
- **Search Engineer (EII ZHI HUI):** Documented and traced the Minimax and Alpha-Beta Pruning logic in `game.js` (state representation, terminal scores, move ordering, and cutoff depth) and prepared the worked MAX/MIN search tree with pruning marked (`α ≥ β`).
- **GUI Developer (WONG JIA KAI):** Built the core playable game (`index.html`, `css/styles.css`, `js/game.js`, `js/app.js`, `js/pvp.js`, and `js/pvai.js`) with keyboard accessibility, responsive layout, and live search feedback.
- **Tester & Release Lead (AW XU YUEN):** Created `js/test.js` and `tests.html`, ran automated Minimax vs. Alpha-Beta comparisons, published the repository to GitHub, and configured GitHub Pages deployment.
- **QA & Documentation Lead (CHOONG SIN QI):** Completed the manual test table (gameplay, restart, illegal inputs, and mobile layout), verified the live GitHub Pages site in an incognito window, and validated the downloaded Source ZIP offline.

## Verification & Testing

1. **Engine Tests:** Open `tests.html`, open Browser DevTools (`F12` → Console), and verify legal moves, illegal move rejection, terminal detection, and matching scores between Minimax and Alpha-Beta.
2. **Published Site Check:** Opened the live GitHub Pages URL in a private/incognito browser window and completed a full round.
3. **Offline ZIP Check:** Downloaded the repo via **Code → Download ZIP**, extracted it, opened `index.html` directly from the extracted folder, and confirmed gameplay, restart, and settings work offline.
