# PixiJS v8 to Layered SVG Parser & UI Architecture (`os_processor_demo`)

This document explains the end-to-end engineering thought process behind extracting, assembling, and interactively inspecting **SVG elements and shape-level layers** from live **PixiJS v8** hardware assets in `os_processor_demo`.

> **Core Implementation Files**
> - Serializer & Layer Model: `src/library/siliconAssets/svgExporter.js`
> - Catalog Bridge & API: `src/library/siliconAssets/index.js` (`exportCatalogAssetToSvg`)
> - Scene Layer Labels: `src/library/siliconAssets/primitives.js`, `cpuAssets.js`, `logicAssets.js`, `busIoAssets.js`
> - Inspector & Export Studio UI: `inspector.html`, `src/ui/assetInspectorPage.js`, `src/styles/inspector.css`

---

## 1. Why Parse the Live PixiJS Scene Graph Instead of Maintaining Duplicate SVGs?

Each of the 45 hardware components in `src/library/siliconAssets/` is procedurally drawn in JavaScript using `PIXI.Container`, `PIXI.Graphics`, and `PIXI.Text` and dynamically changes geometry, colors, labels, and bit-strips based on runtime state (`updateState(patch)`) and animation frames (`tick(dt, elapsed)`).

Hand-authoring 45 separate static SVG files would:
1. Drift out of sync whenever a component's state or layout changes.
2. Fail to reflect custom runtime states (e.g., `STALL` vs `HIT`, `Ring 0` vs `Ring 3`, `EAX=6`, fault spikes).
3. Lack live frame capture during animations.

Instead, because **PixiJS v8** retains all vector drawing instructions inside `graphics.context.instructions` (on the CPU before GPU tessellation), we can walk the live scene graph directly and compile a **1:1 lossless SVG representation** of whatever state the component is currently displaying—in both the browser and headless Node.js tests.

---

## 2. End-to-End Pipeline Overview

```mermaid
flowchart LR
    A["PixiJS Asset Instance<br/>(updateState + tick)"] --> B["Scene Graph Traversal<br/>(Container / Graphics / Text)"]
    B --> C["Instruction Pairing<br/>(Merge fill + stroke by path)"]
    C --> D["Path Normalization<br/>(Strip cursor moveTo, map primitives & arcs)"]
    D --> E["Analytical World Bounds<br/>(Shape, Group, Root viewBox)"]
    E --> F["Hierarchical SVG Model<br/>(Entire SVG + Group & Shape Snippets)"]
    F --> G["Inspector UI<br/>(Live Preview + Highlight Box + Layer Tree Copy)"]
```

---

## 3. Stage 1 — Parsing the Live PixiJS v8 Scene Graph

The entry point `exportAssetToSvg(rootNode, options)` traverses the display tree recursively via `buildNode(node, parentTransform, parentAlpha, isRoot)`.

### 3.1 Visibility, Alpha & Root Origin Normalization
- **Pruning hidden nodes**: Any node with `node.visible === false` or accumulated `alpha <= 0` is skipped so inactive overlays are not leaked into the SVG.
- **Root transform isolation (`isRoot = true`)**: If an asset is positioned on a larger board (`asset.position.set(420, 180)`), we ignore `rootNode.x` / `rootNode.y` at the root level so the exported SVG stays in its own clean local coordinate system rather than shifting off-canvas.
- **Child transforms**: Nested `Container` / `Graphics` / `Text` nodes track accumulated translation (`tx`, `ty`) and emit SVG `transform="translate(...) rotate(...) scale(...)"` attributes via `nodeTransformAttr(node)` when non-identity.

### 3.2 Semantic Layer Naming (`label`)
PixiJS v8 provides a `.label` property on `Container`, `Graphics`, and `Text`. By assigning descriptive labels in `createSiliconModule()` (`primitives.js`) and custom factories (`cpuAssets.js`, `logicAssets.js`, `busIoAssets.js`)—such as `ic-pins`, `module-body`, `header-bar`, `status-led`, `title-label`, `status-badge`, `symbol-schematic`, `subtitle-label`, `gate-schematic`, and `bus-lanes`—the parser automatically produces human-readable `<g id="...">` groups instead of opaque `graphics-1`, `graphics-2` nodes.

