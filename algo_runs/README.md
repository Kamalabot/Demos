# Algorithm Visualizer Suite: `algo_runs`

This directory contains **two** complementary suites:
1. **Interactive 76-Pattern Web Visualizer (`npx vite`)** — Two.js, PixiJS v8, Anime.js v4, `lil-gui`, and `augmented-ui` HUD covering 6 tiers (including **File-Based I/O, Streaming Extraction & Part-by-Part Patching**).
2. **Python DearCyGui Explainers (`algo00.py` – `algo02.py`)** — GPU-accelerated desktop algorithm visualizations.

---

## Interactive 76-Pattern Web Visualizer (`npx vite`)

### How to Run (Windows `cmd.exe`)

From the repository root `D:\gitFolders\Demos\`:

```cmd
npm install
```

Start the Vite dev server (configured via `vite.config.js` with `root: 'algo_runs'`):

```cmd
npx vite
```

Open the local URL printed by Vite (default `http://localhost:5173`).

To verify a production bundle build without running the server:

```cmd
npx vite build
```

### Open Source Stack

| Package | Open Source Status | Active Development Status | Purpose |
| :--- | :--- | :--- | :--- |
| `vite` (`^8.4.0`) | Open Source (MIT) | Actively maintained | ESM dev server & production bundler |
| `pixi.js` (`^8.23.0`) | Open Source (MIT) | Actively maintained | WebGL/Canvas2D engine for sequences, graphs, DP, File I/O & systems |
| `two.js` (`^0.8.24`) | Open Source (MIT) | Actively maintained | 2D vector pipelines for Tier 1 data transformations |
| `animejs` (`^4.5.0`) | Open Source (MIT) | Actively maintained | Smooth pointer glides, staggered capsules, & packet choreography |
| `lil-gui` (`^0.21.0`) | Open Source (MIT) | Actively maintained | Live per-pattern controls (`Play/Pause`, `Step`, `Speed`, pattern variables) |
| `augmented-ui` (`^2.0.0`) | Open Source (MIT) | Stable | Clipped futuristic HUD framing |

### 6 Pattern Tiers (76 Visual Patterns)
* **Tier 1 — Data Transform (12 patterns, Two.js):** `Map`, `Filter`, `Reduce`, `Group By`, `Hash Join`, `Set Ops`, `Flatten`, `Sort`, `Zip`, `Partition`, `Pivot`, `Deduplicate`.
* **Tier 2 — Sequence & Array (17 patterns, PixiJS):** `Two Pointers`, `In-Place Write`, `Sliding Window (Fixed/Dynamic)`, `Prefix Sum`, `Difference Array`, `Fast & Slow`, `Intervals`, `Sweep Line`, `Monotonic Stack/Deque`, `Binary Search` variants, `Kadane`, `Cyclic Sort`.
* **Tier 3 — Graph, Tree & Heap (15 patterns, PixiJS):** `Frequency Map Histogram`, `Top-K Heap`, `Two Heaps`, `BFS`, `Multi-Source BFS`, `DFS`, `Cycle Detection`, `Topological Sort`, `Dijkstra`, `Bellman-Ford`, `A*`, `Union-Find`, `Kruskal MST`, `Trie`, `BST/LCA`.
* **Tier 4 — DP & Optimization (11 patterns, PixiJS):** `Backtracking`, `Constraint Pruning`, `1D/2D DP`, `0/1 & Unbounded Knapsack`, `LCS / Edit Distance`, `Greedy`, `Bitmask`, `Divide & Conquer`.
* **Tier 5 — File I/O, Streaming Extraction & Part-by-Part Patching (15 patterns, PixiJS):** `JSON Key-Path Dict Patch`, `XML Tag/Attr Editor`, `Text/.env/INI Key-Value Sync`, `CSV DictReader Row Mutate`, `Chunked Buffered Reader`, `Line/Delimiter Extractor`, `Multi-Line Block Extractor`, `In-Place Binary Seek & Patch`, `Atomic .tmp Rewrite`, `Marker/AST Span Patcher`, `mmap Window`, `Content-Defined Chunking (CDC)`, `External K-Way Merge Sort`, `WAL & Compaction`, `Columnar Byte-Range Projection`.
* **Tier 6 — Control & Systems (6 patterns, PixiJS):** Multi-source $\rightarrow$ matching core $\rightarrow$ multi-destination routing with live guard/topic/capability checks for `FSM`, `Multi-Stage Pipeline`, `Producer-Consumer Queue + Backpressure`, `Observer / Pub-Sub`, `LRU Cache`, and `Token Bucket Rate Limiter`.

### Key UI Features
* **2 URL Paths:**
  * `http://localhost:5173/` (`index.html`) — Main 76-Pattern Studio with live step animations & `#pattern=<id>` deep linking.
  * `http://localhost:5173/playground.html` (`playground.html`) — Dedicated Interactive Data Structure Sandbox (`Queue`, `Stack`, `Singly LL`, `Doubly LL`, `Dict`, `Diff-Graph`) + full pattern tweaker.
