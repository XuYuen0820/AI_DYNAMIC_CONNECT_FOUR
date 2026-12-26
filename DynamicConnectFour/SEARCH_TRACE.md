# Dynamic Connect Four — Search Algorithm Notes & Worked Trace

**Role:** Search Engineer  
**Implementation:** `js/game.js`  
**Algorithms:** Depth-Limited Minimax (`n-ply-look-ahead`) and Alpha-Beta Pruning  
**Players:** Yellow (`"Y"`) = **MAX** (AI), Red (`"R"`) = **MIN** (Human)

---

## 1. Algorithm Selection & Theoretical Basis

Dynamic Connect Four is a **deterministic, two-player, zero-sum, perfect-information** game. Once the initial board layout (3 Blocked Cells and 1 Bonus Column) is generated, there is no further randomness and both players have complete visibility of the game state.

Because expanding the full 6×7 game tree to terminal leaves is intractable (search cost grows exponentially with branching factor $B$ and depth $L$: $T = \frac{B(B^L - 1)}{B - 1}$), we use:
- **Depth-Limited Minimax (`n-ply-look-ahead`):** Searches to a fixed depth limit, applies a heuristic evaluation function at the cutoff ply, and propagates values bottom-up (MAX selects the maximum child; MIN selects the minimum child).
- **Alpha-Beta Pruning:** Searches depth-first using two bounds — **`α`** (best score guaranteed for MAX, initialized to `-∞`, never decreases) and **`β`** (best score guaranteed for MIN, initialized to `+∞`, never increases) — and prunes branches whenever **`α ≥ β`**. It guarantees the **exact same optimal score and move** as Minimax while visiting significantly fewer nodes.

*(Note on Heuristic Behavior: Admissibility ($h(n) \le h^*(n)$) and Monotonicity/Consistency apply to single-player A\* shortest-path search. In two-player adversarial games, our heuristic evaluation `evaluateState(s)` and informed move ordering `orderMoves(s, moves)` guide search efficiency and maximize Alpha-Beta cutoffs.)*

---

## 2. State Representation (`js/game.js`)

Each game state is stored as a plain JavaScript object (created by `createInitialState()` and deep-copied via `clone(s)` before applying any move):

| Field | Type | Description |
| :--- | :--- | :--- |
| `board` | `6 × 7` 2D array | Grid of `null` (`EMPTY`), `"R"` (`RED`), or `"Y"` (`YELLOW`). Row `0` is top, Row `5` is bottom. |
| `blockedCells` | 3 `{ col, row }` objects | Blocked cells placed in 3 distinct columns. Discs cannot occupy these cells. |
| `bonusColumn` | `number` (`0`–`6`) | Column index that grants a `BONUS` extra placement when played during a `NORMAL` turn. |
| `currentPlayer` | `"R" \| "Y"` | Active player (`"R"` always moves first). |
| `turnPhase` | `"NORMAL" \| "BONUS"` | `"NORMAL"` for standard turns; `"BONUS"` for the mandatory extra placement after using `bonusColumn`. |
| `gameStatus` | `"PLAYING" \| "RED_WINS" \| "YELLOW_WINS" \| "DRAW"` | Terminal/non-terminal status checked before any cutoff. |

**Key Transition Rules:**
- **Special Gravity (`getLandingRow`):** In columns with a Blocked Cell, discs fill empty cells *below* the Blocked Cell from bottom (`row = 5`) upward first. Only after the lower segment is full do discs land *above* the Blocked Cell (`block.row - 1` upward).
- **Bonus Action (`applyMove`):** A win is checked **immediately after placement**, before awarding a bonus. If a `NORMAL` move in `bonusColumn` does not win, `currentPlayer` remains the same and `turnPhase` becomes `"BONUS"`. A `"BONUS"` move always switches to `other(player)` and resets `turnPhase` to `"NORMAL"` (no chaining).
- **Forced Pass:** If the current player has no legal move, the turn passes without increasing search depth. If neither player has a legal move, `gameStatus = "DRAW"`.

---

## 3. Terminal Scores & Stopping Condition

Terminal states are **always checked first** (`getStatus(s) !== "PLAYING"`) before the depth cutoff, using `terminalScore(s, depth)` (`WIN_SCORE = 100000`):

| Outcome | Formula | Purpose |
| :--- | :--- | :--- |
| **Yellow Wins (MAX)** | `100000 - depth` | Strongly positive; prefers **faster wins** (e.g., win at depth 2 = `99998` beats win at depth 3 = `99997`). |
| **Red Wins (MIN)** | `-100000 + depth` | Strongly negative; **delays losses** as long as possible (e.g., loss at depth 3 = `-99997` is better than loss at depth 2 = `-99998`). |
| **Draw** | `0` | Neutral outcome. |

---

