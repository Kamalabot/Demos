# Library A & Distributed Systems Visual Design Specification
## Building Deterministic Animation Assets with PixiJS v8, Anime.js v4, and Augmented Overlays

> **Document Role:** Canonical Visual & Motion Design Specification for **Domain Library A (`@viz-eip`)**, the **Architectural Primitives Animation Library (`@viz-arch`)**, and the **Augmented Telemetry/Shader Layer (`@viz-aug`)**.  
> **Umbrella Reference:** [eip_aws_ig_visual_library.md](file:///d:/gitFolders/Demos/viz_eip/eip_aws_ig_visual_library.md)  
> **Target Runtime:** PixiJS `v8.23+`, Anime.js `v4.5+`, `pixi-viewport`, `pixijs/filters` `v6.1+`, TypeScript L1 Deterministic Engine.

---

## 1. Executive Vision & Dual-Mode Design Philosophy

Static architecture diagrams fail at explaining **time, concurrency, backpressure, and failure cascades**. A static box labeled "Kafka" or "Aggregator" hides *why* a single malformed message stalls an entire partition, *how* an Aggregator leaks heap memory under partial completion, or *when* a retry storm collapses a healthy downstream database.

This specification transforms **Enterprise Integration Patterns (EIP)** and **Distributed Systems Architectural Primitives** into deterministic, composable, code-driven animation assets. Every component is engineered for **dual-mode reuse**:

1. **Standalone EIP Mode (`@viz-eip`):** Pure, domain-agnostic Hohpe & Woolf "GregorGram" messaging nodes, pipes, and packet actors. Use this mode to teach integration theory, illustrate protocol mechanics (e.g., *Scatter-Gather*, *Claim Check*, *Resequencer*), or model pure Camel/EventBridge mediation flows without infrastructure noise.
2. **Full-System Primitive Mode (`@viz-arch`):** An **11-Primitive Architectural Asset Library**—anchored on the **5 Core System Primitives** (*Compute/Domain Logic*, *Durable State*, *Durable Event Logs/Brokers*, *Mediation & Routing*, *Edge & Control Plane*) and expanded with **6 Extended Distributed Primitives** (*Cache*, *Search/Vector Index*, *Stream Processor*, *Batch/DAG Orchestrator*, *Consensus/Coordination*, *Service Mesh*). EIP nodes plug seamlessly into these primitives so an entire end-to-end production topology can be understood, stress-tested, and animated from a single JSON scene spec.
3. **Augmented Layer (`@viz-aug`):** Combines raw PixiJS v8 WebGL/WebGPU vector geometry and Anime.js v4 timelines with **SVG motion paths**, **GLSL/Pixi filter shaders** (bloom, desaturation, glitch, spotlight dimming), and **OpenTelemetry / Library C HUD overlays** (live sparklines, queue-depth bars, trace ribbons, payload diffs).

```mermaid
flowchart TB
    subgraph L0["L0: Declarative JSON / TypeScript Scene Spec"]
        DSL["Topology + Primitives + EIP Nodes + Fault Injections + Timeline"]
    end
    subgraph L1["L1: Pure Deterministic Simulation Engine (Zero DOM)"]
        FSM["Finite State Machines (FSM) + Fixed-Timestep Accumulator (dt) + mulberry32 PRNG"]
    end
    subgraph Dual["Dual-Mode Asset Composition"]
        EIP["@viz-eip: Standalone 65-Pattern EIP Nodes & Pipes"]
        ARCH["@viz-arch: 11 Architectural Primitives & Failure Mechanics"]
    end
    subgraph L234["L2–L4: PixiJS v8 + Anime.js v4 + Augmented Runtime"]
        PIXI["PixiJS v8 GraphicsContext + RenderGroup Planes (z=0..50)"]
        ANIME["Anime.js v4 createTimeline + stagger + svg.createMotionPath"]
        AUG["Augmented Layer: pixijs/filters + OTel Spans + Library C HUD + seek(t)"]
    end
    DSL --> FSM
    FSM --> EIP
    FSM --> ARCH
    EIP --> PIXI
    ARCH --> PIXI
    PIXI --> ANIME
    ANIME --> AUG
```

---

## 2. Open-Source Stack, Determinism Contract & Augmented Architecture

### 2.1 Verified Open-Source Stack & Maintenance Audit

All runtime and layout dependencies are open-source and verified for active maintenance:

| Library / Package | Version (Verified) | License | Role in Asset Pipeline | Active Development Status |
| :--- | :--- | :--- | :--- | :--- |
| **`pixijs/pixijs`** (`pixi.js`) | `v8.23.0` | MIT | WebGL2/WebGPU scene graph, `GraphicsContext` geometry sharing, `RenderGroup` static caching, `MeshRope` channels. | Actively maintained; ongoing v8 releases with WebGPU & Canvas improvements. |
| **`juliangarnier/anime`** (`animejs`) | `v4.5.0` | MIT | Modular ES motion engine (`animate`, `createTimeline`, `stagger`, `svg.createMotionPath`, `engine`). | Actively maintained; modern v4 tree-shakeable ESM architecture. |
| **`pixijs-userland/pixi-viewport`** | v8-compatible | MIT | Interactive camera pan, zoom, pinch, and `camera.focus()` transitions bound to `app.renderer.events`. | Actively maintained under `pixijs-userland` for PixiJS v8. |
| **`pixijs/filters`** | `v6.1.5` | MIT | Post-processing shaders (`BloomFilter`, `GlitchFilter`, `ColorMatrixFilter`, `OutlineFilter`) for fault/spotlight states. | Actively maintained for PixiJS v8 shader pipelines. |
| **`kieler/elkjs`** (`elkjs`) | `v0.13.0` | EPL-2.0 / GPL-3.0 | Orthogonal port-aware layered graph layout for complex multi-primitive topologies. | Actively maintained Eclipse Layout Kernel JS port. |
| **`dagrejs/dagre`** (`@dagrejs/dagre`) | `v3.1.4` | MIT | Lightweight directed acyclic graph layout for fast standalone EIP pipelines. | Actively maintained TypeScript rewrite. |
| **`ffmpegwasm/ffmpeg.wasm`** | `v0.12.x` | MIT | Optional browser-side headless frame-sequence encoding to MP4/WebM alongside native FFmpeg CLI. | Actively maintained WebAssembly media toolchain. |

### 2.2 Five-Layer Runtime & Z-Index Plane Contract

To guarantee visual composability across **Library A (EIP)**, **Library B (AWS)**, **Library C (Infographics)**, and **`@viz-arch`**, every scene enforces strict layering and z-planes:

| Layer | Responsibility | Contract & Implementation Rule |
| :--- | :--- | :--- |
| **L0: Declarative DSL** | Topology, primitives, EIP rules, fault scripts, theme tokens. | JSON Schema validated; zero imperative animation logic inside data files. |
| **L1: Simulation Engine** | Queue math, offset cursors, circuit-breaker FSMs, token buckets. | Pure TypeScript. Consumes fixed `dt = 1000 / 60` ms ticks and seeded `mulberry32` PRNG. |
| **L2: Scene Graph** | Pooled `GraphicsContext` stencils, `RenderGroup` subtrees, containers. | **PixiJS v8**; static infrastructure cached in `RenderGroup`s to minimize draw calls. |
| **L3: Motion & Choreography** | Keyframe timelines, path traversals, staggered emissions. | **Anime.js v4** `createTimeline({ autoplay: false })`; scrubbed via virtual clock `seek(t)`. |
| **L4: Viewport & Export** | Camera presets, Macro/Meso/Micro LOD switching, PNG/FFmpeg capture. | `pixi-viewport` + deterministic headless canvas frame-stepping. |

**Strict Z-Index Planes:**
* `z = 0` — **Backdrop & Coordinate Grid:** Subtle blueprint grid (`16px` / `64px` snap), dark HUD (`#0B1020`) or light print (`#F8FAFC`).
* `z = 10` — **Structural & Control Boundaries:** Service Mesh boundaries, VPC/Region frames, Consensus quorum rings, EIP System zones.
* `z = 20` — **Channels, Pipes & Orthogonal Links:** `MeshRope` or `Graphics` spline conduits, parallel Control Bus (`z=21`), dashed Reply/Return paths (`z=22`).
* `z = 30` — **Static & Stateful Nodes:** Standalone EIP operators and Architectural Primitive chassis.
* `z = 40` — **Active Actors & Packet Flows:** Moving message packets, replicated WAL chunks, retry ghosts, OTel trace pulses.
* `z = 50` — **Augmented Overlays & Telemetry HUD:** Live sparklines, queue-depth meters, payload JSON diff popovers, Spotlight masks, numbered step callouts.

### 2.3 Deterministic State & Non-Cascading Animation Discipline

1. **No Wall-Clock or Unseeded Randomness:** `Date.now()`, `performance.now()`, and `Math.random()` are strictly forbidden inside L1–L3. All jitter (e.g., network latency variance, PLC scan jitter) samples a seeded `mulberry32(seed)` generator so `engine.seek(t)` reproduces the exact pixel state at any timestamp.
2. **Fixed-Timestep Accumulator:** L1 simulation advances in discrete `16.6667 ms` quanta regardless of display refresh rate; L2/L3 interpolate smoothly between snapshots.
3. **FSM + Declarative Keyframe Tracks (No `if/elif` Time Ladders):** Multi-phase animations (such as *Cold Start -> Warm Execution -> Exception -> Retry -> DLQ* or *Circuit Breaker Closed -> Open -> Half-Open*) are modeled as explicit **Finite State Machines** with `onEnter`, `onTick(dt)`, and `onExit` hooks that trigger self-contained Anime.js v4 `createTimeline` tracks—never sprawling `if (t > 1.2 && t < 2.4)` ladders.

### 2.4 Three-Level Augmented Zoom Perspective (LOD)

Every `@viz-eip` and `@viz-arch` asset implements three Level-of-Detail (LOD) render groups toggled automatically by `pixi-viewport` scale thresholds:

| Zoom Tier | Scale Range | What Is Visible | Augmented Behaviors |
| :--- | :--- | :--- | :--- |
| **Macro (Topology)** | `0.2x – 0.65x` | Primitive silhouettes, EIP category icons, channel flow density, bottleneck heat glow. | Packets render as compact `12x12` color-coded glyphs; `BloomFilter` highlights hot partitions and saturation points. |
| **Meso (Component)** | `0.65x – 1.5x` | Internal buffer slots, queue depth bars, partition lanes, circuit-breaker switches, active rule badges. | Exposes consumer offset cursors, thread-pool utilization rings, and live metric counters (`lag`, `p99`, `RPS`). |
| **Micro (Inspection)** | `> 1.5x` | Live payload JSON/XML diffs (`before -> after`), header stacks, correlation IDs, exact SQL/HTTP error codes. | Automatically scales simulation `engine.speed = 0.25`; attaches interactive OTel span trace ribbons and schema validation diff cards. |

---

## 3. Standalone EIP Visual Grammar & Asset Atomics (`@viz-eip`)

Before embedding EIP patterns inside broader infrastructure, every Hohpe & Woolf EIP node is designed as a **standalone, composable visual atomic** with uniform dimensions, port geometry, and packet physics.

### 3.1 Node Chassis & Port Polarity Standard

* **Operator Footprint:** `128 x 128 px` (stateless/single-stage nodes like *Filter*, *Translator*, *Router*) or `192 x 128 px` (stateful/buffered nodes like *Aggregator*, *Resequencer*, *Message Store*). Corner radius: `12 px`, stroke: `2 px`.
* **Standardized Port Sockets (12 px diameter circles mounted on chassis perimeter):**
  * `IN` (Left edge, `x = 0`): Primary ingress socket (Cyan `#38BDF8`).
  * `OUT` (Right edge, `x = width`): Primary egress socket; multi-branch nodes (*CBR*, *Recipient List*, *Splitter*) stack `OUT[0..N]` vertically at `24 px` intervals.
  * `ERR / DLQ` (Bottom-right edge): Red hazard socket (`#EF4444`) for *Invalid Message* or *Dead Letter Channel* diversion.
  * `SIDE_IO` (Bottom-center edge): Amber socket (`#F59E0B`) for external enrichment/storage calls (*Content Enricher*, *Claim Check*, *Idempotent Receiver*).
  * `CTRL` (Top edge): Purple socket (`#A855F7`) reserved exclusively for the **Control Bus** and runtime rule updates.

### 3.2 Moving Packet Actor Anatomy (`48 x 32 px` Base Chassis)

Every message moving along a channel is a pooled PixiJS `Container` composed of layered `GraphicsContext` primitives:

1. **Message Type Silhouette (Core Body):**
   * **Command Message:** Forward-pointing angular chevron-box (`#3B82F6` Royal Blue) — imperative intent (`CreateOrder`).
   * **Document Message:** Dog-eared page silhouette (`#10B981` Emerald) — state/entity snapshot (`OrderSnapshot`).
   * **Event Message:** Hexagonal pill with trailing concentric pulse ring (`#F59E0B` Amber) — immutable fact (`OrderPlaced`).
2. **Header Strip (Top `8 px` band):** Displays **Format Indicator** (`JSON`, `AVRO`, `XML`, `PROTO`) and **Correlation ID** pill (`#A4F`).
3. **Augmented Overlays on Packet (`z=41`):**
   * **Message Expiration (TTL):** Radial arc around the perimeter depleting linearly with simulation `dt`. Reaching `0` triggers a dissolve (`alpha: 0`, `scale: 0.35`) into a grey puff.
   * **Sequence Badge:** Compact fraction pill (`1/4`, `2/4`) for *Message Sequence* / *Splitter* bursts.
   * **Routing Slip Stack:** Up to 3 stacked mini destination chips hovering above the packet; pops off top-down at each hop.
   * **Poison Pill State:** Corrupt payloads render with a pulsing crimson hazard border (`#EF4444`), jagged outline shake, and `GlitchFilter` micro-jitter.

### 3.3 Channel Conduit Visual Rules (`z=20`)

* **Pipes (`Point-to-Point`, `Pub-Sub`, `Message Bus`):** Rendered via `Graphics` orthogonal splines (rounded `16 px` corners) or `MeshRope` ribbons. Directional chevrons animate along `strokeDashoffset` proportional to channel throughput.
* **Persistence Notches (`Guaranteed Delivery`):** Small disk-ledger ticks embedded every `40 px` along the conduit; each tick flashes emerald (`#10B981`) as the packet's write is fsynced, remaining lit until downstream `ACK` clears it.
* **Return Path (`Request-Reply`):** Thin dashed arc (`lineDash: [6, 6]`) in teal (`#14B8A6`) arcing cleanly beneath or above the forward pipe to prevent line crossing.

---

## 4. Complete Standalone EIP Pattern Catalog (All 65 Patterns)

This catalog maps **all 65 Hohpe & Woolf Enterprise Integration Patterns** across the 7 canonical categories (plus the 4 foundational Integration Styles) into streamlined, reusable `@viz-eip` animation archetypes and cross-links each pattern to its **Owning Architectural Primitive** when deployed in `@viz-arch`.

### 4.1 Integration Styles & Root Messaging Concepts (10 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **File Transfer** | Shared folder icon bridging two App boxes with batch file stacks. | Periodic batch sweep (`stagger(120)`) writing/reading CSV/XML blocks; high idle gaps. | Primitive 2 (Durable State / S3) |
| **Shared Database** | Multi-wire star topology converging directly onto one DB cylinder. | Concurrent packets collide at lock ring; schema-change shockwave turns all App nodes red. | Primitive 2 (Durable State) |
| **Remote Procedure Invocation** | Tight synchronous call-and-block bracket linking two Apps. | Caller dims/freezes with spinning wait-ring until callee returns; timeout stalls caller. | Primitive 1 + Primitive 5 |
| **Messaging** | Decoupled async pipes + non-blocking queued packet streams. | Sender fires packet and immediately resumes green active state; pipe absorbs burst. | Primitive 3 + Primitive 4 |
| **Message Channel** | Base directional conduit (`z=20`) with throughput chevron flow. | Continuous chevron scroll proportional to active message rate (`msgs/sec`). | Primitive 3 / Primitive 4 |
| **Message** | Pooled `48x32` Packet Actor (Header + Body + Metadata strip). | Travels along `svg.createMotionPath` spline with subtle idle scale pulse `[1.0, 1.04]`. | All Primitives (Transit Actor) |
| **Pipes and Filters** | Chained `128x128` operators connected by short point-to-point pipes. | Staggered pipeline wave: packet exits node $k$ and enters $k+1$ with zero shared state. | Primitive 4 (Mediation & Routing) |
| **Message Router** | Diamond-core node with 1 `IN` and $N$ labeled `OUT` ports. | Header flash -> port highlight (`120ms`) -> smooth branch exit without payload mutation. | Primitive 4 (Mediation & Routing) |
| **Message Translator** | Chamber node with split-color `A -> B` transformation prism. | Packet enters as shape/color A, triggers horizontal wipe/flip (`rotateY` proxy), exits as B. | Primitive 4 (Mediation & Routing) |
| **Message Endpoint** | Adapter flange clamping cleanly between App boundary and Channel. | Absorbs raw channel pulse and translates it into an internal App method-call flash. | Primitive 1 / Primitive 5 |

### 4.2 Messaging Channels (9 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **Point-to-Point Channel** | Solid single-lane pipe with claim-lock glyph at consumer end. | Packet glides down lane; single consumer claims it (brief lock flash); others stay idle. | Primitive 3 (SQS / RabbitMQ) |
| **Publish-Subscribe Channel** | Pipe entering a triangular fan-out manifold with topic badge. | 1 packet strikes manifold -> clones simultaneously (`stagger(0)`) down all active subscriber lanes. | Primitive 3 (Kafka / SNS / NATS) |
| **Datatype Channel** | Color- and icon-stamped conduit (`JSON`, `XML`, `AVRO`). | Matching packets pass cleanly; mismatched type bounces backward with red spark. | Primitive 3 / Primitive 4 |
| **Invalid Message Channel** | Side quarantine chute branching downward into a hazard tray. | Corrupted/unparseable packet deflects off entry validator and slides into quarantine counter. | Primitive 4 / Primitive 3 |
| **Dead Letter Channel (DLQ)** | Red-dashed downward pipe terminating in a striped hazard vault. | Retry counter ticks `1..3` on failure -> packet turns crimson, rotates `15deg`, drops into DLQ vault. | Primitive 3 (SQS DLQ / Kafka DLT) |
| **Guaranteed Delivery** | Conduit lined with persistent storage ledger ticks along length. | Each tick lights emerald on fsync; stays lit across simulated broker restart until ACK clears it. | Primitive 3 + Primitive 2 |
| **Channel Adapter** | Plug-shaped bridge clamping legacy/SaaS boundary to a channel. | Translates proprietary protocol pulse (e.g., WWS/PLC coil) into normalized EIP packet. | Primitive 4 (Workday Studio / Camel) |
| **Messaging Bridge** | Arch bridge connecting two distinct broker/domain clouds. | Consumes from Broker A lane, stamps cross-domain bridge header, emits onto Broker B lane. | Primitive 4 (MirrorMaker / Camel) |
| **Message Bus** | Thick horizontal backbone rail with vertical drop-taps. | Packets cruise horizontally at constant velocity and drop down at matching address taps. | Primitive 4 / Primitive 3 (EventBridge / NATS) |

### 4.3 Message Construction (9 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **Command Message** | Angular arrow-tipped blue packet (`#3B82F6`). | Sharp linear launch easing (`ease: 'out(3)'`), indicating imperative target execution. | Primitive 1 / Primitive 3 |
| **Document Message** | Folded-corner emerald sheet packet (`#10B981`). | Steady transport; unfolds briefly in Micro zoom to show entity payload diff. | Primitive 2 / Primitive 3 |
| **Event Message** | Amber hexagonal packet (`#F59E0B`) with trailing ripple ring. | Emits concentric fading ring (`scale: 1 -> 2.2, alpha: 0.8 -> 0`) on publish. | Primitive 3 / Primitive 4 |
| **Request-Reply** | Paired forward solid channel + curved dashed reply channel. | Request travels out; target flashes and emits reply along dashed return arc. | Primitive 5 / Primitive 1 |
| **Return Address** | Tiny colored reply-address tag pinned to packet tail. | Target inspects tail tag, copies color onto reply packet, and routes to matching return port. | Primitive 3 / Primitive 4 |
| **Correlation Identifier** | High-contrast hex ID pill (`#A4`) stamped on both req & reply. | When reply returns to requestor, faint glowing tether snaps between matching `#A4` pills. | Primitive 4 / Primitive 5 (OTel) |
| **Message Sequence** | Linked packet train tagged `1/3`, `2/3`, `3/3`. | Emitted via `stagger(90)`; downstream receiver highlights sequential slot markers. | Primitive 4 / Primitive 3 |
| **Message Expiration (TTL)** | Radial countdown arc around packet perimeter. | Arc sweeps to `0` over TTL duration; expired packet pops and fades (`scale: 0.3, alpha: 0`). | Primitive 3 / Primitive 6 (Cache) |
| **Format Indicator** | Schema badge pill (`AVRO v2`, `JSON`) on packet header strip. | Flashes on entry to *Translator* or *Datatype Channel* to validate schema compatibility. | Primitive 4 / Schema Registry |

### 4.4 Message Routing (12 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **Content-Based Router** | Node with central magnifying lens and 2–4 labeled `OUT` ports. | Packet pauses (`150ms`) at lens; predicate highlights (`region == 'EU'`); matching port fires. | Primitive 4 (EventBridge / Camel) |
| **Message Filter** | Inline sieve gate displaying boolean predicate pill. | Passing packets glide straight; rejected packets hit red gate bar and deflect/fade downward. | Primitive 4 / Primitive 5 (WAF) |
| **Dynamic Router** | Switchboard node with `CTRL` port updating routing table live. | Control Bus pulse flips internal routing dial; subsequent packets take newly bound `OUT` port. | Primitive 4 + Primitive 5 |
| **Recipient List** | Node holding an inspectable address-list card (`[A, B, D]`). | Computes target subset dynamically and fans out clones only to listed `OUT` ports. | Primitive 4 |
| **Splitter** | Funnel chamber: 1 narrow `IN`, wide `OUT` manifold. | 1 composite packet compresses (`scale: 0.75`) and bursts via `stagger(70)` into $N$ child packets. | Primitive 4 |
| **Aggregator** | `192x128` node containing a visible `2x3` correlation buffer grid. | Sub-packets park in matching grid cells; on completion/timeout, cells converge to center and emit 1 merged packet. | Primitive 4 / Primitive 8 (Flink) |
| **Resequencer** | `192x128` node with numbered horizontal holding rail (`1..4`). | Out-of-order packets (`3, 1, 2`) snap into numbered slots, then release strictly `1 -> 2 -> 3`. | Primitive 4 / Primitive 8 |
| **Composed Message Processor** | Dashed composite frame wrapping *Splitter -> Parallel Routers -> Aggregator*. | Orchestrated multi-stage wave: split burst -> parallel branches -> synchronized re-merge. | Primitive 4 / Primitive 9 |
| **Scatter-Gather** | Fan-out *Recipient List* paired across latency gap with *Aggregator*. | Clones scatter to $N$ targets with staggered response latencies; Aggregator closes on quorum or timeout. | Primitive 4 |
| **Routing Slip** | Packet carrying stacked itinerary chips (`[Enrich, Tax, Ship]`). | At each node, top chip pops upward (`translateY: -14, alpha: 0`) and steers next hop. | Primitive 4 |
| **Process Manager** | Central state-machine diamond connected via star spokes to services. | Maintains persistent correlation state; active spoke illuminates step-by-step per reply event. | Primitive 9 (Step Functions / Temporal) |
| **Message Broker** | Central hub star router with routing rule matrix badge. | Receives from all inputs, evaluates centralized routing rules, dispatches to decoupled targets. | Primitive 3 + Primitive 4 |

### 4.5 Message Transformation (6 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **Envelope Wrapper** | Outer bracket frame clamping around inner message core. | *Wrapper:* Outer shell scales `1.35 -> 1.0` & locks onto packet. *Unwrapper:* Shell peels off and fades. | Primitive 4 / Primitive 5 |
| **Content Enricher** | Node with `SIDE_IO` tether to external Store/API icon. | Packet pauses; amber query shoots down `SIDE_IO`, returns glowing shard that snaps onto packet. | Primitive 4 + Primitive 2/6 |
| **Content Filter** | Node stamped with precision shear/trim blade icon. | Oversized packet enters; stripped fields detach as grey fragments and dissolve; lean packet exits. | Primitive 4 |
| **Claim Check** | Node linked via `SIDE_IO` to Blob/Object Store (`S3` / `Redis`). | Heavy payload detaches into Store; lightweight ticket pill (`CHK-89`) travels pipeline; downstream node swaps payload back. | Primitive 4 + Primitive 2 |
| **Normalizer** | Converging multi-format chamber (`XML / CSV / JSON -> CANON`). | Distinct incoming shapes route through format-specific translators before emitting uniform canonical shape. | Primitive 4 (Camel / Studio) |
| **Canonical Data Model** | Glowing reference schema blueprint badge shared across channels. | All packets entering the zone snap to identical width, color palette, and header structure. | Primitive 4 / Governance |

### 4.6 Messaging Endpoints (11 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **Messaging Gateway** | Clean facade shield separating App code from messaging pipes. | App fires simple method pulse; Gateway wraps it into full EIP packet asynchronously. | Primitive 1 / Primitive 5 |
| **Messaging Mapper** | Dual-grid translation plate (`Domain Obj <-> Packet`). | Domain object struct flattens into serialized packet fields on egress (reverse on ingress). | Primitive 1 / Primitive 4 |
| **Transactional Client** | Bracketed commit/rollback boundary wrapping App + Channel. | Packets enter holding stage with amber `TX` border; all commit emerald together or roll back red. | Primitive 1 + Primitive 2/3 |
| **Polling Consumer** | Endpoint with rotating radar sweep / periodic pull arm. | Emits timed pull ticks even when queue is empty (visualizing wasted polls vs. burst). | Primitive 1 |
| **Event-Driven Consumer** | Endpoint with passive lightning-coil trigger. | Stays quiescent (`alpha: 0.7`) at zero CPU until packet arrival sparks instant wake-up pulse. | Primitive 1 (Lambda / Async) |
| **Competing Consumers** | Single queue feeding $N$ parallel worker nodes with load rings. | Queue dispatches each head packet strictly to next worker with `state === 'IDLE'`. | Primitive 1 + Primitive 3 |
| **Message Dispatcher** | Single-thread coordinator fanning out to internal worker pool. | Pulls packets sequentially, inspects affinity, and routes to worker slots inside same App. | Primitive 1 |
| **Selective Consumer** | Consumer endpoint with inline filter visor (`priority == 'HIGH'`). | Scans queue head; skips non-matching packets (remain queued) and pulls only matching items. | Primitive 1 + Primitive 3 |
| **Durable Subscriber** | Pub-Sub tap backed by persistent bookmark/checkpoint vault. | Subscriber goes offline (dims grey); missed packets buffer in bookmark slot and replay on reconnect. | Primitive 3 (Kafka / NATS JetStream) |
| **Idempotent Receiver** | Consumer node with side-mounted `Seen-IDs` hash ring/cache. | New ID adds entry & processes; duplicate ID flashes amber against cache hit and drops silently. | Primitive 1 + Primitive 6 (Redis) |
| **Service Activator** | Trigger gear linking inbound channel directly to domain method. | Packet hits gear, spins teeth `90deg`, invokes App domain block, and optionally emits reply. | Primitive 1 |

### 4.7 System Management (8 Patterns)

| EIP Pattern | Visual Archetype (`PixiJS v8`) | Deterministic Animation (`Anime.js v4`) | Owning Primitive (`@viz-arch`) |
| :--- | :--- | :--- | :--- |
| **Control Bus** | Dedicated purple dashed rail (`z=21`) wired to `CTRL` ports. | Sends high-priority config/throttle/pause pulses that visibly mutate node rules or rate limits. | Primitive 5 (Control Plane) |
| **Detour** | Conditional bypass switch triggered via `CTRL` port. | Control pulse flips rail switch, temporarily routing live traffic through a debug/validation branch. | Primitive 5 + Primitive 4 |
| **Wire Tap** | Non-blocking T-junction with passive observer eye badge. | Primary packet passes at full speed; `50%` alpha ghost clone copies off to Audit/OTel sink. | Primitive 5 (OpenTelemetry) |
| **Message History** | Append-only stamp strip attached to packet underside. | Each traversed node stamps a tiny colored hop dot (`[Edge -> CBR -> Kafka -> App]`). | Primitive 5 (OTel Trace) |
| **Message Store** | Side-mounted time-indexed ledger attached via Wire Tap. | Captures immutable snapshots of passing packets for replay or forensic Micro-zoom inspection. | Primitive 2 + Primitive 5 |
| **Smart Proxy** | Intercepting wrapper tracking Request-Reply latency & correlation. | Clocks round-trip time with an arc timer; emits warning pulse if SLA threshold is exceeded. | Primitive 5 (Envoy / Service Mesh) |
| **Test Message** | Striped cyan diagnostic probe packet (`TEST_PROBE`). | Injected periodically; traverses production pipes, triggers assertions, and sinks silently before DB commit. | Primitive 5 |
| **Channel Purger** | Maintenance broom/flush valve attached to channel reservoir. | On reset trigger, sweeps accumulated stagnant or stale packets rapidly out of queue buffer. | Primitive 5 / Ops |

---

## 5. Architectural Primitives Animation Library (`@viz-arch`)

To understand and simulate an **entire distributed system**, EIP nodes must compose with the underlying execution, storage, broker, and control infrastructure. Below is the complete visual asset design for **11 Architectural Primitives**: the **5 Core Primitives** plus **6 Extended Distributed Systems Primitives**.

### 5.1 Master Architectural Primitives & Failure-Mode Matrix

| # | Architectural Primitive | Core Responsibility | Failure Mode / Bottleneck | Concrete Examples | Visual Signature (Macro / Meso) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Compute / Domain Logic (Apps)** | Evaluates business rules, mutates in-memory state, executes deterministic functions. | CPU saturation, memory leaks, unhandled exceptions. | Python services, Workday OMS, Lambda, PLC scan cycles. | Execution chamber with CPU radial ring, Heap bar, and worker slots. |
| **2** | **Durable State (Databases & Stores)** | Enforces ACID/BASE invariants, indexing, concurrency locks, and persistence. | Lock contention, replication lag, disk IOPS limits. | PostgreSQL, DynamoDB, S3, Redis (AOF/RDB). | Cylinder/vault stack with WAL rail, Lock-Table ring, and IOPS meter. |
| **3** | **Durable Event Logs / Brokers** | Decouples producers from consumers in time; buffers spikes and guarantees delivery order. | Consumer lag, partition skew, poison-pill messages. | Apache Kafka, SQS, RabbitMQ, NATS. | Horizontal partitioned commit-log lanes or bounded FIFO queue tanks. |
| **4** | **Mediation & Routing (EIP Layer)** | Protocol translation, schema mapping, content-based routing, splitting/aggregating. | Schema drift, downstream timeouts, memory bloat during large aggregations. | Apache Camel, Workday Studio, EventBridge. | Composable `@viz-eip` node cluster with schema prism and correlation buffers. |
| **5** | **Edge & Control Plane** | Ingress termination, authN/authZ, service discovery, circuit breaking, telemetry. | Cascading retries, expired certs, misconfigured routing rules. | Envoy, API Gateway, IAM, OpenTelemetry. | Perimeter gatehouse with TLS/JWT ring, Breaker switch, and OTel tap rail. |
| **6** | **Ephemeral Cache & Hot-Tier Memory** | Sub-millisecond key-value acceleration; absorbs read hot-spots via TTL/LRU/LFU. | Cache stampede (thundering herd), hot-key eviction churn, stale-read drift. | Redis (volatile), Memcached, CloudFront Edge. | High-velocity memory matrix with hit/miss counter & TTL decay bars. |
| **7** | **Search & Vector Index** | Inverted-index full-text search, faceted filtering, and ANN vector similarity retrieval. | Segment merge I/O spikes, shard imbalance, NRT refresh lag. | OpenSearch, Elasticsearch, pgvector, Typesense. | Sharded prism index with background segment-compaction gears. |
| **8** | **Stateful Stream Processor** | Windowed aggregations, temporal joins, and CEP over unbounded event streams. | Watermark stall, RocksDB checkpoint timeout, late-event drops. | Apache Flink, Kafka Streams, Spark Streaming. | Sliding/tumbling window conveyor with advancing watermark line. |
| **9** | **Batch & DAG Orchestrator** | Coordinates long-running workflows, retries, sagas, and dependency DAGs. | Zombie tasks, scheduler starvation, fan-out OOM. | Apache Airflow, Temporal, Step Functions, Argo. | Multi-node DAG track illuminating active step and saga compensations. |
| **10** | **Distributed Consensus & Coordination** | Leader election, distributed locks, leases, and linearizable cluster metadata (Raft/Paxos). | Split-brain election thrashing, quorum loss, lease expiration cascades. | etcd, Apache ZooKeeper, Consul. | Odd-numbered quorum ring (`3/5` nodes) with crown badge & heartbeat pulses. |
| **11** | **Service Mesh & Sidecar Plane** | Transparent mTLS encryption, L7 traffic shaping, and per-pod telemetry injection. | mTLS handshake CPU spike, xDS config propagation lag, sidecar memory bloat. | Istio, Linkerd, Consul Connect, SPIFFE. | Tightly coupled proxy collar hugging Primitive 1 chassis with green lock badge. |

---

### 5.2 Core Primitives (1–5): Visual Anatomy, Variants & Failure Animations

#### Primitive 1: Compute / Domain Logic (Apps)
* **Visual Geometry (`192 x 144 px` Rounded Steel Frame):**
  * **Outer Telemetry Ring:** Dual arc gauge around top/sides — **CPU Utilization** (`0–100%`, shifts Cyan `#38BDF8` -> Amber `#F59E0B` -> Crimson `#EF4444`) and **Heap Memory Bar** (bottom horizontal bar filling left-to-right).
  * **Core Chamber:** Houses `1..N` worker/execution slots.
* **Technology-Specific Animation Variants:**
  * **Python Services (Async/Worker Pool):** Shows `N` worker coroutines/processes; GIL/CPU-bound tasks show single-slot amber lock contention while async I/O yields cleanly.
  * **Workday OMS (Object Management System):** Renders state-machine transition pills (`Draft -> Submitted -> Approved -> Fulfilled`) inside the chamber as business rules evaluate.
  * **AWS Lambda (Serverless):** Idle state dims to `alpha: 0.35`. Invocation triggers a **400ms amber Cold-Start spin-up ring** before snapping to an **80ms emerald Warm Execution flash**, then fading back if idle.
  * **PLC Scan Cycles (Industrial OT):** Deterministic 3-sector rotating clock dial: `[1. Read Physical Inputs] -> [2. Execute Ladder/ST Logic] -> [3. Write Physical Outputs]`. Fixed deterministic scan tick (e.g., `10ms` cycle); visualizes missed scan deadline if logic overruns sector 2.
* **Failure-Mode Animations:**
  * *CPU Saturation:* Radial CPU arc locks at `100%` crimson, chamber vibrates (`x: +/- 2px` high-frequency oscillation), incoming packets queue outside `IN` port and backpressure upstream.
  * *Memory Leak:* Heap bar rises monotonically across ticks without GC drops; turns flashing orange at `85%`, then triggers violent white-to-red flash (`OOMKilled`), resetting slots to zero and dropping active packets.
  * *Unhandled Exception:* Packet explodes inside slot into red shards; stack-trace badge (`500 / Panic`) pops in Micro view; packet routes to `ERR` port or crashes worker.

#### Primitive 2: Durable State (Databases & Stores)
* **Visual Geometry (`192 x 160 px` Layered Storage Cylinder / Vault):**
  * **Top Tier:** Connection Pool / Request Queue bar (`active / max_conns`).
  * **Middle Tier:** B-Tree / Partition Key index matrix + **Lock Table Indicator** (padlock glyphs).
  * **Bottom Tier:** Disk IOPS throughput bar + **WAL (Write-Ahead Log) Replication Rail** extending toward Replica nodes.
* **Technology-Specific Animation Variants:**
  * **PostgreSQL:** Prominent Row-Lock / MVCC transaction chamber; `BEGIN -> LOCK -> WAL FSYNC -> COMMIT` sequence visible in Meso zoom.
  * **DynamoDB:** Horizontal Partition-Key hash buckets (`PK[0..3]`) + RCU/WCU token bucket gauges; hot partition flashes crimson on `ProvisionedThroughputExceeded`.
  * **Amazon S3:** High-capacity object vault filling level indicator; upload emits an *S3 Event Notification* pulse out of a side event port.
  * **Redis (Persistent AOF/RDB):** Ultra-fast single-threaded command lane with periodic background `BGSAVE` snapshot fork pulse.
* **Failure-Mode Animations:**
  * *Lock Contention:* Two or more transaction packets collide on the same row/key cell; a spinning amber/red padlock locks the cell while subsequent arriving queries stack up behind it (`blocked_queries++`).
  * *Replication Lag:* Primary WAL writes emit packets onto the replication rail faster than Standby consumes them; a growing time-delta badge (`lag: +4.2s`) stretches the rail from teal to warning amber; stale reads from Replica display a ghosted "stale" watermark.
  * *Disk IOPS Limits:* Bottom IOPS meter pins at `100%` red; WAL flush ticks slow down (`timeScale: 0.3`), propagating backpressure directly into Primitive 1 connection pools.

#### Primitive 3: Durable Event Logs / Brokers
* **Visual Geometry (`256 x 160 px` Partitioned Conveyor / Queue Tank):**
  * **Event-Log Mode (Kafka, NATS JetStream):** `K` horizontal lanes (`Partition 0..K-1`). Each lane displays immutable numbered offset blocks (`#101, #102, #103`), a **Producer Head** cursor (right), and a **Consumer Group Offset** cursor (left/trailing).
  * **Queue Mode (SQS, RabbitMQ):** Bounded tank with visible depth bar, in-flight visibility-timeout timers, and an attached red **DLQ Trapdoor**.
* **Technology-Specific Animation Variants:**
  * **Apache Kafka:** Multi-partition lanes with partition-key hash funnel at ingress; Consumer Group rebalance temporarily freezes cursors (`Stop-the-World` amber flash) before reassigning lanes.
  * **Amazon SQS:** Visibility-timeout radial rings tick on in-flight messages; if ACK fails before timeout expires, message snaps back into visible queue.
  * **RabbitMQ:** Explicit *Exchange* (Direct/Topic/Fanout EIP router) mounted upstream of bounded queues.
  * **NATS (Core vs. JetStream):** Ultra-thin zero-buffer fire-and-forget rays for Core NATS vs. persistent disk-notched lanes for JetStream.
* **Failure-Mode Animations:**
  * *Consumer Lag:* Producer Head advances rapidly rightward while Consumer Offset cursor stalls; the widening gap fills with amber/crimson unconsumed blocks and updates a live `lag = head - committed` counter.
  * *Partition Skew (Hot Partition):* Key-hash funnel directs 85% of packets into `Partition 0`, overflowing its lane red while `Partitions 1..3` sit dark/idle.
  * *Poison-Pill Messages:* One crimson jagged packet stalls at the Consumer Offset cursor; consumer pulls it, crashes (red flash), restarts, and pulls the *exact same offset* repeatedly (`Retry 1/3 -> 2/3 -> 3/3`) until intercepted by a **Dead Letter Channel** trapdoor so healthy offsets behind it can resume.

#### Primitive 4: Mediation & Routing (EIP Layer)
* **Visual Geometry (`224 x 144 px` Modular Integration Frame):**
  * Wraps one or more `@viz-eip` operators (Section 4) inside an execution runtime chassis (Thread/Route Pool + Schema Validator + Aggregation Heap).
* **Technology-Specific Animation Variants:**
  * **Apache Camel:** Displays a fluent **Pipes-and-Filters** route track (`from -> transform -> choice -> to`) with per-step Exchange headers visible in Micro zoom.
  * **Workday Studio:** Renders an Assembly canvas (`Mediation -> XSLT/MVEL -> WWS/RaaS Callout`) handling heavy SOAP/XML-to-JSON normalization.
  * **AWS EventBridge:** Renders a high-fan-out **Content-Based Router** rule matrix (`Pattern Match -> Target[1..5]`) with zero-code serverless rule pills.
* **Failure-Mode Animations:**
  * *Schema Drift:* Upstream packet arrives with mutated `Format Indicator` (`v2` vs expected `v1`); prism validator flashes crimson, shatters mapping lines, and diverts packet to *Invalid Message Channel*.
  * *Downstream Timeouts:* Enricher or Scatter-Gather `SIDE_IO` probe stretches out into an unanswered pulsing line; radial timeout ring expires -> `504 Timeout` badge fires -> packet diverts to fallback/DLQ.
  * *Memory Bloat During Large Aggregations:* *Aggregator* `2x3` grid overflows into stacked red overflow pages as correlation IDs remain incomplete; Primitive 4 heap bar spikes toward OOM unless a completion timeout/eviction rule trips.

#### Primitive 5: Edge & Control Plane
* **Visual Geometry (`192 x 160 px` Perimeter Gatehouse + Top Control Rail):**
  * **Data-Plane Gate:** TLS shield ring, AuthN/AuthZ token scanner, Rate-Limiter token bucket, and **Circuit Breaker** mechanical switch (`CLOSED` / `OPEN` / `HALF_OPEN`).
  * **Control-Plane Rail (`z=21`):** Dashed purple **Control Bus** emitting policy/xDS updates and collecting **OpenTelemetry (OTel)** trace spans via **Wire Taps**.
* **Technology-Specific Animation Variants:**
  * **Envoy Proxy:** Inline L7 proxy with live upstream health-check dots, outlier ejection rings, and Circuit Breaker switch.
  * **API Gateway:** Token-bucket rate-limiter gauge + WAF *Message Filter* blocking red malformed requests at ingress.
  * **IAM:** Cryptographic key/policy evaluator flashing `ALLOW` (emerald) or `DENY 403` (crimson) against attached JWT/SigV4 tokens.
  * **OpenTelemetry (OTel):** Non-blocking *Wire Tap* collectors pulling `trace_id / span_id` ribbons from every node into a unified waterfall timeline in `z=50`.
* **Failure-Mode Animations:**
  * *Cascading Retries (Retry Storm):* Downstream latency rises -> Edge clients fire 3x retry clones (`stagger(40)`) -> traffic multiplies exponentially (`1x -> 3x -> 9x`), turning channels solid crimson until **Circuit Breaker** snaps to `OPEN` and sheds load cleanly.
  * *Expired Certs:* TLS handshake ring turns rigid red with broken-lock glyph; *all* ingress packets bounce immediately at the perimeter (`TLS_HANDSHAKE_FAILURE`) with zero downstream traffic.
  * *Misconfigured Routing Rules:* Traffic intended for `v2` port routes into a dead-end `404` sink or circular routing loop (`TTL` decrements rapidly to `0`).

---

### 5.3 Extended Distributed Systems Primitives (6–11): Visual & Failure Specs

To cover complete modern architectures, `@viz-arch` includes six additional research-backed primitives:

| Extended Primitive | Visual Geometry (`PixiJS v8`) | Healthy Motion (`Anime.js v4`) | Failure-Mode Visual Signature |
| :--- | :--- | :--- | :--- |
| **6. Ephemeral Cache & Hot-Tier** *(Redis / Memcached / CDN)* | `160x128` grid of glowing key cells with per-cell TTL decay bars and Hit/Miss split counter. | **Hit:** Packet bounces back in `20ms` emerald flash. **Miss:** Amber arrow drops through to Primitive 2 DB, returns & illuminates cell. | **Cache Stampede:** Hot key TTL hits `0` -> 50 concurrent requests miss simultaneously and slam Primitive 2 DB in a synchronized crimson wave. **Eviction Churn:** LRU cells blink out prematurely. |
| **7. Search & Vector Index** *(OpenSearch / pgvector)* | `192x144` sharded prism (`Shard 0..N`) with background segment-merge gear wheel. | Writes buffer in memory segment -> periodic green NRT refresh tick -> queries fan out across shards and merge top-K hits. | **Segment Merge I/O Spike:** Compaction gears spin red, starving concurrent query beams. **Shard Imbalance:** One shard glows hot while peers stay dim. |
| **8. Stateful Stream Processor** *(Flink / Kafka Streams)* | `224x144` tumbling/sliding window conveyor with advancing dashed **Watermark Line** & embedded state store icon. | Events slot into time windows; as Watermark crosses window boundary, window compresses and emits aggregate downstream. | **Watermark Stall:** One slow partition freezes the Watermark Line, causing open windows to swell red with buffered events until late events drop off the tail. |
| **9. Batch & DAG Orchestrator** *(Airflow / Temporal / Step Functions)* | `224x144` node displaying mini internal DAG (`A -> [B, C] -> D`) with step-progress rings. | Active DAG nodes illuminate sequentially; Temporal/Saga mode highlights reverse compensation arcs on rollback. | **Zombie Task / Starvation:** Worker heartbeat vanishes while slot remains locked amber; downstream DAG edges turn dim/blocked indefinitely. |
| **10. Consensus & Coordination** *(etcd / ZooKeeper / Consul)* | `192x160` circular quorum ring of 3 or 5 nodes; Leader wears gold crown badge and emits periodic heartbeat waves. | Write hits Leader -> heartbeat waves replicate log to followers -> quorum (`3/5`) flashes emerald -> commit ACK returns. | **Split-Brain / Election Thrash:** Network partition line slices ring; minority side loses crown and spins election timers endlessly while writes fail (`NO_QUORUM`). |
| **11. Service Mesh Sidecar** *(Istio / Linkerd)* | `48x144` proxy collar docked flush against Primitive 1 left/right edges with mTLS lock & xDS sync dot. | Intercepts every packet cleanly, wraps with green mTLS shield, and emits OTel span dot upward. | **xDS Propagation Lag:** Control Plane pushes new route, but sidecars update at staggered intervals, causing transient split-routing mismatches. |

---

## 6. Augmented Failure-Mode & Bottleneck Choreography Recipes

Each recipe below is a **self-contained Anime.js v4 + `pixijs/filters` choreography** triggered by L1 simulation thresholds. Instead of writing custom animations per diagram, any scene can invoke these standardized fault injectors:

### 6.1 Recipe A: Backpressure Wave & Bounded Buffer Saturation
* **Trigger:** Downstream Primitive 1/2 queue depth exceeds `80%`.
* **Visual Sequence:**
  1. Downstream buffer gauge transitions `#38BDF8 -> #F59E0B -> #EF4444`.
  2. Upstream channel chevrons reverse subtle pulse (`#EF4444` shockwave traveling *against* flow direction from consumer to producer at `400 px/s`).
  3. Upstream producer throttles emission rate (`stagger` interval doubles) or emits `429` bounce-backs.

### 6.2 Recipe B: Hot Partition Skew -> Consumer Lag -> Poison-Pill Recovery
* **Trigger:** Skewed partition key distribution + malformed payload injection (`isPoison: true`).
* **Visual Sequence:**
  1. `Partition 0` lane in Primitive 3 turns crimson as 80%+ packets funnel into it; `lag` badge ticks upward rapidly.
  2. Poison packet enters Consumer slot -> triggers `GlitchFilter` (`120ms`) + red shake (`x: [-4, 4, -2, 2, 0]`).
  3. Retry counter increments (`1/3`, `2/3`, `3/3`) using a repeating `createTimeline` loop.
  4. On `retry > maxRetries`, **Dead Letter Channel** trapdoor opens downward; poison packet drops into DLQ vault; Consumer Offset cursor jumps `+1` and clears backlog in a fast emerald burst.

### 6.3 Recipe C: Cascading Retry Storm -> Circuit Breaker Trip
* **Trigger:** Primitive 2 IOPS limit slows Primitive 1 responses beyond Edge SLA.
* **Visual Sequence:**
  1. Edge / Service Mesh (`Primitive 5`) detects timeout -> spawns 3 amber retry clones per failed packet.
  2. Channel density triples (`BloomFilter` strength ramps `0 -> 1.8`), amplifying CPU saturation on Primitive 1.
  3. Error rate crosses `50%` threshold -> Circuit Breaker mechanical lever snaps `45deg` to **OPEN (Crimson)**; incoming requests bounce instantly at Edge (`503 Fast-Fail`), allowing Primitive 1 & 2 gauges to cool back to green.
  4. After cooldown timer expires, lever shifts to **HALF-OPEN (Amber)** and admits 1 cyan probe packet; on `200 OK`, lever snaps back to **CLOSED (Emerald)**.

### 6.4 Augmented Shader & Telemetry Mapping (`pixijs/filters` + `z=50`)

| Simulation State | `pixijs/filters` Effect | Augmented `z=50` HUD Overlay |
| :--- | :--- | :--- |
| **`HEALTHY_HOT_PATH`** | Subtle `BloomFilter({ strength: 0.4 })` on active packets. | Live throughput sparkline (`msgs/s`) + green `p99` pill. |
| **`DEGRADED / LAG`** | Amber `OutlineFilter({ thickness: 2, color: 0xF59E0B })`. | Growing `lag` counter + delta badge (`+142% latency`). |
| **`FAULT / POISON / OOM`** | `GlitchFilter` burst (`150ms`) + `ColorMatrixFilter.desaturate()` on failed AZ/node. | Red alert pill + OTel span failure marker + JSON error diff card. |
| **`SPOTLIGHT_FOCUS`** | `alpha: 0.2` dim mask over non-target nodes; target node stays `1.0` with crisp outline. | Leader-line callout box explaining root cause in plain language. |

---

## 7. L0 Declarative Scene DSL & L1 TypeScript Contracts

To build entire systems purely from data, scenes are authored against this strict TypeScript / JSON contract:

```typescript
export type PrimitiveKind =
  | 'compute' | 'durable_state' | 'event_log' | 'mediation_eip' | 'edge_control'
  | 'cache' | 'search_index' | 'stream_processor' | 'batch_dag' | 'consensus' | 'service_mesh';

export type EipPatternKind =
  | 'point_to_point' | 'pub_sub' | 'datatype_channel' | 'dlq' | 'guaranteed_delivery' | 'message_bus'
  | 'content_based_router' | 'message_filter' | 'splitter' | 'aggregator' | 'resequencer'
  | 'scatter_gather' | 'routing_slip' | 'process_manager' | 'translator' | 'normalizer'
  | 'content_enricher' | 'content_filter' | 'claim_check' | 'envelope_wrapper'
  | 'competing_consumers' | 'idempotent_receiver' | 'wire_tap' | 'control_bus' | 'smart_proxy';

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface SceneMeta {
  seed: number;
  fps: 60 | 30;
  resolution: [number, number];
  theme: 'dark-hud' | 'light-print';
  zoomPreset: 'macro' | 'meso' | 'micro';
}

export interface PrimitiveNodeSpec {
  id: string;
  kind: PrimitiveKind;
  variant: string; // e.g. 'kafka', 'postgres', 'workday-oms', 'lambda', 'plc-scan', 'envoy'
  label: string;
  position?: { x: number; y: number }; // Optional; ELKjs auto-computes if omitted
  capacity: {
    maxConcurrency?: number;
    bufferSize?: number;
    partitions?: number;
    iopsLimit?: number;
    ttlMs?: number;
  };
  embeddedEip?: EipNodeSpec[]; // Compose EIP nodes inside Primitive 4 or attach to channels
}

export interface EipNodeSpec {
  id: string;
  pattern: EipPatternKind;
  label: string;
  rule?: string; // e.g. "headers.region == 'EU'" or "xml -> json"
  ports: { in: string[]; out: string[]; err?: string; sideIo?: string; ctrl?: string };
}

export interface ChannelSpec {
  id: string;
  from: string; // "nodeId:port"
  to: string;
  channelType: 'point_to_point' | 'pub_sub' | 'guaranteed' | 'dlq' | 'return_reply' | 'control_bus';
  datatype?: 'JSON' | 'XML' | 'AVRO' | 'PROTO';
  latencyMs: number;
}

export interface FaultInjectionEvent {
  atMs: number;
  durationMs: number;
  targetId: string;
  fault:
    | 'cpu_saturation' | 'memory_leak' | 'unhandled_exception'
    | 'lock_contention' | 'replication_lag' | 'iops_limit'
    | 'consumer_lag' | 'partition_skew' | 'poison_pill'
    | 'schema_drift' | 'downstream_timeout' | 'aggregator_bloat'
    | 'retry_storm' | 'expired_cert' | 'misconfigured_route' | 'cache_stampede';
  intensity: number; // 0.0 to 1.0 deterministic severity
}

export interface AugmentedOverlaySpec {
  otelTracing: boolean;
  hudMetrics: Array<{ targetId: string; metric: 'lag' | 'cpu' | 'heap' | 'rps' | 'p99' | 'dlq_count' }>;
  callouts: Array<{ atMs: number; targetId: string; text: string; zoom: 'macro' | 'meso' | 'micro' }>;
}

export interface UnifiedSceneSpec {
  meta: SceneMeta;
  primitives: PrimitiveNodeSpec[];
  standaloneEip?: EipNodeSpec[]; // Pure @viz-eip nodes outside infra boundaries
  channels: ChannelSpec[];
  faults: FaultInjectionEvent[];
  augmented: AugmentedOverlaySpec;
}
```

---

## 8. PixiJS v8, Anime.js v4 & Augmented Implementation Recipes

### 8.1 Shared `GraphicsContext` Pooling & `RenderGroup` Caching (PixiJS v8)

Share geometry definitions across hundreds of packets and EIP nodes so GPU memory stays flat:

```typescript
import { Container, Graphics, GraphicsContext } from 'pixi.js';

export const PacketContexts = {
  command: new GraphicsContext()
    .poly([0, 0, 40, 0, 48, 16, 40, 32, 0, 32])
    .fill(0x3b82f6)
    .stroke({ width: 2, color: 0x93c5fd }),

  document: new GraphicsContext()
    .roundRect(0, 0, 48, 32, 4)
    .fill(0x10b981)
    .stroke({ width: 2, color: 0x6ee7b7 }),

  event: new GraphicsContext()
    .poly([8, 0, 40, 0, 48, 16, 40, 32, 8, 32, 0, 16])
    .fill(0xf59e0b)
    .stroke({ width: 2, color: 0xfde68a }),
};

export function createStaticTopologyLayer(): Container {
  // Isolate static backdrop/boundaries into a PixiJS v8 RenderGroup for fast GPU caching
  const boundaryLayer = new Container({ isRenderGroup: true });
  boundaryLayer.zIndex = 10;
  return boundaryLayer;
}

export function spawnPacketGlyph(kind: keyof typeof PacketContexts): Graphics {
  const glyph = new Graphics(PacketContexts[kind]);
  glyph.pivot.set(24, 16);
  return glyph;
}
```

### 8.2 Deterministic `createTimeline`, `svg.createMotionPath` & `stagger` (Anime.js v4)

All animations use Anime.js v4 named exports with `autoplay: false`, driven strictly by the virtual clock so scrubbing and video export are frame-exact:

```typescript
import { createTimeline, stagger, svg, engine } from 'animejs';

export interface SplitterChoreographyArgs {
  pathSelector: string;
  childTargets: unknown[];
  parentTarget: unknown;
}

export function buildSplitterTimeline(args: SplitterChoreographyArgs) {
  // Disable automatic RAF loop when scrubbing deterministically from L4 virtual clock
  engine.pauseOnDocumentHidden = true;

  const master = createTimeline({
    autoplay: false,
    defaults: { ease: 'out(3)' },
  });

  const motion = svg.createMotionPath(args.pathSelector, 0);

  master
    // Phase 1: Parent packet traverses ingress path and compresses inside Splitter chamber
    .add(args.parentTarget as any, { ...motion, duration: 700, ease: 'linear' }, 0)
    .add(args.parentTarget as any, { scale: 0.7, alpha: 0, duration: 180 }, 700)
    // Phase 2: N child sub-packets burst out with deterministic 80ms stagger
    .add(
      args.childTargets as any,
      {
        scale: [0.3, 1],
        alpha: [0, 1],
        x: stagger([24, 140], { from: 'first' }),
        duration: 420,
      },
      stagger(80, { start: 860 })
    );

  return master;
}
```

### 8.3 Virtual Clock & Circuit-Breaker FSM Bridge

```typescript
import { Application } from 'pixi.js';

export type BreakerState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export class DeterministicRunner {
  private elapsedMs = 0;
  private readonly fixedDt = 1000 / 60;
  private accumulator = 0;

  constructor(
    private readonly app: Application,
    private readonly timeline: ReturnType<typeof buildSplitterTimeline>,
    private readonly onSimStep: (dtMs: number, tMs: number) => void
  ) {}

  public attachTicker(): void {
    this.app.ticker.add((time) => {
      // PixiJS v8 provides time.deltaMS; clamp spike and step in fixed quanta
      const clampedMs = Math.min(time.deltaMS, 100);
      this.accumulator += clampedMs;
      while (this.accumulator >= this.fixedDt) {
        this.elapsedMs += this.fixedDt;
        this.onSimStep(this.fixedDt, this.elapsedMs);
        this.accumulator -= this.fixedDt;
      }
      this.timeline.seek(this.elapsedMs, true);
    });
  }

  public seek(targetMs: number): void {
    this.elapsedMs = Math.max(0, targetMs);
    this.timeline.seek(this.elapsedMs, true);
  }
}
```

---

## 9. End-to-End Reference System Blueprints

These three full-system scenarios show how `@viz-eip`, `@viz-arch`, and `@viz-aug` combine to visualize real production workloads and their exact failure modes.

### 9.1 Blueprint 1: Enterprise SaaS-to-Stream Pipeline (Workday -> Camel -> Kafka -> Python -> Postgres/Redis)

```mermaid
flowchart LR
    WD["1. Workday OMS\n(Compute)"] -->|"WWS XML"| WDS["4. Workday Studio\n(Normalizer + Mapper)"]
    WDS -->|"Canonical JSON"| EB["4. AWS EventBridge\n(Content-Based Router)"]
    EB -->|"Rule: HR_Event"| CAM["4. Apache Camel\n(Content Enricher + Idempotent)"]
    CAM <-->|"Cache Hit/Miss"| RED["6/2. Redis\n(Cache / Dedup)"]
    CAM -->|"Key: Dept_ID (Skew!)"| KAF["3. Apache Kafka\n(3 Partitions + DLT)"]
    KAF -->|"Competing Consumers"| PY["1. Python Services\n(Worker Pool)"]
    PY -->|"TX + Row Locks"| PG["2. PostgreSQL\n(Primary + Standby)"]
    KAF -.->|"Poison Pill (Retry > 3)"| DLQ["Dead Letter Topic"]
```

* **Animation Storyboard (`0s – 18s`):**
  * `0.0s – 4.0s` *(Healthy Flow):* Workday OMS emits XML Document messages; Workday Studio **Normalizer** translates XML to Canonical JSON; EventBridge **Content-Based Router** directs HR events to Apache Camel, which uses **Content Enricher** + Redis to attach cost-center shards before publishing evenly to Kafka.
  * `4.0s – 9.0s` *(Partition Skew + Consumer Lag):* Fault injection switches partition key to low-cardinality `Dept_ID`. 85% of packets slam `Kafka Partition 0`, turning it crimson while `Partitions 1–2` sit idle; Consumer Lag counter (`z=50` HUD) climbs steeply and PostgreSQL standby **Replication Lag** stretches amber.
  * `9.0s – 14.0s` *(Poison Pill -> DLQ Recovery):* A schema-drifted packet hits the Python worker, causing an **Unhandled Exception** crash loop (`3x` retries). Dead Letter Channel trapdoor opens, quarantines the poison pill into Kafka DLT, advances the offset cursor, and clears the lag wave.
  * `14.0s – 18.0s` *(Micro Zoom Inspection):* Camera zooms to `2.0x` over Apache Camel + DLQ Vault, revealing the exact `before -> after` payload diff and OpenTelemetry span failure trace.

### 9.2 Blueprint 2: Cloud-Native Serverless Edge (Envoy/API GW/IAM -> Lambda -> SQS -> DynamoDB/S3)

* **Primitives Involved:** Primitive 5 (`Envoy`, `API Gateway`, `IAM`, `OpenTelemetry`) -> Primitive 3 (`SQS` + `SQS DLQ`) -> Primitive 1 (`AWS Lambda`) -> Primitive 2 (`DynamoDB`, `S3`) + Primitive 4 (`Claim Check`).
* **Animation Storyboard (`0s – 15s`):**
  * `0.0s – 3.5s`: Incoming HTTPS requests pass API Gateway TLS ring and IAM SigV4 validation (`ALLOW` green). Large media attachments trigger **Claim Check** (heavy blob offloaded to S3; `CHK-104` ticket queued in SQS).
  * `3.5s – 8.0s`: Spike triggers 4 simultaneous **Lambda Cold Starts** (`400ms` amber spin-up rings) followed by warm execution bursts writing to DynamoDB.
  * `8.0s – 12.0s`: DynamoDB hits **Disk/WCU IOPS Limit**, returning throttling errors; upstream Envoy initiates **Cascading Retries**, tripling channel traffic until Envoy **Circuit Breaker** trips to `OPEN` (`503` fast-fail) and protects DynamoDB from collapse.
  * `12.0s – 15.0s`: Cooldown expires -> Envoy enters `HALF_OPEN`, verifies single probe succeeds, and restores `CLOSED` emerald flow.

### 9.3 Blueprint 3: Industrial OT & Stream-to-Lakehouse (PLC Scan Cycles -> NATS -> Aggregator -> Flink/S3)

* **Primitives Involved:** Primitive 1 (`PLC Scan Cycles`) -> Primitive 3 (`NATS JetStream`) -> Primitive 4 (`Apache Camel Normalizer` + `Aggregator`) -> Primitive 8 (`Flink` windowed processor) -> Primitive 7 (`OpenSearch`) & Primitive 2 (`S3`).
* **Animation Storyboard (`0s – 12s`):**
  * `0.0s – 4.0s`: PLC executes deterministic `10ms` 3-sector scan rings (`Input -> Logic -> Output`), emitting high-frequency **Event Messages** into NATS JetStream with **Guaranteed Delivery** disk ticks.
  * `4.0s – 8.0s`: Camel **Splitter/Normalizer** converts proprietary PLC register frames into Avro; **Aggregator** (`2x3` buffer) collects `60` frames per batch. Simulates **Aggregator Memory Bloat** when one PLC drops offline mid-batch before a completion-timeout rule flushes partial windows.
  * `8.0s – 12.0s`: Flink **Stream Processor** advances its Watermark Line across tumbling 5-second windows, emitting compacted telemetry into S3 Parquet objects and OpenSearch shards.

---

## 10. Asset Production Pipeline, Sovereign Tooling & Library Integration

### 10.1 Local-First Sovereign Production Pipeline

To ensure zero external cloud lock-in and deterministic builds on Windows or Linux workstations:

1. **Stencil Authoring (`assets/stencils/*.svg`):** Author clean monochrome SVG paths on a `128x128` viewBox; compile into TypeScript `GraphicsContext` modules at build time (zero network fetch).
2. **Graph Auto-Layout:** Run `@dagrejs/dagre` (for pure `@viz-eip` pipelines) or `elkjs` (for nested multi-primitive `@viz-arch` ports) during L0 compilation.
3. **Headless Video Export (`cmd.exe` / FFmpeg):** Step `DeterministicRunner.seek(frame * dt)` in headless Chromium/Playwright, dump PNG frames, and encode losslessly:

```bat
ffmpeg -framerate 60 -i frames\frame_%05d.png -c:v libx264 -pix_fmt yuv420p -crf 16 out\system_animation.mp4
```

### 10.2 Sovereign & Self-Hosted QOL Tooling Ecosystem

Complementing PixiJS and Anime.js, four open-source, local-first tools accelerate diagram authoring, keyframe tuning, and pipeline automation:

* **Tool Name:** **D2** (`d2lang/d2`)
  * **Usage Intro:** Modern declarative diagramming language with built-in ELK/Dagre/TALA layout engines, LSP, and native animation/MCP support (`v0.10.0`).
  * **The Layman Problem Solved:** Eliminates tedious manual box-dragging when prototyping large 11-primitive topologies before exporting coordinates to PixiJS.
  * **Open Source Status:** Open Source (MPL-2.0).
  * **Active Development Status:** Very active (`v0.10.0`, community-backed under Hack Club fiscal sponsorship with active MCP and animation releases).

* **Tool Name:** **Kroki** (`yuzutech/kroki`)
  * **Usage Intro:** Self-hosted unified HTTP/container gateway rendering Mermaid, D2, PlantUML, and Excalidraw from plain text.
  * **The Layman Problem Solved:** Lets documentation pipelines validate and preview architecture diagrams locally in one Docker container without relying on external SaaS renderers.
  * **Open Source Status:** Open Source (MIT).
  * **Active Development Status:** Active; frequent container and upstream renderer updates.

* **Tool Name:** **Theatre.js** (`theatre-js/theatre`)
  * **Usage Intro:** Visual keyframe timeline studio (`@theatre/studio` + `@theatre/core`) that exports pure JSON animation tracks.
  * **The Layman Problem Solved:** Gives engineers a visual GUI scrubber to fine-tune complex multi-second failure choreographies (e.g., retry storms) without recompiling code for every easing tweak.
  * **Open Source Status:** Open Source (Apache-2.0).
  * **Active Development Status:** Stable baseline (`v0.7.0`) widely maintained in WebGL/creative-coding workflows.

* **Tool Name:** **Motion Canvas** (`motion-canvas/motion-canvas`)
  * **Usage Intro:** TypeScript generator-based vector animation editor (`yield*`) with instant browser timeline preview and frame export.
  * **The Layman Problem Solved:** Provides an alternative pure-coroutine authoring workflow when building linear explainer videos rather than interactive PixiJS simulations.
  * **Open Source Status:** Open Source (MIT).
  * **Active Development Status:** Baseline releases (`v3.17.2`); core maintainer pace has slowed, with active community-driven maintenance/forks.

### 10.3 Cross-Library Integration Contract (Libraries A, B, and C)

* **Binding to Library B (`@viz-aws`):** Library B supplies physical cloud scope containers (`Account -> Region -> VPC -> AZ -> Subnet`) at `z=10`. Library A EIP nodes and `@viz-arch` primitives mount inside those subnets while inheriting AZ-failover dimming (`ColorMatrixFilter`) automatically.
* **Binding to Library C (`@viz-info`):** Every L1 simulation tick emits normalized telemetry events (`{ nodeId, metric, value, timestampMs }`) consumed directly by Library C Big Number Counters, Live Sparklines, and Spotlight Callouts at `z=50`—turning architectural diagrams into live, data-driven observability stories.