### 3.3 Pairing `fill` and `stroke` Instructions
In PixiJS v8, chaining:
```js
gfx.roundRect(0, 0, 174, 78, 6).fill({ color: 0x0d1626 }).stroke({ color: 0x22d3ee, width: 1.5 });
```
pushes **two** entries into `gfx.context.instructions`:
1. `{ action: 'fill', data: { style, path } }`
2. `{ action: 'stroke', data: { style, path } }`

Crucially, both instructions reference the **exact same `GraphicsPath` object** (`next.data.path === cur.data.path`).
- **Lookahead merge**: When `buildNode` sees a `fill` immediately followed by a `stroke` (or `stroke` followed by `fill`) sharing the same `path` reference, it merges them into **one** SVG element (`<rect ... fill="#0d1626" stroke="#22d3ee" stroke-width="1.5" />`) and advances `i += 1`.
- This prevents emitting duplicate overlapping SVG shapes for every bordered box or circle, keeping the Shape Layer tree 1:1 with visual objects.

### 3.4 Normalizing `GraphicsPath` Instructions & PixiJS v8 Gotchas
Inspecting PixiJS v8's `GraphicsPath.instructions` revealed three subtle details handled in `pathToSvgGeometry(graphicsPath)`:

1. **Stray Cursor `moveTo(prevX, prevY)` Before Primitives**:
   - Whenever `gfx.roundRect(...)`, `gfx.circle(...)`, `gfx.rect(...)`, or `gfx.poly(...)` is called after an earlier draw call, PixiJS v8 prepends a cursor `moveTo(prevX, prevY)` instruction into `path.instructions`.
   - `stripLeadingDummyMove(instrs)` detects `[moveTo, <primitive>]` (`instrs.length === 2`) and strips the dummy `moveTo` so shapes serialize as clean semantic `<rect>`, `<circle>`, `<ellipse>`, `<polygon>`, or `<polyline>` tags instead of falling back to `<path d="M prevX prevY ...">`.

2. **Single-Primitive vs. Compound `<path>` Routing**:
   - Single primitives emit native SVG elements (`<rect>`, `<rect rx="...">`, `<circle>`, `<ellipse>`, `<polygon>`, `<polyline>`), applying any embedded `Matrix` (`applyMatrixPoint`).
   - Open `poly(pts, false)` preserves `close === false` as `<polyline>`, whereas closed `poly(pts)` emits `<polygon>`.
   - Multi-command paths (`moveTo`, `lineTo`, `quadraticCurveTo`, `bezierCurveTo`, `arc`, `closePath`, or compound shapes including `roundRect` subpaths) serialize into an SVG `d="..."` attribute (`M`, `L`, `Q`, `C`, `A`, `H`, `V`, `Z`).

3. **Canvas `arc()` to SVG `A` Elliptical Arc Conversion (`arcToSvgSegments`)**:
   - Canvas/Pixi `arc(cx, cy, r, startAngle, endAngle, anticlockwise)` uses radians and a boolean direction flag, whereas SVG `A rx ry x-axis-rotation large-arc-flag sweep-flag x y` uses endpoints and flags.
   - Full `2π` sweeps cannot be represented by a single SVG `A` command (start == end collapses to zero length), so `>= 2π - 1e-5` is split into two `180°` arcs.
   - Partial arcs normalize angular sweep modulo `2π` to compute `largeArc = sweep > π ? 1 : 0` and `sweepFlag = anticlockwise ? 0 : 1`.

### 3.5 `PIXI.Text` to SVG `<text>` Alignment
PixiJS `Text` positions labels using `anchor.x` and `anchor.y` (`0` = top/left, `0.5` = center, `1` = bottom/right), whereas SVG `<text>` positions vertically by its **alphabetic baseline** and relies inconsistently on `dominant-baseline` across Figma, Inkscape, Illustrator, and browsers.
- Horizontal alignment maps directly: `text-anchor="start" | "middle" | "end"`.
- Vertical alignment converts `anchor.y` analytically to an alphabetic baseline offset:
  ```js
  const yBase = (node.y || 0) + (0.85 - ay) * fontSize;
  ```