## 4. Cutoff Depth (`n-ply-look-ahead`) & Heuristic Evaluation `E(n)`

- **Default Cutoff Depth:** `maxDepth = 4` placements (configurable in the GUI).
- **Minimum-Horizon Rule:**
  ```js
  if (depth >= maxDepth && s.turnPhase !== BONUS) return evaluateState(s);
  ```
  If the move at `depth = maxDepth` lands in `bonusColumn` and triggers a pending `BONUS` action, the search completes that bonus placement before evaluating so the AI does not evaluate an incomplete turn.
- **Heuristic Evaluation `E(n)` (`evaluateState(s)`, always from MAX / Yellow's perspective):**
  Analogous to the conflict evaluation $E(n) = M(n) - O(n)$:
  $$\text{evaluateState}(s) = \text{evaluatePatterns}(s) + \text{evaluateCenter}(s) + \text{evaluateBonus}(s)$$
  1. **`evaluatePatterns(s)`:** Scans all 4-cell windows (horizontal, vertical, and both diagonals) containing **no blocked cell** and **no mixed colors**:
     - Yellow (MAX): 3 discs + 1 empty = `+100`, 2 discs + 2 empty = `+10`, 1 disc + 3 empty = `+1`
     - Red (MIN): 3 discs + 1 empty = `-120` (defensive bias to prioritize blocking), 2 discs + 2 empty = `-10`, 1 disc + 3 empty = `-1`
  2. **`evaluateCenter(s)`:** Column weights `[1, 2, 3, 4, 3, 2, 1]` for columns `1`–`7` (`+weight` for Yellow, `-weight` for Red).
  3. **`evaluateBonus(s)`:** If `bonusColumn` still has a legal landing row: `±25` when `turnPhase === "BONUS"`, or `±15` when `turnPhase === "NORMAL"` (`+` for Yellow, `-` for Red).

---

## 5. Move Ordering (`orderMoves(s, moves)`)

Before exploring children at any node, legal moves are deterministically sorted in this priority order:

1. **Immediate Win:** Moves that immediately complete 4-in-a-row for `currentPlayer`.
2. **Block Opponent Immediate Win:** Moves that reduce the opponent's count of immediate winning moves (`immediateWins`).
3. **Bonus Column:** Playing `bonusColumn` when `turnPhase === "NORMAL"`.
4. **Center-First:** Smaller distance from the center column (`Math.abs(3 - move.col)` ascending: Col 4 → Col 3/5 → Col 2/6 → Col 1/7).
5. **Deterministic Tie-Breaker:** Lowest column index (`move.col` ascending).

Move ordering does not change the legal move set or the final Minimax value, but exploring strong moves first tightens `α` and `β` earlier and dramatically increases Alpha-Beta pruning.

*(Implementation Note: In `findBestMove()`, each top-level root child is evaluated with a full `(-∞, +∞)` window so the engine can record exact root scores and resolve root ties deterministically by lowest column index; Alpha-Beta pruning operates throughout every subtree via `alphaBeta()`.)*

---

## 6. Worked Alpha-Beta Pruning Traces

**Rules Applied (Depth-First Alpha-Beta Pruning):**
- **Rule 1:** MAX only updates `α` (`α = max(α, v)`).
- **Rule 2:** MIN only updates `β` (`β = min(β, v)`).
- **Rule 3:** While **backtracking**, pass the **node value** to the parent.
- **Rule 4:** While **forwarding**, pass **`α` and `β`** to the child.
- **Pruning Condition:** Prune remaining siblings whenever **`α ≥ β`**.

---

### Game 1: 3-Ply Alpha-Beta Pruning Trace (Leaf Cutoff & Subtree Cutoff)

**Setup:** `n-ply-look-ahead = 3`, showing the top 2 moves ordered by `orderMoves` at each ply (`Col 4` then `Col 3` at root `A`). Includes a terminal Yellow win at depth 3 (`100000 - 3 = 99997`) under node `E`.

```text
                        α = 35, β = +∞
                            ( A )  35                     [ MAX - Depth 0 ]
                           /     \
                   Col 4  /       \  Col 3
                         /         \
       α = -∞, β = 35   /           \   α = 35, β = 15
             ( B ) 35                 ( C ) 15            [ MIN - Depth 1 ]
             /    \                   /    \ (/)
            /      \                 /      \
  α=35,β=+∞/        \α=99997,β=35   /        \
     ( D ) 35      ( E ) 99997   ( F ) 15   ( G )         [ MAX - Depth 2 ]
      /   \         /   \ (/)     /   \     /   \ (//)
     /     \       /     \       /     \   /     \
   [20]   [35] [99997]  [40]  [-10]  [15] [80]  [45]      [ Leaf - Depth 3 ]
   eval   eval Y_WINS  PRUNED  eval  eval  PRUNED SUBTREE
             (100000-3)
```

**Step-by-Step Backup & Pruning:**
1. **Start at `A` (MAX):** `α = -∞, β = +∞`. Forward `(-∞, +∞)` to `B` and `D` (Rule 4).
2. **At `D` (MAX):** Evaluates `20` and `35` → updates `α = 35` (Rule 1). **Value of `D` = `35`**.
3. **Backtrack `D → B` (Rule 3):** `B` (MIN) updates `β = min(+∞, 35) = 35` (Rule 2). Forward `(-∞, 35)` to `E` (Rule 4).
4. **At `E` (MAX):** First leaf is `99997` (`YELLOW_WINS = 100000 - 3`). Rule 1 sets `α = 99997`, while `β = 35`.
   - **Cutoff 1:** **`α ≥ β` (`99997 ≥ 35`) is TRUE** → **PRUNE leaf `[40]`**.
5. **Backtrack `E → B → A` (Rule 3):** `B` takes `min(35, 99997) = 35`; `A` updates `α = max(-∞, 35) = 35` (Rule 1).
6. **Forward `A → C → F` (Rule 4):** Pass `(α = 35, β = +∞)` to `C` and `F`.
7. **At `F` (MAX):** Evaluates `-10` and `15` → **Value of `F` = `15`** (`α` stays `35`).
8. **Backtrack `F → C` (Rule 3):** `C` (MIN) updates `β = min(+∞, 15) = 15` (Rule 2), while `α = 35`.
   - **Cutoff 2:** **`α ≥ β` (`35 ≥ 15`) is TRUE** → **PRUNE entire subtree `G` (leaves `[80]` and `[45]`)**.
9. **Backtrack `C → A` (Rule 3):** `A` takes `max(35, 15) = 35`.
   - **Result:** Optimal value for MAX = **`35`**; Optimal path = **`A → B (Col 4) → D → 35`**.

---

### Game 2: 2-Ply Alpha-Beta Trace with Bonus Column Mechanic

**Setup:** `bonusColumn = Col 4`, `turnPhase = NORMAL` at root `A`. By `orderMoves`, Yellow explores `Col 4` (Bonus Column) first, then `Col 3` and `Col 5`. Playing `Col 4` keeps Depth 1 as **MAX (`turnPhase = BONUS`)** at node `B`, while `C` and `D` are **MIN (`turnPhase = NORMAL`)**.

```text
                                 α = 99998, β = +∞
                                     ( A )  99998                [ MAX - Depth 0 (NORMAL) ]
                              /           |           \
                 Col 4 (BONUS)       Col 3 (NORM)     Col 5 (NORM)
                            /             |             \
          α=99998, β=+∞    /  α=99998,β=15|   α=99998,   \
             ( B ) 99998  /    ( C ) 15   |   β=-99998    ( D ) -99998  [ B=MAX / C,D=MIN ]
              /      \          /    \ (/)                 /    \ (/)
       Col 5 /  Col 3 \  Col 4 / Col 5\             Col 4 / Col 3\
            /          \      /        \                 /        \
        [99998]       [30]  [15]      [40]          [-99998]     [20]   [ Leaf - Depth 2 ]
       Y_WINS         eval  eval     PRUNED         R_WINS      PRUNED
      (100000-2)                                  (-100000+2)
```

**Step-by-Step Backup & Pruning:**
1. **Start at `A` (MAX, `NORMAL`):** `α = -∞, β = +∞`. Forward `(-∞, +∞)` to `B` (Rule 4).
2. **At `B` (still MAX because `Col 4` is the Bonus Column):**
   - `Col 5` connects four → `terminalScore = 100000 - 2 = 99998`. Rule 1 sets `α = 99998`.
   - `Col 3` evaluates to `30`. **Value of `B` = `99998`**.
3. **Backtrack `B → A` (Rule 3):** `A` updates `α = 99998` (Rule 1).
4. **Forward `A → C` (`Col 3`, Rule 4):** `C` (MIN) receives `(α = 99998, β = +∞)`.
   - First reply `Col 4` evaluates to `15` → Rule 2 sets `β = 15`.
   - **Cutoff 1:** **`α ≥ β` (`99998 ≥ 15`) is TRUE** → **PRUNE `Col 5` (`[40]`) under `C`**.
5. **Forward `A → D` (`Col 5`, Rule 4):** `D` (MIN) receives `(α = 99998, β = +∞)`.
   - First reply `Col 4` is a Red win (`-100000 + 2 = -99998`) → Rule 2 sets `β = -99998`.
   - **Cutoff 2:** **`α ≥ β` (`99998 ≥ -99998`) is TRUE** → **PRUNE `Col 3` (`[20]`) under `D`**.
6. **Result:** Optimal value for MAX = **`99998`**; Optimal path = **`A → B (Col 4, Bonus) → Col 5 (YELLOW_WINS)`**.
