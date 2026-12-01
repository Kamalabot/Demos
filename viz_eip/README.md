# Viz EIP & Architectural Primitives Animation Studio

Interactive, deterministic visualization studio implementing [library_a_eip_visual_design.md](file:///d:/gitFolders/Demos/viz_eip/library_a_eip_visual_design.md) using **PixiJS v8**, **Anime.js v4**, and **`pixi-filters`**.

## Pages & Capabilities

1. **Studio Canvas (`index.html` / `http://localhost:5173`)**
   * Full end-to-end animated system blueprints framed by `z=10` architectural zones.
   * Native cursor-centered scroll-wheel zoom, drag-to-pan, **Fit Scene**, **Play/Pause**, **Reset t=0**, **Macro / Meso / Micro** LOD switching, **Deterministic Timeline Scrubber**, **Dark HUD / Light Print** theme toggle, PNG frame export, and live Library C / OpenTelemetry HUD.
2. **Component Library & Asset Inspector (`library.html` / `http://localhost:5173/library.html`)**
   * Dedicated inspection workspace for every individual asset in the library:
     * **11 Architectural Primitives (`@viz-arch`)** including Compute variants (*Python*, *Workday OMS*, *AWS Lambda*, *PLC Scan Cycles*), Durable State, Event Logs, Mediation EIP, Edge & Control Plane, Cache, Search Index, Stream Processor, Batch DAG, Consensus, and Service Mesh.
     * **All 65 Hohpe & Woolf EIP Patterns (`@viz-eip`)** searchable and filterable by category.
     * **5 Moving Packet Actor Variants** (*Command*, *Document*, *Event*, *Claim Check Ticket*, *Poison Pill*).
   * Live micro-sandbox animating packets and interactive fault/state toggles (*CPU Saturation*, *Partition Skew*, *Poison Pill -> DLQ*, *DB Lock Contention*, *Retry Storm / Breaker*, *Cache Stampede*) alongside L0 JSON snippets.

## Open-Source Dependencies & Status

| Package | Version | Open Source Status | Active Development Status |
| :--- | :--- | :--- | :--- |
| `pixi.js` | `^8.23.0` | Open Source (MIT) | Actively maintained (`pixijs/pixijs`) |
| `animejs` | `^4.5.0` | Open Source (MIT) | Actively maintained (`juliangarnier/anime`) |
| `pixi-filters` | `^6.1.5` | Open Source (MIT) | Actively maintained for PixiJS v8 (`pixijs/filters`) |
| `vite` (dev) | `^6.0.0` | Open Source (MIT) | Actively maintained (`vitejs/vite`) |

## Setup & Accessing the Site (Windows `cmd.exe`)

1. Open Command Prompt in `d:\gitFolders\Demos\viz_eip` and install dependencies:

```bat
npm install pixi.js animejs pixi-filters && npm install -D vite
```

2. Run the zero-dependency L1 deterministic simulation unit tests:

```bat
npm test
```

3. Build the multi-page production bundle:

```bat
npm run build
```

4. Start the Vite development server:

```bat
npm run dev
```

5. Open **`http://localhost:5173`** for the Studio Canvas or **`http://localhost:5173/library.html`** for the Component Library Inspector.