- Multi-line strings split on `\n` into `<tspan x="..." dy="...">` children.

---

## 4. Stage 2 — Analytical Bounds & Hierarchical Assembly

### 4.1 Why Analytical Bounding Boxes (No DOM `getLocalBounds`)?
In PixiJS v8, calling `container.getLocalBounds()` on a tree containing `PIXI.Text` calls `document.createElement('canvas')` (`CanvasTextMetrics`), which fails in headless Node.js verification scripts and cannot return per-instruction shape bounding boxes.

Instead, `svgExporter.js` computes bounds analytically during traversal:
- **Shapes**: Every primitive and path command expands a `{ minX, minY, maxX, maxY }` accumulator (`expandBounds`) and pads by `strokeWidth * 0.5`.
- **Text**: Estimates width/height from `fontSize`, character count, line count, and `anchor`.
- **Groups & Root**: Parent groups merge child bounds (`mergeBounds`), and the root `viewBox` adds user-configured `padding` around the finalized bounding box so pins, labels, and outer strokes are never clipped.

### 4.2 Dual-Framing Per Layer (`standaloneSvg` vs `tightSvg` vs `markup`)
After `buildNode` produces the tree and root `fullViewBox`, `attachStandaloneSvgs(layer)` walks every group and shape leaf to attach three copyable representations:

1. **`markup` (Raw Tag)**: Just the `<rect .../>`, `<circle .../>`, `<path .../>`, `<text>...</text>`, or `<g>...</g>` fragment for inline SVG editing.
2. **`standaloneSvg` (Asset-Aligned `<svg>`)**: Wraps `layer.markup` inside `<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fullViewBox}">`. Pasting multiple layers into Figma/Illustrator preserves pixel-accurate registration relative to the full component.
3. **`tightSvg` (Tight-Cropped `<svg>`)**: Wraps `layer.markup` using a tight `viewBox` around `layer.bounds` (`±4px` padding) for extracting an isolated icon/sub-element.

---

## 5. Stage 3 — Presenting & Interacting in the UI

The Inspector (`inspector.html` + `src/ui/assetInspectorPage.js`) connects the serialized `svgModel` to four synchronized views:

1. **Live PixiJS Canvas (`#insp-pixi-stage`)**: Runs the real JS asset with `app.ticker`, `updateState`, and live JSON overrides.
2. **Live Vector SVG Preview (`#insp-svg-stage`)**:
   - Injects `svgModel.svg` directly into the DOM and scales display dimensions by the selected zoom (`1x` / `2x` / `3x`).
   - Applies layer visibility filters (`hiddenLayerIds`) by toggling `display: none` on matching `[id="..."]` elements.
   - **Interactive Bounding-Box Highlighting**: Hovering or clicking any row in the Shape Layers tree appends a dashed cyan `<rect>` overlay computed from `node.bounds` directly inside the preview `<svg>` coordinate space, alongside a telemetry bar showing `[tag] name | box | fill | stroke`.
3. **Shape Layers Tree (`#layer-tree-list`)**:
   - Renders collapsible `<g>` layer groups and indented shape/text leaves with color swatches (`fill` + `stroke` border), tag badges (`<rect>`, `<circle>`, `<path>`, `<text>`), geometry summaries, visibility eye toggles, search filtering, and **two direct copy buttons on every row**:
     - `Copy SVG` (`standaloneSvg` or `tightSvg` depending on `#chk-tight-crop`)
     - `Tag` / `<g>` (`markup`)
4. **Entire Element & JS Export Panels**:
   - Entire SVG markup tab + `Copy Entire SVG` + `Download .svg`.
   - JS Export panel (`PixiJS Usage`, `SVG API (JS)`, `Contract JSON`) + `Copy JS` + `Download .js`.