* **Live Side Data Structure Visualizer:** Renders the active `Queue`, `Stack`, `LL`, `DLL`, `Dict`, or `Diff-Graph` object mutating step-by-step on the right side of the stage.
* **Associated Pattern Backlinks:** Every pattern lists clickable related patterns that navigate directly across tiers.
* **3 Theme Modes:** Switch between **Sci-Fi HUD**, **Fantasy Quest**, and **Arcade Fun** directly from the top-left selector.
* **Data Structure & Tech Ecosystem Bridge:** Every pattern explains its underlying Data Structure and links directly to **File & Storage**, **Databases**, **Web & APIs**, and **AI & ML Tech**.
* **Default-Collapsed `lil-gui`:** Hover over `⚙ Controls (Hover / Click)` in the top-right corner of the stage and click to adjust live pattern variables.

---

## Python DearCyGui Explainers (`algo00.py` – `algo02.py`)

A collection of creative, GPU-accelerated algorithm explainers built in Python with **[DearCyGui](https://github.com/hoffstadt/DearPyGui)**.

---

## 1. `algo00.py`: The Halving Search (Binary Search Space Slicer)

[algo00.py](file:///d:/gitFolders/Demos/algo_runs/algo00.py) tackles the most fundamental problem in computer science: **searching for an element in a sorted list**.

### The Problem
Given a sorted array of 16 numbers:
```python
[3, 8, 12, 17, 21, 28, 33, 39, 42, 51, 60, 68, 77, 85, 91, 99]
```
Find the secret target number (e.g. `42`).
* **Linear Search ($O(N)$)**: Checks element-by-element from left to right; worst-case requires 16 comparisons.
* **Binary Search ($O(\log N)$)**: Slices the remaining search space in half at each probe; mathematically guaranteed to locate any element in at most $\lceil \log_2(16) \rceil = 4$ steps!

---

### Creative DearCyGui Visualization Mechanics

```
               [MID: 7 (39)]  ◄─── (Golden Laser Scanner)
                     │
+───+───+───+───+───+▼──+───+───+───+───+───+───+───+───+───+───+
| 3 | 8 | 12| 17| 21| 28| 33| 39| 42| 51| 60| 68| 77| 85| 91| 99|
+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+
  ▲                                                           ▲
 [LOW: 0] (Cyan Caliper)                       (Magenta) [HIGH: 15]
  ██████████████████████████████ ◄─── (Red Translucent Elimination Curtain)
  (Discarded 50% search space!)
```

1. **Animated Caliper Pointers**:
   * **LOW (Cyan Arrow)**: Glides smoothly along the bottom to the lower search boundary.
   * **HIGH (Magenta Arrow)**: Glides smoothly to the upper search boundary.
   * **MID (Golden Laser)**: Drops vertically from the top directly onto the pivot element $M = \lfloor\frac{L + H}{2}\rfloor$.

2. **The Slicing Red Curtains**:
   * When `arr[mid] < target`, an animated translucent red curtain drops over the left half `[low .. mid]`, visually demonstrating the discarded search space.
   * When `arr[mid] > target`, the curtain covers the right half `[mid .. high]`.

3. **Comparison Balance HUD**:
   * Displays the active arithmetic comparison in real time (`39 < 42 -> Discard Left Half`).

4. **Exponential Halving Gauge**:
   * A progress bar representing remaining candidate count shrinking exponentially:
     $$16 \;\longrightarrow\; 8 \;\longrightarrow\; 4 \;\longrightarrow\; 2 \;\longrightarrow\; 1$$

5. **Victory Pulse**:
   * When `arr[mid] == target`, a pulsing green beacon frames the winning element and confirms the exact number of steps taken.

---

### Interactive Controls
* **Play / Pause**: Smooth continuous execution.
* **Step (+1)**: Single-step through individual comparisons to study each phase.
* **Target Selectors**: Instant 1-click test targets:
  * `Target: 17` (Found in 2 steps)
  * `Target: 42` (Found in 4 steps)
  * `Target: 85` (Found in 3 steps)
  * `Target: 99` (Found in 5 steps)
* **Speed Slider**: Dynamic speed control ($0.3\times$ to $3.0\times$).

---

## 2. `algo01.py`: Fair Pizza Sharing & Dictionary Allocation

[algo01.py](file:///d:/gitFolders/Demos/algo_runs/algo01.py) translates an everyday real-world problem into fundamental computer science concepts: **how a physical object is sliced into a List, divided evenly, and distributed into a Python Dictionary**.

```
WOODEN CUTTING BOARD (Center Pizza)               PYTHON DATA STRUCTURES
+─────────────────────────────────+               +───────────────────────────────────+
|         CRUST & MOZZARELLA      |               | 1. Slices List (Array):           |
|                                 |               | ['S1','S2','S3','S4','S5'...]     |
|          \      |      /        |               |                                   |
|       S8  \ S1  |  S2 /  S3     |               | 2. Friends Dictionary (Hash Map): |
|     ───────┼────●────┼───────   | ─(Bezier)─►   | 'Alice'  : ['S1', 'S2'] (2 slices)|
|       S7  / S6  |  S5 \  S4     |               | 'Bob'    : ['S3', 'S4'] (2 slices)|
|          /      |      \        |               | 'Charlie': ['S5', 'S6'] (2 slices)|
|                                 |               | 'Dana'   : ['S7', 'S8'] (2 slices)|
|   [=== Roller Cutter Blade ===] |               |                                   |
+─────────────────────────────────+               | MATH: 8 // 4 = 2 (0 leftover)     |
                                                  +───────────────────────────────────+
```

### Concepts Demonstrated Visually
1. **Lists (Arrays)**:
   * A whole pizza is cut into 8 discrete slices (`slices = ['S1', 'S2', ... 'S8']`), visualized as indexed item boxes in memory.
2. **Integer Division (`//`) & Modulo (`%`)**:
   * Slices per person: $8 \mathbin{//} 4 = 2$.
   * Remainder / leftover slices: $8 \pmod 4 = 0$.
3. **Dictionaries (Key-Value Hash Maps)**:
   * Friends' plates are modeled as a dictionary of lists:
     `plates = {'Alice': [], 'Bob': [], 'Charlie': [], 'Dana': []}`
4. **Animated Blade Sweep & Curved Bezier Slices Delivery**:
   * An animated silver roller blade sweeps across the pizza circle, creating the cut lines.
   * Slice tokens lift off the pizza and travel along smooth cubic Bezier flight arcs to land on each friend's plate.

---

## 3. `algo02.py`: String Split & Word Counting (Hash Map Counter)

[algo02.py](file:///d:/gitFolders/Demos/algo_runs/algo02.py) visualizes how a program splits a continuous sentence into individual word tokens and counts word frequencies using a Hash Map (`dict`).

```
1. RAW STRING TAPE (In Memory)
+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+───+
|'a'|'p'|'p'|'l'|'e'|' '|'b'|'a'|'n'|'a'|'n'|'a'|' '|'a'|'p'|'p'|'l'|'e'|' '|'o'|'r'...|
+───+───+───+───+───+─▼─+───+───+───+───+───+───+─▼─+───+───+───+───+───+─▼─+───+───+───+
                     [CUT ' ']                   [CUT ' ']                 [CUT ' ']
                     (Slicing laser drops down & discards delimiter spaces)

2. TOKEN ARRAY CONVEYOR: tokens = text.split(' ')
+───────────────────+   +───────────────────+   +───────────────────+   +───────────────────+
| tokens[0]:'apple' |   |tokens[1]:'banana' |   | tokens[2]:'apple' |   |tokens[3]:'orange' |
+─────────┬─────────+   +───────────────────+   +───────────────────+   +───────────────────+
          │
          │ (Bezier Flying Token Flight)
          ▼
3. HASH MAP / DICTIONARY TALLY: counts = {}
+───────────+──────────+──────────────────────────────────────────────+
| Key       | Count    | Frequency Bar Gauge                          |
+───────────+──────────+──────────────────────────────────────────────+
| 'apple'   | [ 3 ]    | ████████████████████████████████  3x (50%)   |
| 'banana'  | [ 2 ]    | ███████████████████               2x (33%)   |
| 'orange'  | [ 1 ]    | █████████                         1x (17%)   |
+───────────+──────────+──────────────────────────────────────────────+

4. LIVE PYTHON EXECUTION HUD
for word in tokens:
    if word in counts:
        counts[word] += 1  ◄─── (Pulsing highlight when key exists)
    else:
        counts[word] = 1   ◄─── (Bucket creation when key is new)
```

### Concepts Demonstrated Visually
1. **String Tokenization (`text.split(' ')`)**:
   - The raw string is rendered as an indexed tape of contiguous character cells in RAM.
   - Animated laser cutters drop at each whitespace delimiter (`' '`), separating character chunks and discarding the spaces.
2. **List Array Conveyor**:
   - Extracted words assemble into an ordered Python list:
     `tokens = ['apple', 'banana', 'apple', 'orange', 'banana', 'apple']`.
3. **Hash Map / Dictionary Lookup & Mutation**:
   - The loop pointer steps through each token: `for word in tokens:`.
   - The active token lifts into the air and glides along a cubic Bezier curve down to its destination dictionary key.
   - If the key is new: creates the bucket and initializes tally to `1`.
   - If the key exists: triggers a golden flash and increments `counts[word] += 1`, expanding the horizontal frequency bar chart.
4. **Live Python Code & Variable Inspector**:
   - Real-time line highlighter tracks Python code execution line-by-line alongside a live variable inspector displaying `word` and `counts`.

---

## 4. Running the Scripts (DOS / `cmd.exe`)

Prerequisites:
```cmd
pip install dearcygui
```

Run the String Split & Word Counting Visualizer:
```cmd
python d:\gitFolders\Demos\algo_runs\algo02.py
```

Run the Pizza Slicing & Dictionary Visualizer:
```cmd
python d:\gitFolders\Demos\algo_runs\algo01.py
```

Run the Binary Search Visualizer:
```cmd
python d:\gitFolders\Demos\algo_runs\algo00.py
```
