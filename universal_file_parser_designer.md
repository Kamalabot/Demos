# Universal File Parser Creator, Key-Area Anatomy Visualizer & SVG Extraction Designer

> **Target Architecture**: Client-Side Interactive Web Application (evolving `@viz-eip` and `os_processor_demo`)  
> **Core Stack**: PixiJS v8 · Anime.js v4 · Vite · Web Workers · WebAssembly Parsers · Lossless Vector SVG Exporter  
> **Base References**: `os_processor_demo/svg_file_parser.md` (PixiJS-to-SVG extraction pipeline) & `viz_eip/library_a_eip_visual_design.md` (`L0`–`L4` multi-layer architecture)

---

## Executive Vision

Modern engineering workflows routinely require inspecting, explaining, and diagramming arbitrary file formats—ranging from structured text (`JSON`, `YAML`, `XML`, `CSV`) and source code (`TypeScript`, `Python`, `Rust`, `SQL`) to binary containers (`PNG`, `MP4`, `ZIP`, `ELF`, `WASM`, `Parquet`, `SQLite`, `PDF`, `PCAP`). Traditional tools force developers into fragmented silos: hex editors show raw bytes without structural meaning, text editors show syntax without topology, and manual diagramming tools require hand-drawing every box and arrow.

This specification defines a **Universal File Parser Creator, Anatomy Visualizer & SVG Extraction Studio** (code-named **`@viz-file`**) modeled directly on the multi-layered architecture of **`viz_eip`** and the lossless scene-graph-to-SVG compiler documented in **`os_processor_demo/svg_file_parser.md`**.

Once a user uploads **any file** (or creates a custom parser visually using the built-in **Parser Designer**), the web application:
1. **Identifies and parses** the file locally in sandboxed Web Workers using built-in parsers or user-authored declarative parser grammars.
2. **Highlights the file's Key Areas**—headers, magic bytes, schemas, sections, index tables, payload blocks, cross-references, checksums, and structural anomalies—into a **Universal Intermediate Representation (`UIR`)**.
3. **Assembles an interactive vector hardware/architectural diagram** in **PixiJS v8** using a rich vocabulary of format-aware geometric shapes, orthogonal pointer buses, and animated flow/decoding choreography.
4. **Extracts any part as clean, layered SVG (and JS)**—at the entire-diagram level, key-area region level, component `<g>` group level, or atomic shape layer (`<rect>`, `<circle>`, `<polygon>`, `<path>`, `<text>`)—with real-time bounding-box cross-highlighting across raw bytes/text, key areas, and exported SVG layers.

---

## Table of Contents

1. [Part 1 — Architectural Foundation (`L0`–`L4` Layered Stack)](#part-1--architectural-foundation-l0l4-layered-stack)
2. [Part 2 — Universal Format Detection & Parser Creator / Designer](#part-2--universal-format-detection--parser-creator--designer)
3. [Part 3 — Universal File Format Atlas & Key Areas Revealed Upon Upload](#part-3--universal-file-format-atlas--key-areas-revealed-upon-upload)
4. [Part 4 — Visual Shape Vocabulary & Geometric Encoding Grammar](#part-4--visual-shape-vocabulary--geometric-encoding-grammar)
5. [Part 5 — Shape Assembly Engine & Spatial Layout Solvers](#part-5--shape-assembly-engine--spatial-layout-solvers)
6. [Part 6 — Selective SVG Extraction, Shape-Layer Export & Interactive UI](#part-6--selective-svg-extraction-shape-layer-export--interactive-ui)
7. [Part 7 — Sovereign Local-First Engineering, Testing, Roadmap & Companion Tools](#part-7--sovereign-local-first-engineering-testing-roadmap--companion-tools)

---

## Part 1 — Architectural Foundation (`L0`–`L4` Layered Stack)

Drawing directly from **`viz_eip`** (`SimEngine` + `ContextPool` + `ZLayerManager` + `ViewportRig` + `svgExporter`) and **`os_processor_demo/svg_file_parser.md`**, the system strictly separates **file parsing**, **universal structural modeling**, **deterministic visual simulation**, **PixiJS rendering**, and **SVG/JS extraction** into five clean architectural layers.

### 1.1 Five-Layer Architecture (`L0` to `L4`)

```mermaid
flowchart TD
    U["User Uploads File or Designs Custom Grammar"] --> L0
    subgraph L0["L0: Ingestion & Parser Layer (Web Worker)"]
        SNIFF["4-Tier Magic / Heuristic Detector"]
        PARSE["Built-in or Custom Declarative Parser"]
        UIR["Universal Intermediate Representation (UIR)"]
        SNIFF --> PARSE --> UIR
    end
    subgraph L1["L1: Structural & Playback Engine (Pure JS)"]
        KEY["Key-Area Extractor & Anomaly Detector"]
        SOLVE["Spatial Layout Solver & Trace Router"]
        SIM["Decode-Step Timeline & Packet Flow FSM"]
        KEY --> SOLVE --> SIM
    end
    subgraph L2["L2: Vector Scene Graph (PixiJS v8)"]
        POOL["ContextPool (Shared GraphicsContext Shapes)"]
        ZMAN["ZLayerManager (7 Semantic Planes)"]
        VIEWS["Shape Assemblers (Regions, Nodes, Traces, Text)"]
        POOL --> VIEWS --> ZMAN
    end
    subgraph L3["L3: SVG & JS Extraction Compiler"]
        SER["Scene Graph Serializer (svgExporter)"]
        PAIR["fill+stroke Merge & Path Normalization"]
        BOUNDS["Analytical World Bounds & Dual Framing"]
        SER --> PAIR --> BOUNDS
    end
    subgraph L4["L4: Interactive Studio UI"]
        STAGE["Zoom/Pan Canvas + Live SVG Preview"]
        TREE["Key-Areas Explorer & Shape-Layer Copy Tree"]
        DESIGNER["Visual Parser Creator & Grammar Editor"]
    end
    UIR --> L1
    L1 --> L2
    L2 --> L3
    L3 --> L4
    L1 --> L4
```

### 1.2 Layer Responsibilities & Boundaries

| Layer | Responsibility | Key Modules | Hard Boundary Rule |
| :--- | :--- | :--- | :--- |
| **`L0` Ingestion & Parsing** | Reads file slices (`File.slice()`), detects format via magic bytes + structural sniffing, executes built-in or user-designed parser, emits normalized `FileAnatomyGraph` (`UIR`). | `formatDetector.js`, `parserRegistry.js`, `grammarCompiler.js`, `uirSchema.js` | Runs strictly inside a **Web Worker** with zero DOM/Pixi dependencies; safe for large files via chunked streaming. |
| **`L1` Analysis & Layout** | Extracts **Key Areas** (headers, sections, schemas, payloads, anomalies), computes deterministic bounding boxes, solves non-overlapping coordinates, and routes orthogonal connectors. | `keyAreaAnalyzer.js`, `layoutSolvers.js`, `traceRouter.js`, `decodeTimeline.js` | Pure deterministic TypeScript/JavaScript; 100% testable in `node --test` without WebGL or DOM. |
| **`L2` PixiJS v8 Scene** | Renders semantic shapes using pooled `GraphicsContext` blueprints, assigns `.label` identifiers to every layer, manages 4-tier LOD (`Macro`, `Meso`, `Micro`, `Nano`), and animates decode packets. | `ContextPool.js`, `ZLayerManager.js`, `ShapeAssembler.js`, `ViewportRig.js` | Consumes `L1` layout coordinates only; never runs parser logic or mutates `UIR`. |
| **`L3` SVG & JS Compiler** | Walks the live `L2` PixiJS `Container` tree (extending `os_processor_demo/svg_file_parser.md`), merges `fill`+`stroke`, resolves transforms, computes analytical bounds, and emits full + per-shape SVG & JS bundles. | `svgExporter.js`, `jsBundleBuilder.js`, `svgOptimizer.js` | Produces exact lossless SVG and valid standalone snippets (`standaloneSvg`, `tightSvg`, `markup`) even headless. |
| **`L4` Interactive UI** | Presents the 4-pane Studio: Format/Upload & Parser Designer, Live PixiJS + SVG dual viewport, Key-Area & Hex/AST inspector, and Shape-Layer SVG copy tree. | `studioShell.js`, `keyAreasPane.js`, `parserDesignerPane.js`, `svgLayerTree.js` | Synchronizes hover/selection state across Raw File Slice <-> Key Area <-> Pixi Node <-> SVG Shape Layer. |

### 1.3 The Universal Intermediate Representation (`UIR` / `FileAnatomyGraph`)

To represent **any** file format uniformly—from a 120-byte `JSON` config to a 50 MB `MP4` or `ELF` binary—every parser (`L0`) outputs a standardized `FileAnatomyGraph` JSON structure. Every visual shape, layout solver, key-area card, and SVG export group derives from this single contract.

```json
{
  "schemaVersion": "1.0.0",
  "fileMeta": {
    "name": "sample_payload.png",
    "byteLength": 148290,
    "detectedFormat": "png",
    "formatFamily": "raster-image",
    "confidence": 0.99,
    "detectionMethod": "magic-bytes:89 50 4E 47 0D 0A 1A 0A",
    "encoding": "binary",
    "sha256Prefix": "a94f3c1e"
  },
  "keyAreas": [
    {
      "id": "area_magic",
      "kind": "header_magic",
      "title": "PNG File Signature",
      "importance": "critical",
      "byteRange": { "start": 0, "end": 8 },
      "lineRange": null,
      "summary": "8-byte immutable PNG signature (89 50 4E 47 0D 0A 1A 0A)",
      "shapeHint": "chamfered_seal",
      "accentRole": "amber",
      "fields": [
        { "key": "signature", "value": "89 50 4E 47 0D 0A 1A 0A", "type": "bytes", "offset": 0, "len": 8 }
      ],
      "health": "valid"
    },
    {
      "id": "area_ihdr",
      "kind": "metadata_chunk",
      "title": "IHDR Image Header",
      "importance": "high",
      "byteRange": { "start": 8, "end": 33 },
      "shapeHint": "notched_header_band",
      "accentRole": "cyan",
      "fields": [
        { "key": "width", "value": 1920, "type": "uint32be", "offset": 16, "len": 4 },
        { "key": "height", "value": 1080, "type": "uint32be", "offset": 20, "len": 4 },
        { "key": "bitDepth", "value": 8, "type": "uint8", "offset": 24, "len": 1 },
        { "key": "colorType", "value": "RGBA (6)", "type": "enum", "offset": 25, "len": 1 },
        { "key": "crc32", "value": "0x3F8A12C0", "type": "checksum", "offset": 29, "len": 4 }
      ],
      "health": "valid"
    }
  ],
  "hierarchy": {
    "rootId": "area_root",
    "layoutStrategy": "linear_strip",
    "nodes": [],
    "edges": [
      {
        "id": "edge_ihdr_idat",
        "from": "area_ihdr:OUT",
        "to": "area_idat_0:IN",
        "relation": "governs_dimensions",
        "label": "1920x1080x4B",
        "lineStyle": "solid"
      }
    ]
  },
  "anomalies": [
    {
      "id": "anom_ancillary",
      "severity": "info",
      "areaId": "area_text_0",
      "message": "Uncompressed tEXt metadata chunk (412 bytes) before IDAT stream."
    }
  ],
  "metrics": {
    "compressionRatio": 0.64,
    "entropyBitsPerByte": 7.81,
    "regionCount": 7,
    "pointerCount": 2,
    "parseDurationMs": 4.2
  }
}
```

#### Core `UIR` Entity Definitions
1. **`keyAreas[]`**: The primary semantic sections surfaced immediately upon file upload. Each Key Area owns:
   - Exact source span (`byteRange` for binary, `lineRange` + `columnRange` for text/AST).
   - `importance` (`critical` | `high` | `normal` | `ancillary`), driving visual prominence and `Macro`-level visibility.
   - `shapeHint` (one of the 24 geometric archetypes in [Part 4](#part-4--visual-shape-vocabulary--geometric-encoding-grammar)).
   - `fields[]` (typed decoded values: `uint32be`, `utf8`, `semver`, `crc32`, `offset_ptr`, `timestamp`, `ratio`, `flag_bits`).
   - `health` (`valid` | `warning` | `corrupt` | `encrypted` | `compressed`).
2. **`edges[]`**: Semantic relationships across areas—offset pointers (e.g., ZIP Central Directory -> Local File Header), schema references (JSON `$ref`, SQLite foreign keys), dependency edges (`import` / `CALL`), or structural containment.
3. **`layoutStrategy`**: Recommended spatial solver (`linear_strip`, `nested_treemap`, `section_matrix`, `pointer_dag`, `radial_ring`, or `hybrid_split`).
4. **`anomalies[]`**: Parser-detected defects—truncated EOF, CRC mismatch, magic-byte/extension spoofing, circular references, orphan chunks, high-entropy encrypted blocks, or syntax errors.

---

## Part 2 — Universal Format Detection & Parser Creator / Designer

### 2.1 Four-Tier Format Identification Pipeline

Never trust file extensions alone. When a file is dropped into `@viz-file`, the ingestion worker runs a deterministic 4-tier cascade within `< 15 ms` on the first `64 KB` header slice (plus tail `64 KB` slice for formats like ZIP EOCD, MP4 trailing `moov`, or Parquet footer):

| Tier | Mechanism | Examples | Fallback Behavior |
| :--- | :--- | :--- | :--- |
| **Tier 1: Magic Byte & Trailer Signatures** | Exact byte masks at fixed offsets (or footer offsets `EOF - N`). | PNG (`89 50 4E 47`), ELF (`7F 45 4C 46`), WASM (`00 61 73 6D`), SQLite (`SQLite format 3\0`), PDF (`%PDF-`), Parquet (`PAR1` head + `PAR1` tail), ZIP (`50 4B 03 04` + EOCD `50 4B 05 06`). | Proceeds to Tier 2 if no binary signature matches. |
| **Tier 2: Text BOM & Structural Grammar Sniffing** | Checks UTF-8/16 BOM, printable ASCII ratio, Shannon entropy, and root grammar anchors. | JSON (`{` or `[`), XML/SVG (`<?xml` or `<svg`), HTML (`<!DOCTYPE html`), YAML (`---` / `key: val`), TOML (`[section]`), Markdown (`# `, ` ``` `), CSV/TSV (consistent delimiter variance across first 20 lines). | Proceeds to Tier 3 if ambiguous. |
| **Tier 3: AST & Domain Token Classifiers** | Lightweight lexical scoring across keywords, brackets, and directives. | TypeScript vs JavaScript, Python (`def `, `import `), Rust (`fn `, `impl `), Go (`package `), SQL (`CREATE TABLE`), Graphviz DOT (`digraph`), Mermaid (`flowchart`), `.env` / `.ini`. | Assigns best confidence score; flags ambiguity if `< 0.70`. |
| **Tier 4: User Override & Custom Parser Match** | Matches user-registered **Parser Designer** grammars (custom magic bytes, regex rules, or binary offsets) before falling back to Generic Structural / Entropy / Hex Analyzer. | Proprietary telemetry frames, custom game-asset binaries, internal DSLs, unknown `.dat` blobs. | Unknown binaries always render a **Universal Entropy + String-Table + Chunk-Boundary Anatomy** diagram so no upload ever fails. |

### 2.2 The Visual Parser Creator & Designer Studio

Beyond built-in parsers, `@viz-file` includes an interactive **Parser Creator & Designer**—allowing engineers to build, test, visualize, and export a reusable parser for *any* custom or proprietary format directly in the browser.

```mermaid
flowchart LR
    SAMPLE["Upload Sample File"] --> MODE{"Choose Designer Mode"}
    MODE -->|"Binary / Protocol"| BIN["Binary Struct Designer (Kaitai-Style YAML + Byte Ruler)"]
    MODE -->|"Text / Config / DSL"| TXT["Token & Regex / PEG Rule Designer"]
    MODE -->|"JS Plugin"| SDK["Live Sandboxed JS Parser Editor"]
    BIN --> TEST["Live Parse Against Sample Bytes"]
    TXT --> TEST
    SDK --> TEST
    TEST --> MAP["Visual Shape & Key-Area Mapper"]
    MAP --> PREV["Real-Time PixiJS + SVG Preview"]
    PREV --> EXP["Export Parser Pack (.json / .ksy / .js + .svg)"]
```

#### Mode A: Declarative Binary Struct Designer (Kaitai-Style Schema + Interactive Byte Ruler)
Users can highlight byte ranges on an uploaded binary sample and define fields visually or via declarative YAML/JSON:
- **Primitive Types**: `u1`, `u2le`/`u2be`, `u4le`/`u4be`, `u8le`/`u8be`, `s1`–`s8`, `f32le`/`f64le`, `ascii`, `utf8`, `bytes[N]`, `bitfield(N)`.
- **Dynamic Lengths & Loops**: `size: "header.payloadLength"`, `repeat: "eos"` (until end of stream), `repeat-expr: "header.chunkCount"`, `terminator: 0x00`.
- **Conditional Switches & Offsets**: `if: "chunkType == 'IDAT'"`, `pos: "footer.indexOffset"` (automatically generates an orthogonal **pointer edge** in the `UIR` diagram!).
- **Inline Checksum Validators**: `checksum: "crc32"` / `"adler32"` / `"sha256"`—automatically stamps a verified seal or fault polygon on the rendered shape!

```yaml
# Example: Custom Telemetry Packet created in Parser Designer
meta:
  id: custom_sensor_frame
  magic: "53 45 4E 53" # "SENS"
  endian: le
  layoutStrategy: linear_strip
keyAreaMappings:
  header: { shapeHint: notched_header_band, accentRole: amber, importance: critical }
  samples: { shapeHint: waveform_ribbon, accentRole: cyan, importance: high }
  crc: { shapeHint: checksum_seal, accentRole: emerald, importance: normal }
seq:
  - id: magic
    type: bytes[4]
    area: header
  - id: version
    type: u2
    area: header
  - id: sample_count
    type: u2
    area: header
  - id: samples
    type: f32
    repeat-expr: sample_count
    area: samples
  - id: crc32
    type: u4
    validate: crc32(0..offset)
    area: crc
```

#### Mode B: Text / Delimited / AST Grammar Designer
For custom logs, configs, or DSLs:
- **Line/Block Matchers**: Define named regex or delimiter rules (`sectionHeader`, `keyValue`, `timestampedEvent`, `blockStart`/`blockEnd`, `comment`).
- **Scope Nesting Rules**: Stack-based indentation or brace-matching (`{ ... }`, `BEGIN ... END`) automatically builds the `hierarchy` tree (`nested_treemap` or `pointer_dag`).
- **Live Highlighting**: Typing a regex immediately highlights matched tokens on the uploaded sample and previews the assembled SVG blocks on the right.

#### Mode C: Custom Parser Plugin SDK (JavaScript Worker Module)
Every built-in and user-created parser conforms to one clean interface:
```js
export const CustomParserPlugin = {
  id: 'my_format_v1',
  displayName: 'Custom Format v1',
  extensions: ['.cbin', '.dat'],
  detect(headerBytes, textSample, fileMeta) {
    // Return confidence 0..1
    return headerBytes[0] === 0x53 && headerBytes[1] === 0x45 ? 0.98 : 0.0;
  },
  async parse(streamReader, context) {
    // Read slices deterministically via streamReader.slice(offset, length)
    // Return FileAnatomyGraph (UIR)
  },
};
```

### 2.3 Open Source Parser & Visualization Ecosystem (Verified OSS Stack)

Following a **sovereign, client-side, Open Source Software (OSS) first** policy, `@viz-file` builds on actively maintained, permissive open-source foundations (no proprietary cloud APIs required):

| Role | Recommended OSS Package | License | Repository & Active Status | Purpose in `@viz-file` |
| :--- | :--- | :--- | :--- | :--- |
| **2D WebGL/Canvas Renderer** | `pixi.js` (`v8.x`) | MIT | `pixijs/pixijs` — actively maintained | Hardware-accelerated `GraphicsContext` pooling, crisp text, multi-plane `ZLayerManager`. |
| **Motion & Choreography** | `animejs` (`v4.x`) | MIT | `juliangarnier/anime` — actively maintained | Timeline playback, packet/decode easing, micro-pulse transitions. |
| **Compression & Archives** | `fflate` (`v0.8.3+`) | MIT | `101arrowz/fflate` — actively maintained | ~8 KB ultra-fast ZIP/ZIP64, GZIP, Zlib, and DEFLATE stream inspection in Web Workers. |
| **Code & Language ASTs** | `web-tree-sitter` | MIT | `tree-sitter/tree-sitter` — actively maintained | Wasm-compiled incremental AST parsing for JS/TS, Python, Rust, Go, C/C++, SQL, JSON, HTML. |
| **YAML Parsing** | `yaml` (`v2.x+`) | ISC | `eemeli/yaml` — actively maintained | Zero-dependency YAML 1.1/1.2 AST parser preserving comments, anchors, and aliases. |
| **CSV/Delimited Streaming** | `papaparse` | MIT | `mholt/PapaParse` — actively maintained | RFC 4180 streaming delimited parser with Web Worker chunking and malformed-row recovery. |
| **PDF Structure & Streams** | `pdfjs-dist` | Apache-2.0 | `mozilla/pdf.js` — actively maintained | Extracts PDF catalog, page tree, XRef offsets, fonts, and embedded stream metadata locally. |
| **Declarative Binary Schemas** | `kaitai-struct` | MIT / GPLv3 (compiler) / MIT (runtime) | `kaitai-io/kaitai_struct` — actively maintained | Industry-standard `.ksy` binary grammar compilation to JS parsers for 100+ binary formats. |

*(All optional heavy Wasm parsers—such as `web-tree-sitter` grammars and `pdfjs-dist`—are lazy-loaded on demand only when a matching file is uploaded.)*

---

## Part 3 — Universal File Format Atlas & Key Areas Revealed Upon Upload

When a user uploads **any** file, `@viz-file` immediately surfaces its **Key Areas**—the structurally meaningful regions of that specific format—with exact byte/line ranges, decoded summaries, health badges, and interactive shape assemblies. Below is the complete specification across **10 format families (40+ concrete formats)**.

### Family 1: Structured Data & Serialization Formats

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **JSON** (`.json`) | UTF-8 + root `{` or `[` | 1. **Root Container** (Object/Array type, total depth, key count)<br/>2. **Top-Level Branches / Sections** (weighted by subtree byte size)<br/>3. **Schema Inference Table** (field types, nullability, enum clusters)<br/>4. **Repeated Array Clusters** (homogeneous vs polymorphic item shapes)<br/>5. **Reference / ID Keys** (`$ref`, `id`, `parentId`, URLs) | Nested containment (`parent -> child`), `$ref` pointer arcs, foreign-key ID links across arrays. | Duplicate keys, trailing commas, extreme nesting depth (`> 32`), inconsistent array schemas, NaN/Infinity tokens. |
| **JSONL / NDJSON** (`.jsonl`) | Multi-line valid JSON objects per `\n` | 1. **Record Stream Header & Count**<br/>2. **Schema Drift Timeline** (keys added/removed across records)<br/>3. **Record Type Buckets** (grouped by discriminator key e.g. `type`/`level`)<br/>4. **Outlier / Malformed Line Markers** | Sequential record flow, schema-version transition edges. | Corrupt JSON line numbers, abrupt schema mutations, oversized single-line spikes. |
| **YAML** (`.yaml`, `.yml`) | `---` doc markers / indent `key: val` | 1. **Multi-Document Stream Split** (`---` boundaries)<br/>2. **Anchors (`&name`) & Aliases (`*name`) Registry**<br/>3. **Merge Keys (`<<:`) Resolution Map**<br/>4. **Hierarchy & Scalar Types** (multiline blocks `\|`, `>`, tags `!!`)<br/>5. **Comment Clusters** | Anchor-to-alias reuse arcs (`&base` -> `*alias`), document boundaries. | Circular aliases, tab indentation errors, Norway problem (`no`/`off` coerced to boolean), duplicate keys. |
| **TOML** (`.toml`) | `[table]` / `[[array.of.tables]]` | 1. **Root Globals**<br/>2. **Named `[Table]` Blocks**<br/>3. **`[[Array of Tables]]` Repeated Cards**<br/>4. **Inline Tables & Datetime Literals** | Dotted namespace hierarchy (`tool.poetry.dependencies`). | Redefined tables, mixed array types (older TOML), unquoted key violations. |
| **XML** (`.xml`, `.plist`, `.csproj`) | `<?xml` or `<tag ...>` | 1. **XML Prolog & Encoding (`<?xml ...?>`)**<br/>2. **Namespace (`xmlns:*`) Registry**<br/>3. **Element DOM Tree & Attribute Density**<br/>4. **CDATA / Processing Instructions / Comments** | Namespace prefix bindings, `id` -> `idref` cross-links, parent-child containment. | Unclosed tags, undeclared namespace prefixes, XXE `<!ENTITY>` declarations. |
| **Protobuf** (`.proto` & wire `.pb`) | `syntax = "proto3";` or varint wire tags | 1. **Syntax & Package / Options Header**<br/>2. **Message Definitions & Field Numbers**<br/>3. **Enum & `oneof` Union Gates**<br/>4. **Service / RPC Endpoints** *(or wire-tag field distribution for raw `.pb`)* | `message` composition edges, `rpc Request -> Response` flows. | Reserved/colliding field tags, missing `required` fields (proto2), unknown wire types. |
| **MessagePack / CBOR / Avro** | Type-byte headers / `Obj\x01` Avro magic | 1. **Container Header / Embedded Avro Schema JSON**<br/>2. **Codec & Sync Marker Blocks** (Avro 16-byte sync)<br/>3. **Typed Value Map / FixMap / Array Payload**<br/>4. **String / Binary Blob Regions** | Sync marker framing, schema-to-datum field bindings. | Truncated varints, sync-marker corruption, trailing unread bytes. |

### Family 2: Tabular, Columnar & Embedded Database Formats

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **CSV / TSV** (`.csv`, `.tsv`) | Consistent delimiter counts + RFC 4180 quotes | 1. **Dialect & Delimiter Profile** (`,`, `\t`, `;`, quote char, CRLF/LF)<br/>2. **Header Column Strip** (inferred type, null %, cardinality)<br/>3. **Row Density & Sample Window**<br/>4. **Outlier / Jagged Rows** (column count mismatch) | Column foreign-key candidates (matching value sets across ID columns). | Ragged row lengths, unclosed quotes, encoding mojibake, mixed date/number formats in a column. |
| **Apache Parquet** (`.parquet`) | `PAR1` at offset 0 AND `EOF - 4` | 1. **Leading Magic (`PAR1`)**<br/>2. **Row Group Wafers (`RowGroup 0..N`)**<br/>3. **Column Chunks & Data Pages** (encoding: RLE/DICTIONARY/PLAIN, codec: SNAPPY/ZSTD)<br/>4. **Thrift Footer (`FileMetaData`) + Schema Tree**<br/>5. **Trailing Magic (`PAR1`)** | Footer `ColumnMetaData.data_page_offset` -> Column Chunk pointers. | Missing trailing `PAR1`, huge dictionary fallbacks, skewed Row Group sizes, unaligned page offsets. |
| **Apache Arrow / Feather** (`.arrow`, `.ipc`) | `ARROW1` magic + FlatBuffer IPC | 1. **IPC Magic & Schema Message** (fields, nullability, types)<br/>2. **RecordBatch Blocks** (validity bitmap + offset + data buffers)<br/>3. **Dictionary Batches**<br/>4. **Footer Index** | Schema field -> RecordBatch buffer alignment pointers. | Unaligned 8/64-byte buffers, schema/batch count mismatch. |
| **SQLite Database** (`.sqlite`, `.db`) | `SQLite format 3\0` | 1. **100-Byte Database Header** (page size, encoding, schema cookie, freelist count)<br/>2. **`sqlite_schema` Master Catalog** (tables, indexes, triggers, views)<br/>3. **B-Tree Interior & Leaf Page Map** (table vs index pages)<br/>4. **Overflow & Freelist Page Pools** | Foreign-key ER edges (`table.fk -> target.pk`), index-to-table B-tree pointers. | Freelist bloat (fragmentation), schema corruption, invalid page size, locked WAL sidecar hints. |
| **Excel Workbook** (`.xlsx`) | ZIP containing `[Content_Types].xml` + `xl/workbook.xml` | 1. **OPC Package Manifest (`[Content_Types].xml`)**<br/>2. **Workbook & Sheet Registry**<br/>3. **Shared Strings Pool (`sharedStrings.xml`)**<br/>4. **Styles & Formatting Matrix**<br/>5. **Formula Dependency Graph** (`=SUM(...)` cross-sheet refs) | Cross-sheet formula references, sheet -> sharedStrings index lookups. | Circular formula cycles, `#REF!`/`#VALUE!` cached errors, bloated unused cell formatting ranges. |

### Family 3: Source Code, ASTs & Binary Executables

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **Source Code (JS/TS, Python, Rust, Go, C/C++, SQL)** | Lexical / Tree-sitter parse | 1. **Imports / Dependencies Gate**<br/>2. **Top-Level Declarations** (Classes, Structs, Functions, Traits, Interfaces)<br/>3. **Control-Flow & Complexity Hotspots** (cyclomatic depth per function)<br/>4. **Exports / Public API Surface**<br/>5. **Comments / Docstrings / TODOs** | Call graph edges (`fnA -> fnB`), module import graph, class inheritance / trait impl links. | Syntax errors (`ERROR` AST nodes), unused imports/vars, deep nesting (`> 5`), giant god-functions. |
| **WebAssembly** (`.wasm`) | `00 61 73 6D` + version `01 00 00 00` | 1. **WASM Magic & Version**<br/>2. **Type Signatures Section (`0x01`)**<br/>3. **Import & Export Tables (`0x02`, `0x07`)**<br/>4. **Linear Memory & Globals (`0x05`, `0x06`)**<br/>5. **Code Body (`0x0A`) & Data Segments (`0x0B`)**<br/>6. **Custom Sections (`0x00`: `name`, `sourceMappingURL`)** | `Import` -> `Function` -> `Export` index wiring; `Table` indirect call edges. | Missing start/export, unbounded memory growth, oversized custom debug sections. |
| **ELF Executable / SO** (`.elf`, `.so`, `.o`) | `7F 45 4C 46` | 1. **ELF Header** (Class 32/64, Endian, ABI, Machine ISA, Entrypoint `e_entry`)<br/>2. **Program Headers (Segments)**: `PT_LOAD` (`R-X`, `RW-`), `PT_DYNAMIC`, `PT_INTERP`<br/>3. **Section Headers**: `.text`, `.rodata`, `.data`, `.bss`, `.plt`, `.got`<br/>4. **Dynamic Symbol & String Tables** (`.dynsym`, `.dynstr`) | Entrypoint -> `.text` segment; `.plt` -> `.got` -> external `NEEDED` shared libs. | Executable stack (`PT_GNU_STACK` RWE), missing RELRO/NX/PIE, stripped symbols, overlapping segments. |
| **PE / COFF** (`.exe`, `.dll`) | `4D 5A` (`MZ`) + `50 45 00 00` (`PE\0\0`) | 1. **DOS Stub & `e_lfanew` Pointer**<br/>2. **COFF File Header & Optional Header** (ImageBase, EntryPoint RVA, ASLR/DEP flags)<br/>3. **Data Directories** (Import/Export/Resource/TLS/Reloc)<br/>4. **Section Table** (`.text`, `.rdata`, `.data`, `.rsrc`) | `e_lfanew` -> PE Header; Import Address Table (`IAT`) -> DLL function edges. | High-entropy packed sections (`UPX`/obfuscated), disabled ASLR/DEP, TLS callback hooks. |
| **Mach-O** (`.dylib`, macOS bins) | `FE ED FA CF` / `CF FA ED FE` / `CA FE BA BE` | 1. **Fat Universal Binary Header** (x86_64 vs arm64 slices)<br/>2. **Mach Header & `LC_*` Load Commands**<br/>3. **Segments (`__TEXT`, `__DATA`, `__LINKEDIT`)**<br/>4. **Code Signature (`LC_CODE_SIGNATURE`) & Dyld Info** | Slice offsets, dylib `LC_LOAD_DYLIB` dependencies. | Unsigned/ad-hoc code signature, missing hardened runtime. |
| **Source Maps** (`.js.map`) | JSON with `"version": 3` & `"mappings"` | 1. **Header (`version`, `file`, `sourceRoot`)**<br/>2. **Original `sources[]` & `names[]` Pools**<br/>3. **VLQ `mappings` Line-to-Original Matrix**<br/>4. **Inlined `sourcesContent[]` Footprint** | Generated line/col -> original source file/line mapping arcs. | Missing `sourcesContent`, empty/broken VLQ segments, size bloat from embedded sources. |

### Family 4: Vector Graphics, Documents & 3D Geometry

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **SVG** (`.svg`) | `<svg` root + SVG namespace | 1. **Root Canvas (`viewBox`, `width`/`height`)**<br/>2. **`<defs>` Reusable Assets** (`gradients`, `clipPath`, `filters`, `symbols`)<br/>3. **Layer Group Hierarchy (`<g>`)**<br/>4. **Primitive & Path Inventory** (`<path>`, `<rect>`, `<circle>`, `<text>`)<br/>5. **Embedded `<style>` / `<script>`** | `<use href="#...">`, `fill="url(#grad)"`, `clip-path="url(#...)"` reference wires. | Inline `<script>` XSS vectors, broken `#id` refs, unoptimized redundant `<path>` nodes, missing `viewBox`. |
| **PDF** (`.pdf`) | `%PDF-1.x` + `%%EOF` | 1. **Header & PDF Version**<br/>2. **Document Catalog & Page Tree (`/Root` -> `/Pages` -> `/Page`)**<br/>3. **Cross-Reference Table (`xref`) / XRef Stream**<br/>4. **Embedded Fonts, Images & Content Streams**<br/>5. **Incremental Updates & Digital Signatures** | `startxref` -> `xref` -> indirect object (`12 0 obj`) reference graph. | Incremental shadow edits, JavaScript `/JS` actions, broken XRef offsets, encrypted `/Encrypt` dictionary. |
| **glTF / GLB** (`.gltf`, `.glb`) | `glTF` magic (`0x46546C67`) or JSON `"asset": {"version": "2.0"}` | 1. **GLB Header & Chunk Frames (`JSON` + `BIN`)**<br/>2. **Scene & Node Transform Hierarchy**<br/>3. **Meshes, Primitives & PBR Materials**<br/>4. **Buffers, BufferViews & Accessors** (vertex/index strides)<br/>5. **Animations & Skins** | Node -> Mesh -> Material -> Texture -> Image -> BufferView -> Buffer chain. | Unindexed high-poly meshes, missing normals/tangents, oversized uncompressed textures. |
| **STL / OBJ / DXF** | `solid ` / `v ` + `f ` / `SECTION` | 1. **Header / Units / Coordinate Bounds (AABB)**<br/>2. **Layers / Groups / Materials (`mtllib`)**<br/>3. **Vertex / Normal / Face Buffers**<br/>4. **Entity Types** (`LINE`, `ARC`, `POLYLINE` in DXF) | Material-to-face group assignments; block `INSERT` -> `BLOCK` defs (DXF). | Non-manifold edges, degenerate zero-area triangles, NaN vertices, flipped winding. |

### Family 5: Raster Images & Video Containers

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **PNG** (`.png`) | `89 50 4E 47 0D 0A 1A 0A` | 1. **8-Byte Signature**<br/>2. **`IHDR` Dimensions & Color Mode**<br/>3. **Ancillary Chunks** (`PLTE` palette, `gAMA`, `iCCP`, `tEXt`/`iTXt`)<br/>4. **`IDAT` Compressed Pixel Stream Blocks**<br/>5. **`IEND` Trailer** | `PLTE` -> indexed pixel `IDAT`; CRC-32 validation per chunk. | CRC-32 mismatch, trailing data hidden after `IEND`, invalid chunk ordering. |
| **JPEG** (`.jpg`, `.jpeg`) | `FF D8 FF` (SOI) | 1. **`SOI` (`FF D8`) & `APP0`/`APP1` (EXIF/XMP/GPS Metadata)**<br/>2. **`DQT` Quantization Tables**<br/>3. **`SOF0`/`SOF2` Frame Dimensions & Subsampling (4:4:4 vs 4:2:0)**<br/>4. **`DHT` Huffman Tables**<br/>5. **`SOS` Entropy Scan Data & `EOI` (`FF D9`)** | `SOF` components -> `DQT`/`DHT` table IDs. | Stripped vs intact GPS/EXIF PII, appended payload after `EOI`, progressive vs baseline scan markers. |
| **WebP / GIF** | `RIFF....WEBP` / `GIF87a` or `GIF89a` | 1. **Container Header (`RIFF`/`GIF` Logical Screen)**<br/>2. **Global/Local Color Tables or `VP8`/`VP8L` Codec Frames**<br/>3. **Animation Control (`ANIM`/`ANMF` or `GraphicControlExt`)**<br/>4. **Metadata (`EXIF`, `ICCP`, `XMP`)** | Frame timeline sequence & disposal/blend links. | Loop-count anomalies, alpha/mask chunk mismatches, oversized frame delays. |
| **MP4 / ISO-BMFF** (`.mp4`, `.mov`) | Size + `ftyp` box | 1. **`ftyp` Brand Compatibility Box**<br/>2. **`moov` Movie Metadata Tree** (`mvhd`, `trak` Video/Audio, `mdia`, `stbl` sample tables)<br/>3. **`mdat` Media Payload Silo** (bytes share %)<br/>4. **Seek & Fragment Boxes** (`moof`, `sidx`, `free`) | `stco`/`co64` chunk offsets pointing directly into `mdat` byte spans! | `moov` placed after `mdat` (non-faststart streaming), audio/video timescale drift, orphan boxes. |

### Family 6: Audio & Signal Waveforms

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **WAV** (`.wav`) | `RIFF....WAVE` | 1. **`RIFF` Header & Total Size**<br/>2. **`fmt ` Audio Spec** (PCM/IEEE float, channels, sample rate, bit depth)<br/>3. **Metadata (`LIST`/`INFO`, `bext`)**<br/>4. **`data` Sample Silo + Waveform Envelope** | `fmt ` block-align & byte-rate governing `data` chunk duration. | Truncated `data` size vs actual EOF, non-PCM compressed `wFormatTag`. |
| **MP3 / FLAC** | `ID3` / `FF FB` sync / `fLaC` | 1. **Tag Header (`ID3v2` frames / `VORBIS_COMMENT`)**<br/>2. **Stream Info** (`STREAMINFO` MD5, sample rate, bitrate, VBR `Xing`/`VBRI`)<br/>3. **Audio Frame / Seektable Strips** | `SEEKTABLE` / `Xing` TOC -> frame byte offsets. | Desynced frame headers, broken MD5 (FLAC), massive embedded album-art bloat. |
| **MIDI** (`.mid`) | `MThd` + `MTrk` | 1. **`MThd` Header** (format 0/1/2, track count, PPQN ticks)<br/>2. **`MTrk` Track Lanes** (tempo map, note density, program changes)<br/>3. **Meta Events** (lyrics, time/key signature) | Tempo/clock events synchronizing multi-track note lanes. | Running-status anomalies, missing `End of Track` (`FF 2F 00`). |

### Family 7: Archives, Compression & Container Images

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **ZIP / JAR / APK** (`.zip`) | `50 4B 03 04` + EOCD `50 4B 05 06` | 1. **Local File Headers & Compressed Payloads**<br/>2. **Directory Hierarchy & Compression Methods** (`STORED`, `DEFLATE`, `ZSTD`)<br/>3. **Central Directory Index (`CD`)**<br/>4. **End of Central Directory (`EOCD` / `ZIP64`)** | `EOCD` -> `Central Directory` -> `Local File Header` offset arrows! | Path traversal (`../` filenames), zip-bomb compression ratios (`> 100:1`), Local vs CD header discrepancies. |
| **TAR / GZIP / Zstd** | `ustar` @ 257 / `1F 8B` / `28 B5 2F FD` | 1. **Codec Frame Header** (GZIP flags, mtime, OS; Zstd window size)<br/>2. **TAR 512-Byte POSIX/PAX Headers** (mode, uid/gid, size, typeflag)<br/>3. **Payload Blocks & Double-Zero EOF** | Sequential archive member chain; hardlink/symlink edges. | Checksum mismatch in TAR header, trailing garbage after GZIP `ISIZE`/`CRC32`. |
| **OCI / Docker Image Tarball** | TAR with `manifest.json` / `oci-layout` | 1. **Image Manifest & Config JSON** (env, entrypoint, arch)<br/>2. **Ordered Layer Stack (`sha256:*` tarballs)**<br/>3. **Whiteout (`.wh.*`) & File Diff Impact** | `manifest.json` -> `config` + `layers[]` SHA-256 content-addressable links. | Unsquashed secret files deleted in later layers (still recoverable in earlier layer!), multi-GB layer spikes. |

### Family 8: Networking, HTTP & Telemetry

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **PCAP / PCAPNG** | `D4 C3 B2 A1` / `0A 0D 0D 0A` | 1. **Section & Interface Description Blocks (`SHB`, `IDB`)**<br/>2. **Protocol Stack Breakdown** (L2 Eth -> L3 IP -> L4 TCP/UDP -> L7 TLS/HTTP/DNS)<br/>3. **Conversation / 5-Tuple Flows**<br/>4. **Packet Timeline & Inter-Arrival Gaps** | Client <-> Server flow edges, TCP handshake/retransmit markers. | TCP retransmissions, RST storms, truncated snaplen packets, cleartext credentials. |
| **HAR (HTTP Archive)** | JSON `{ "log": { "entries": [...] } }` | 1. **Creator & Pages Timeline**<br/>2. **Waterfall Requests** (DNS, TLS, TTFB, Download phases)<br/>3. **Status & MIME Breakdown**<br/>4. **Cookies / Auth Headers Audit** | `initiator` / `Referer` / redirect `301`/`302` chains. | `4xx`/`5xx` bursts, slow TTFB bottlenecks, unredacted `Authorization` / `Cookie` tokens. |
| **OpenTelemetry OTLP / Logs** | OTLP JSON (`resourceSpans`) / Syslog | 1. **Resource & Service Identity**<br/>2. **Trace -> Parent Span -> Child Span Waterfall**<br/>3. **Span Events, Attributes & Status Codes**<br/>4. **Log Severity Clusters** | `traceId` + `parentSpanId` -> `spanId` causal DAG! | Orphan spans (missing parent), error status cascades, high-cardinality attribute explosions. |

### Family 9: Markup, Knowledge Graphs & Diagrams

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **Markdown** (`.md`) | Headings, fences, frontmatter `---` | 1. **YAML/TOML Frontmatter**<br/>2. **Heading Outline Tree (`H1`–`H6`)**<br/>3. **Fenced Code Blocks (by language)**<br/>4. **Links, Images & Task Lists** | Internal anchor links (`#section`), cross-file references. | Broken local asset links, skipped heading levels, unclosed code fences. |
| **HTML** (`.html`) | `<!DOCTYPE html>` / `<html>` | 1. **`<head>` Metadata, Scripts & Stylesheets**<br/>2. **Semantic DOM Landmark Regions** (`header`, `nav`, `main`, `aside`, `footer`)<br/>3. **External Resource & Asset Links**<br/>4. **Interactive Forms & Accessibility Landmarks** | `<link>`, `<script src>`, `<a href>`, `<label for>` wiring. | Missing `alt`/landmark attributes, render-blocking scripts, inline event handlers. |
| **DOT / Mermaid / GraphML** | `digraph` / `flowchart` / `<graphml>` | 1. **Graph Header & Direction (`TD`/`LR`)**<br/>2. **Subgraphs / Clusters**<br/>3. **Node Degree & Centrality Ranking**<br/>4. **Directed / Undirected Edge Adjacency** | Full node-to-node topological graph. | Disconnected orphan nodes, cyclic dependencies, syntax/quoting errors. |

### Family 10: Scientific, Bioinformatics & Ledger Formats

| Format | Detection Anchor | Key Areas Revealed Upon Upload | Relationships & Edges | Anomalies Detected |
| :--- | :--- | :--- | :--- | :--- |
| **HDF5 / NetCDF** | `89 48 44 46 0D 0A 1A 0A` / `CDF\x01` | 1. **Superblock & Root Group (`/`)**<br/>2. **Hierarchical Groups & Soft/External Links**<br/>3. **Datasets (DType, Shape Tensor, Chunking/Compression)**<br/>4. **Attributes Metadata** | Group hierarchy + dataset-to-dimension-scale links. | Unchunked giant datasets, broken soft links. |
| **FASTA / FASTQ / VCF** | `>seq` / `@read` + `+` / `##fileformat=VCFv4` | 1. **Header & Reference / Contig Definitions**<br/>2. **Sequence / Read Count & Length Histogram**<br/>3. **GC Content & Phred Quality Distribution** (`FASTQ`)<br/>4. **Variant Filter & Genotype Matrix** (`VCF`) | Contig -> Variant position mapping; paired-end read links. | Length/quality string mismatch (FASTQ), non-standard bases, unsorted VCF positions. |
| **Generic Unknown Binary** | Fallback when Tiers 1–4 don't match | 1. **0–256B Header Hex & Printable Strings Scan**<br/>2. **Sliding-Window Shannon Entropy Strip** (detects plaintext vs compressed vs encrypted blocks)<br/>3. **Repeating Stride / Record Periodicity Detector**<br/>4. **Embedded Magic Sub-Signature Scanner** (finds embedded PNG/ZIP/JSON inside blobs!) | Offset pointers heuristic (`uint32` values `< fileLength`) -> target regions. | High-entropy obfuscation zones, embedded polyglot headers. |

---

## Part 4 — Visual Shape Vocabulary & Geometric Encoding Grammar

Inspired by how **`viz_eip`** encodes 65 integration patterns with distinct GregorGram glyphs and **`os_processor_demo`** encodes 45 silicon hardware modules with pins, bit strips, and dials, `@viz-file` defines **24 reusable geometric archetypes**. Users and parsers never see monotonous identical boxes; every structural role has a distinct, unmistakable silhouette.

### 4.1 The 24 Reusable Shape Archetypes

Every archetype is implemented as a pooled `PIXI.Graphics` + `PIXI.Text` assembly with clean `.label` tags so `svgExporter.js` exports crisp `<rect>`, `<circle>`, `<ellipse>`, `<polygon>`, `<polyline>`, and `<path>` elements.

| # | Archetype ID (`shapeHint`) | Visual Silhouette & PixiJS Geometry | Semantic File Role | Internal Sub-Shapes / Telemetry |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `chamfered_seal` | Octagonal/chamfered badge (`poly` with clipped corners) + inner lock ring (`circle`) | **Magic Bytes / File Signature** | Hex signature strip, lock/verified dot, version tag. |
| **2** | `notched_header_band` | Rounded chassis (`roundRect`) + top dark header bar + left vertical accent pill | **File Header / Superblock** | 2-column `key: value` mini badges + size/endian readout. |
| **3** | `wafer_stack` | Vertically stacked horizontal wafers (`roundRect` strips separated by 3px air gaps) | **Row Groups / Container Layers / Sections** | Per-wafer fill meter (`drawLevelBar`) showing byte share %. |
| **4** | `nested_treemap` | Proportional outer container enclosing recursively packed tiled sub-boxes | **JSON / XML / DOM / WASM Hierarchies** | Breadcrumb header + child-count pill + heat-tint by byte weight. |
| **5** | `kv_socket_strip` | Two-column slotted card with left key chips and right typed value pins | **Metadata / Attributes / EXIF / ENV** | Color-coded type dots (string=cyan, num=emerald, bool=amber, null=slate). |
| **6** | `chunk_rail` | Contiguous horizontal track segmented by vertical tick dividers + sliding offset needle | **RIFF / PNG / MP4 / WAV Chunk Sequence** | Byte offset ruler (`0x00`..`EOF`), chunk-size proportional widths. |
| **7** | `vault_silo` | Cylinder (`ellipse` cap + `rect` body + bottom `ellipse` + 2 mid-rings) | **Compressed / Binary Payload Silos (`IDAT`, `mdat`, SQLite)** | Compression ratio arc gauge + entropy bar. |
| **8** | `diamond_router` | Rotated diamond (`poly`) with 1 input port left and multi-branch ports right | **Index / Directory / XRef / B-Tree Router** | Entry count badge + active lookup pointer dot. |
| **9** | `compression_funnel` | Asymmetric trapezoid (`poly`) wide on left, narrow on right (`>`) | **DEFLATE / Zstd / Snappy / Codec Transform** | Raw-size vs compressed-size ratio readout (`3.4x`). |
| **10** | `fault_sawtooth` | Jagged notched polygon (`poly` with broken edge) in crimson `#fb7185` | **Corrupted Chunk / Truncated EOF / Syntax Error** | Warning triangle (`!`), expected vs actual byte diff. |
| **11** | `pinout_matrix` | IC-package body with top/bottom/left/right metallic edge pins (`drawPins`) | **ELF / PE / WASM Imports, Exports & Symbols** | Port LEDs (`R`, `W`, `X` permission lamps). |
| **12** | `waveform_ribbon` | Bounded CRT screen (`roundRect`) containing symmetric mirror bar/polyline envelope | **WAV / MP3 / FLAC Audio & Signal Streams** | Sample rate + channel pills (`48kHz · 2ch`). |
| **13** | `permission_shield` | Concentric radar rings (`circle`) + heraldic shield polygon | **Signatures / Certificates / Security Flags (NX/ASLR/TLS)** | Pass/fail indicator ring + flag bit-strip. |
| **14** | `merkle_pyramid` | Layered binary tree of small hash nodes (`circle`/`rect`) converging to root hash | **Checksums / Content-Addressed DAG / Block Proofs** | Root hash prefix + verified green connecting edges. |
| **15** | `conveyor_strip` | Horizontal capsule track with animated `>>>` chevron ticks | **NDJSON / PCAP / Log Event Streams** | Throughput/record rate gauge + outlier pips. |
| **16** | `string_ledger` | Indexed 2-column table box (`[idx | literal]`) with row dividers | **String Pool / `sharedStrings` / `.dynstr` / `names[]`** | Total entries + deduplication savings %. |
| **17** | `swatch_palette` | 4×2 or 8×2 color chip grid (`roundRect` cells filled with actual parsed colors) | **PNG `PLTE` / GIF Palette / SVG `<defs>` Colors** | Hex tooltip labels on hover + alpha indicator. |
| **18** | `tensor_grid` | 2D tiled matrix with coordinate axis ticks (`[N × M]`) | **HDF5 Datasets / Arrow Batches / Source Map VLQ** | DType badge (`float32`), shape dims, sparsity meter. |
| **19** | `waterfall_bars` | Horizontal Gantt bars staggered along a time axis (`t=0 .. T`) | **HAR HTTP Requests / OTLP Trace Spans** | Phase-colored sub-segments (DNS, TLS, Wait, Body). |
| **20** | `fsm_dial` | 4-quadrant rotary dial (`circle` + `arc` segments + pointer needle) | **Parser State / Codec Mode / Compression Stage** | Active phase indicator dot. |
| **21** | `bitfield_strip` | 8-cell or 16-cell glowing LED row (`[1][0][1][1]...`) | **Header Flags / Bitmasks / Color Type Bits** | Bit-index labels (`b7..b0`) + active high/low voltage color. |
| **22** | `schema_gate` | Archway / airlock frame with dual sliding doors | **Schema Validator / Type Boundary / `oneof` Union** | Pass/reject counter pills. |
| **23** | `checksum_seal` | Scalloped/circular stamp with inner check/cross path | **CRC-32 / Adler-32 / SHA-256 Integrity Trailer** | Computed vs expected hex digest comparison. |
| **24** | `entropy_heatmap` | Continuous horizontal barcode strip colored from cool slate (low entropy) to hot amber/rose (high entropy) | **Unknown Binary / Packed Section / Encrypted Block Detector** | Mean entropy (`0.0–8.0 bits/byte`) + threshold marker. |

### 4.2 Visual Encoding Channels (Color, Stroke, Port Sockets & LOD)

To guarantee instant readability across any file format without reading paragraphs of text:

1. **Semantic Color Tokens (`Dark HUD` default + `Light Print` theme)**:
   - **Cyan (`#22d3ee`)**: Structural containers, headers, AST declarations, metadata definitions.
   - **Emerald (`#34d399`)**: Validated checksums, payloads, data values, clean decoded streams.
   - **Amber (`#fbbf24`)**: Magic signatures, entrypoints, index/directory routers, offset pointers.
   - **Violet (`#a78bfa`)**: Virtual/symbolic references (`$ref`, foreign keys, imports, namespaces, transforms).
   - **Rose (`#fb7185`)**: Anomalies, CRC mismatches, syntax errors, packed/encrypted alerts, dead/orphan blocks.
   - **Slate (`#64748b`)**: Padding, alignment nulls, free pages, comments, ancillary data.

2. **Stroke & Connector Grammar**:
   - **Solid `2px` trace**: Mandatory structural sequence or parent-child ownership (`Header -> Payload`).
   - **Dashed `1.5px` trace (`6,4`)**: Indirect offset pointer or symbolic lookup (`CentralDirectory -> LocalHeader`, `XRef -> Obj`, `$ref`).
   - **Double-rail `4px` glow trace**: High-volume data stream (`mdat`, `IDAT`, `RowGroups`).
   - **Jagged crimson trace**: Broken reference or out-of-bounds offset.

3. **4-Tier Semantic Level of Detail (LOD)** *(matching `viz_eip/src/pixi/viewportRig.js`)*:
   - **`Macro` (`zoom < 0.55x`)**: High-level silhouette, category color, and byte-share proportion only; hides dense text to prevent aliasing.
   - **`Meso` (`0.55x – 1.45x`)**: Default inspector view—shows header titles, key-area badges, internal schematic shapes, and port sockets.
   - **`Micro` (`1.45x – 2.5x`)**: Reveals per-field decoded values, offset numbers, bitfield strips, and inline rule/type annotations.
   - **`Nano / Hex` (`> 2.5x`)**: Reveals byte-level hex/ASCII strip previews and individual instruction/token markers directly inside the node.

---

## Part 5 — Shape Assembly Engine & Spatial Layout Solvers

Transforming a `FileAnatomyGraph` (`UIR`) into a non-overlapping, readable diagram requires deterministic **Shape Assembly** and **Spatial Layout Solvers** in Layer `L1` before PixiJS (`L2`) renders anything.

### 5.1 Component-Level Shape Assembly Grammar

Every Key Area node is assembled from composable sub-layers inside a named `PIXI.Container` (`label: "area:<id>"`), guaranteeing clean `<g>` groups for SVG export:

```
PIXI.Container (label: "area:<id>", position: {x, y})
 ├── PIXI.Graphics (label: "drop-shadow")        // Grounded ambient shadow rect
 ├── PIXI.Graphics (label: "ic-pins")            // Optional edge pins (for binaries/sections)
 ├── PIXI.Graphics (label: "chassis")            // Outer body + border + header band + accent bar
 ├── PIXI.Graphics (label: "status-led")         // Health indicator circle (valid/warn/corrupt)
 ├── PIXI.Text     (label: "title-label")        // Area title
 ├── PIXI.Text     (label: "offset-badge")       // Byte range (0x00..0x24) or line range (L1..L48)
 ├── PIXI.Container(label: "internal-schematic") // Archetype-specific Graphics & micro-labels
 │    ├── PIXI.Graphics (label: "archetype-art") // e.g., wafer_stack, vault_silo, waveform_ribbon
 │    └── PIXI.Text...                           // Decoded key values (gated by LOD tier)
 ├── PIXI.Container(label: "ports")              // Standardized IN / OUT / PTR / ERR port sockets
 └── PIXI.Text     (label: "footer-summary")     // Size, compression ratio, or anomaly count
```

#### Assembly Sizing Rules
- **Minimum Width / Height**: `180 × 84 px` for compact badges (`chamfered_seal`, `checksum_seal`); `240–320 × 110–160 px` for data-rich nodes (`wafer_stack`, `kv_socket_strip`, `pinout_matrix`).
- **Proportional Scaling (Byte/Line Weighting)**: For linear containers (`PNG`, `MP4`, `WAV`, `ZIP`), node width or internal wafer bar width scales logarithmically (`w = baseW + log2(1 + byteRatio * 15) * scaleW`) so a `50 MB mdat` block looks visibly larger than a `24 B ftyp` header without squeezing the header to unreadable 1-pixel width.

### 5.2 The Five Spatial Layout Solvers (`L1`)

Based on `UIR.hierarchy.layoutStrategy`, `layoutSolvers.js` picks the optimal deterministic layout algorithm:

```mermaid
flowchart TD
    UIR["FileAnatomyGraph (UIR)"] --> STRAT{"layoutStrategy?"}
    STRAT -->|"linear_strip"| S1["1. Linear Byte-Offset Strip Solver<br/>(PNG, WAV, MP4, ZIP, Binary Frames)"]
    STRAT -->|"nested_treemap"| S2["2. Squarified Nested Treemap Solver<br/>(JSON, YAML, XML, HTML, SVG, GLTF)"]
    STRAT -->|"section_matrix"| S3["3. Multi-Column Section Matrix Solver<br/>(ELF, PE, WASM, Parquet, SQLite, XLSX)"]
    STRAT -->|"pointer_dag"| S4["4. Sugiyama / Layered Orthogonal DAG Solver<br/>(Code ASTs, OTLP Traces, PCAP, DOT)"]
    STRAT -->|"radial_ring"| S5["5. Concentric Header & Orbital Ring Solver<br/>(Permissions, Certificates, Bitfields)"]
    S1 & S2 & S3 & S4 & S5 --> ROUTE["Orthogonal PCB / Manhattan Trace Router"]
    ROUTE --> CHECK["Zero-Overlap & Port-Anchor Conformance Guard"]
```

#### 1. Linear Contiguous Strip Solver (`linear_strip`)
- **Best for**: `PNG`, `JPEG`, `WAV`, `MP4`, `TAR`, `ZIP`, custom binary packets.
- **Assembly**: Places `keyAreas` left-to-right along a horizontal **Byte Address Bus** (`y = 140`, wrapping cleanly onto row 2 if `> 5` chunks) with an aligned **Byte Ruler** underneath (`0x00` -> `EOF`).
- **Pointer Arcs**: Footer indices (`ZIP EOCD/CD`, `MP4 moov -> mdat`) route cleanly along an upper **Pointer Return Bus** (`y = 40`) or lower **Offset Channel** (`y = 320`) using orthogonal 90° bends so traces never cut across chunk interiors.

#### 2. Squarified Nested Treemap / Containment Solver (`nested_treemap`)
- **Best for**: `JSON`, `YAML`, `XML`, `HTML`, `SVG`, `TOML`, `glTF`.
- **Assembly**: Uses a squarified treemap / padded box-packing algorithm where parent containers (`Object`, `<svg>`, `<g>`, `Scene`) physically enclose their child regions with `14 px` header padding and `8 px` inner gutters.
- **Cross-Links**: Symbolic edges (`$ref`, YAML `*alias`, SVG `url(#id)`) route across container borders as dashed violet traces with via dots at crossings.

#### 3. Multi-Column Section Matrix Solver (`section_matrix`)
- **Best for**: `ELF`, `PE`, `Mach-O`, `WASM`, `Parquet`, `SQLite`, `XLSX`, `PDF`.
- **Assembly**: Organizes components into 3 semantic vertical columns:
  - **Column 1 (`x = 60`)**: File Header, Magic Seal, Catalog / Schema / Tables (`IHDR`, `ELF Header`, `sqlite_schema`, `Parquet Schema`).
  - **Column 2 (`x = 420`)**: Structural Directory / Index / Segments (`xref`, `Program Headers`, `RowGroups`, `B-Tree Pages`, `Imports`).
  - **Column 3 (`x = 800`)**: Raw Payloads, External Refs, & Footer/Checksums (`IDAT`, `.text`/`.data`, `sharedStrings`, `EOCD`).
- **Channel Alleyways**: Preserves `100 px` vertical routing channels between columns so dozens of pointer arrows fan out cleanly without overlapping text.

#### 4. Layered Orthogonal DAG Solver (`pointer_dag`)
- **Best for**: Source Code Call/Import Graphs, `OpenTelemetry OTLP` spans, `HAR` waterfalls, `PCAP` flows, `Mermaid`/`DOT`.
- **Assembly**: Topological rank assignment (`rank = longestPathFromRoots`), barycentric crossing minimization per rank, and horizontal alignment.

#### 5. Concentric Header & Orbital Ring Solver (`radial_ring`)
- **Best for**: Deep header bitfield/permission breakdowns, cryptographic certificates, or single-packet micro-inspection.
- **Assembly**: Places the primary `permission_shield` / `chamfered_seal` at `(cx, cy)` and distributes decoded flag/field satellites evenly at `angle = -π/2 + (2π * i) / N`.

### 5.3 Orthogonal Trace Routing & Zero-Overlap Verification
Adapted directly from `os_processor_demo/tests/verifyLayoutAndAssets.mjs` and `viz_eip/src/pixi/channelView.js`:
1. Every edge originates at an exact **port socket coordinate** (`OUT`, `PTR`, `REF`, `ERR`) on the source box boundary and terminates at a target port socket (`IN`, `SIDE_IO`).
2. **Obstacle-Aware Orthogonal Routing**: Segments move strictly horizontally or vertically (`dx === 0 || dy === 0`). If a straight line intersects any `KeyArea` bounding box interior, the router steps outward into the nearest horizontal/vertical gutter (`channelMargin = 24 px`).
3. **Via Jump / Bridge Markers**: Whenever two orthogonal pointer traces must cross, the renderer draws a crisp PCB jump-arc / solder-via dot and logs it for layout diagnostics.

---

## Part 6 — Selective SVG Extraction, Shape-Layer Export & Interactive UI

Building directly on the serialization architecture in `os_processor_demo/svg_file_parser.md` and `viz_eip/src/augmented/svgExporter.js`, `@viz-file` upgrades SVG extraction from single components to **multi-level file anatomy extraction**.

### 6.1 Extending `svgExporter.js` with Format-Aware Semantic Tagging

When `exportFileAnatomyToSvg(rootContainer, uir, options)` walks the assembled PixiJS `L2` scene graph:
1. **`fill` + `stroke` Pairing**: Consecutive instructions sharing the exact `GraphicsPath` object merge into a single `<rect>`, `<circle>`, `<ellipse>`, `<polygon>`, `<polyline>`, or `<path>` element.
2. **Cursor `moveTo` Stripping**: Removes PixiJS v8's prepended cursor `moveTo(prevX, prevY)` before primitives so simple shapes never degrade into `<path>`.
3. **SVG `arc()` Normalization**: Converts Canvas radians + `anticlockwise` into SVG `A rx ry ...` commands, splitting `2π` circles into two 180° arcs and deduplicating redundant `L sx sy` start moves.
4. **Analytical Bounds & Accumulative Transform Wrapping**: Computes world bounding boxes analytically (no DOM required) and records `ancestorTransforms` on every node so copying a nested port socket or sub-shape preserves its exact coordinates in both `standaloneSvg` and `tightSvg`.
5. **UIR Semantic Metadata Attributes**: Optionally embeds lightweight attributes on `<g>` groups (`data-uir-id="area_ihdr"`, `data-byte-range="8..33"`, `data-format="png"`) for downstream programmatic tooling (toggleable `"Clean Design SVG"` vs `"Metadata-Annotated SVG"`).

### 6.2 Four Granularities of SVG & JS Export

Users can copy or download at **four distinct levels**:

| Granularity Level | What Gets Exported | Copy Formats Available | Typical Use Case |
| :--- | :--- | :--- | :--- |
| **1. Entire File Anatomy** | Complete assembled diagram (all Key Areas + connectors + byte ruler + backdrop). | `Copy Entire SVG`, `Download .svg`, `Copy JS Scene Code` | Architecture docs, README diagrams, technical blog posts, slide decks. |
| **2. Key Area / Region Group** | One entire semantic section (e.g., `IHDR Header`, `ZIP Central Directory`, `ELF .text Section`) including its chassis, schematic, ports, and labels. | `Copy Area SVG` (aligned or tight-cropped), `Copy <g>`, `Copy Area JS` | Extracting one reusable diagram card from an uploaded file. |
| **3. Sub-Layer Group** | One structural layer inside a Key Area (`chassis`, `internal-schematic`, `ports`, `ic-pins`, `lod-meso`). | `Copy Layer SVG`, `Copy <g>` | Editing or restyling just the schematic or pins in Figma/Illustrator. |
| **4. Atomic Shape / Text Leaf** | One individual `<rect>`, `<circle>`, `<ellipse>`, `<polygon>`, `<path>`, or `<text>` element. | `Copy Shape SVG` (`standaloneSvg` or `tightSvg`), `Copy Tag` (`<path .../>`) | Grabbing a single icon, cylinder, dial arc, or badge element cleanly. |

### 6.3 Four-Pane Interactive Studio Layout & Cross-Highlighting Triad

```
+---------------------------------------------------------------------------------------------------+
| @VIZ-FILE // UNIVERSAL PARSER CREATOR, KEY-AREA VISUALIZER & SVG STUDIO                           |
| [Upload File] [Load Sample v] [Mode: Anatomy | Parser Designer] [Theme: Dark HUD] [Export All]   |
+---------------------+-------------------------------------------+---------------------------------+
| PANE 1:             | PANE 2:                                   | PANE 3 / 4 (Tabbed Right Dock): |
| KEY AREAS & SOURCE  | LIVE DUAL VIEWPORT                        |                                 |
|                     |  [PixiJS Live Stage]  [Vector SVG View]   | Tab A: KEY AREA INSPECTOR       |
| Format Badge: PNG   |  Zoom: 1x 2x 3x | LOD: Meso | Sync Frame  |  - Decoded Fields Table       |
| 99% Magic Match     |  +-------------------------------------+  |  - Byte Range / Health Status   |
|                     |  | [Magic] ---> [IHDR] ---> [IDAT]     |  |  - Anomaly Diagnostics          |
| Key Areas List:     |  |              | (dashed highlight)   |  |                                 |
| [!] Magic (0..8)    |  |   +---[Selected Shape Box]---+      |  | Tab B: JS & SVG EXPORT STUDIO   |
| [*] IHDR (8..33)    |  |   |  x=16 y=8 w=1920 h=1080  |      |  |  - JS Export (Usage / SVG API)  |
| [ ] PLTE (none)     |  |   +--------------------------+      |  |  - Entire SVG / Area SVG Copy   |
| [*] IDAT x4 (142KB) |  +-------------------------------------+  |  - Shape Layers Tree:           |
| [ ] IEND (Trailer)  |                                           |     v <g> area-ihdr [Copy SVG]  |
|                     | Bottom Drawer (Collapsible):              |       v <g> chassis [SVG][<g>]  |
| Anomalies (1):      |  Raw Hex / Text / AST Viewer              |         [rect] 240x120 [SVG][Tag]
| - Uncompressed tEXt |  00000000: 89 50 4E 47 0D 0A 1A 0A ...    |       v <g> schematic [SVG][<g>]
+---------------------+-------------------------------------------+---------------------------------+
```

#### The Synchronized Cross-Highlighting Triad
Whenever the user hovers or clicks **any** item in **any** pane, all three representations synchronize instantly:
1. **Hover/Click in Key Areas List (Pane 1)** -> highlights the corresponding hex/text bytes in the Bottom Drawer, focuses/pulses the `PixiJS` node in Pane 2, and highlights its `<g>` bounding box in the SVG Preview + Shape Layers Tree.
2. **Hover/Click a Shape Row in Shape Layers Tree (Pane 4)** -> draws a glowing dashed `#22d3ee` highlight `<rect>` around that exact shape's `bounds` inside the SVG Preview, displays `[tag] summary | bounds | fill | stroke`, and reveals its copyable snippet.
3. **Click Bytes / Lines in Raw Source Drawer** -> resolves the enclosing `KeyArea` by `byteRange` / `lineRange` and highlights the matching visual node and decoded field row.

---

## Part 7 — Sovereign Local-First Engineering, Testing, Roadmap & Companion Tools

### 7.1 Performance & Security Guardrails for Arbitrary File Uploads
- **100% Client-Side Sovereign Processing**: Files **never** leave the user's browser; all sniffing, parsing, decompression, and SVG extraction run in-memory inside dedicated Web Workers.
- **Chunked Windowed Reading (`File.slice`)**: Even for multi-gigabyte `MP4`, `Parquet`, `PCAP`, or `TAR` uploads, `L0` parsers read only header/footer/index tables (`< 4 MB`) on initial load and stream payload regions lazily on demand.
- **Decompression Bomb Protection (`fflate`)**: Enforces configurable max expansion budgets (e.g., `64 MB` per archive member) and flags suspicious `> 100:1` compression ratios as `anomalies[]` before full inflation.
- **XSS-Safe SVG Export & Preview**: All extracted text nodes pass through `escapeXml()`, and SVG `<script>` or `on*` event attributes inside uploaded SVGs are flagged as security anomalies and never executed in the preview DOM.

### 7.2 Deterministic Conformance & Testing Matrix
Modeled on `os_processor_demo/tests/verifySvgExport.mjs` and `viz_eip/tests/simEngine.test.js`, every release must pass headless `node --test` checks covering:
1. **Format Sniffer Golden Corpus**: 40+ fixture headers/trailers verifying `> 0.90` detection accuracy and zero false positives when extensions are renamed/spoofed.
2. **`UIR` & Custom Grammar Compiler Tests**: Verifying binary struct offsets, endianness, CRC validation, and pointer edge resolution.
3. **Zero-Overlap & Orthogonal Trace Conformance**: Verifying all 5 layout solvers produce 0 overlapping boxes, 0 non-orthogonal trace segments, and 0 loose port endpoints.
4. **Lossless SVG Round-Trip Audit**: Verifying every one of the 24 shape archetypes and sample files from all 10 format families exports valid `<svg>` with 0 `NaN`, 0 empty `d=""` paths, and preserved `ancestorTransforms` on nested `standaloneSvg` / `tightSvg` copies.

### 7.3 Phased Implementation Roadmap

| Phase | Milestone | Core Deliverables |
| :---: | :--- | :--- |
| **Phase 1** | **Core `UIR` + `svgExporter` + Shape Kit** | Unified `FileAnatomyGraph` schema, 24 PixiJS v8 geometric archetypes (`ContextPool`), and generalized `svgExporter.js` with `data-uir-*` metadata and transform-preserving shape copy. |
| **Phase 2** | **Text, Data & Code Parsers** | `JSON`, `JSONL`, `YAML`, `TOML`, `XML`, `SVG`, `CSV`, `Markdown`, and `web-tree-sitter` ASTs + `nested_treemap` and `pointer_dag` layout solvers. |
| **Phase 3** | **Binary Container & Media Parsers** | `PNG`, `JPEG`, `WAV`, `MP4`, `ZIP` (`fflate`), `WASM`, `ELF`, `PE`, `SQLite`, `Parquet`, `PDF` (`pdfjs-dist`), `PCAP` + `linear_strip` and `section_matrix` solvers. |
| **Phase 4** | **Visual Parser Creator & Designer** | Interactive Kaitai-style Binary Struct Designer, Regex/PEG Text Grammar Builder, Live Byte Ruler mapper, and `.js`/`.ksy` parser pack export. |
| **Phase 5** | **4-Pane Studio Polish & Cross-Highlight** | Synchronized Raw Hex/Text <-> Key Areas <-> PixiJS/SVG Viewport <-> Shape-Layer Copy Tree + CLI/headless batch SVG generator. |

### 7.4 Reference Local Development Setup (Windows CMD First)

When scaffolding the future `@viz-file` Vite project on Windows:

```cmd
cd /d d:\gitFolders\Demos
mkdir viz_file
cd /d d:\gitFolders\Demos\viz_file
npm init -y
npm install pixi.js animejs fflate yaml papaparse web-tree-sitter pdfjs-dist
npm install -D vite
```

Run the dev server and headless conformance tests:

```cmd
npx vite
node --test tests/*.test.js
npx vite build
```

### 7.5 Hidden QOL Sovereign Companion Tools for File & SVG Engineering

For teams building, inspecting, and validating parsers and exported SVGs locally without cloud dependencies:

- **Tool Name:** **Kaitai Struct Web IDE**
  - **Usage Intro:** Browser-based visual binary format designer and live hex-to-struct inspector powered by `.ksy` YAML definitions.
  - **The Layman Problem Solved:** Eliminates tedious manual byte-offset counting when reverse-engineering undocumented binary headers and protocols.
  - **Open Source Status:** Open Source (GPLv3 IDE/compiler, MIT/Apache-2.0 runtimes — `kaitai-io/kaitai_struct_webide`).
  - **Active Development Status:** Actively maintained (`kaitai-io` organization).

- **Tool Name:** **ImHex**
  - **Usage Intro:** GPU-accelerated, local-first hex editor with a built-in C-like pattern language, entropy visualizer, and node-based data processor.
  - **The Layman Problem Solved:** Turns unreadable multi-megabyte binary dumps into color-coded decoded structs, bookmarks, and entropy maps.
  - **Open Source Status:** Open Source (GPLv2 — `WerWolv/ImHex`).
  - **Active Development Status:** Actively maintained with frequent releases.

- **Tool Name:** **SVGOMG (SVGO GUI)**
  - **Usage Intro:** Local/self-hostable interactive frontend for SVGO that cleans, minifies, and previews SVG path precision in real time.
  - **The Layman Problem Solved:** Shrinks verbose exported vector graphics for production web apps while letting you visually verify no path detail was lost.
  - **Open Source Status:** Open Source (MIT — `jakearchibald/svgomg`).
  - **Active Development Status:** Open source; built on actively maintained `svg/svgo`.

- **Tool Name:** **FQ (Format Query)**
  - **Usage Intro:** `jq`-style CLI inspector and decoder for binary formats (MP4, PNG, ELF, Mach-O, PCAP, ZIP, FLAC, Protobuf).
  - **The Layman Problem Solved:** Lets developers query deeply nested binary fields from the terminal just like querying JSON with `jq`.
  - **Open Source Status:** Open Source (MIT — `wader/fq`).
  - **Active Development Status:** Actively maintained with regular format additions and commits.

- **Tool Name:** **Tree-sitter Playground**
  - **Usage Intro:** Local interactive syntax-tree viewer and S-expression query tester running Tree-sitter grammars via WebAssembly.
  - **The Layman Problem Solved:** Instantly exposes the exact AST nodes and token spans a compiler sees for any snippet of code, removing guesswork from custom code-parser rules.
  - **Open Source Status:** Open Source (MIT — `tree-sitter/tree-sitter`).
  - **Active Development Status:** Actively maintained.

---

## Appendix A — End-to-End File Upload Walkthroughs (`File` -> `UIR` -> `PixiJS Shapes` -> `Extracted SVG`)

To illustrate how every subsystem interlocks like clockwork, this appendix traces three representative file uploads from raw bytes/text through shape assembly and multi-granularity SVG extraction.

### Walkthrough A.1 — Binary Image Container: `hero_banner.png` (`148 KB`)

1. **Ingestion (`L0`)**:
   - Browser reads `File.slice(0, 65536)`.
   - Tier 1 signature matcher hits exact 8-byte magic `89 50 4E 47 0D 0A 1A 0A` (`confidence: 0.99`).
   - Streaming PNG chunk walker iterates `Length (uint32be) + Type (4 ASCII) + Data + CRC32 (uint32be)` without decompressing full pixel buffers unless requested.
2. **Key Areas Extracted**:
   - `area_magic` (`0..8`) -> `chamfered_seal` (`amber`)
   - `area_ihdr` (`8..33`) -> `notched_header_band` (`cyan`) showing `1920x1080`, `8-bit RGBA`, `CRC: OK`
   - `area_plte` (if indexed) or `area_iccp` (`33..2673`) -> `kv_socket_strip` (`violet`) showing `sRGB IEC61966-2.1`
   - `area_idat_group` (`2673..148278`, 4 chunks) -> `compression_funnel` (`DEFLATE`) feeding into `vault_silo` (`emerald`, `145.6 KB` compressed vs `8.29 MB` raw = `56.9x`)
   - `area_iend` (`148278..148290`) -> `checksum_seal` (`emerald`)
3. **Layout Assembly (`L1` `linear_strip`)**:
   - Main horizontal bus (`y = 140`) links `Magic -> IHDR -> iCCP -> DEFLATE Funnel -> IDAT Vault -> IEND`.
   - Below (`y = 310`), a proportional **Byte Offset Ruler** maps `0x00000` to `0x24342` with color-coded span bars matching each Key Area.
4. **Selective SVG Extraction (`L3`)**:
   - User clicks `area_idat_group` -> `vault_silo` in the Shape Layers Tree and extracts:
     - **Tight-cropped Area SVG**: Standalone `<svg>` containing just the cylinder body, top/bottom ellipses, compression gauge arc, and `"IDAT x4 (145.6 KB)"` label.
     - **Atomic Shape Tag**: Just `<ellipse id="vault-silo-cap" ... />` or `<path id="compression-arc" ... />`.

```svg
<!-- Example Extracted Key-Area Group (Tight-Cropped Standalone SVG) -->
<svg xmlns="http://www.w3.org/2000/svg" width="212" height="148" viewBox="620 96 212 148" fill="none">
  <g id="area-idat-group" data-uir-id="area_idat_group" data-byte-range="2673..148278" data-format="png">
    <g id="area-idat-group-chassis">
      <rect id="chassis-body" x="628" y="104" width="196" height="132" rx="10" fill="#0d1626" stroke="#34d399" stroke-width="2" />
      <rect id="chassis-header" x="629" y="105" width="194" height="24" rx="9" fill="#09101c" />
    </g>
    <g id="area-idat-group-vault-silo">
      <ellipse id="silo-bottom" cx="688" cy="198" rx="26" ry="8" fill="#132036" stroke="#34d399" stroke-width="1.6" />
      <rect id="silo-wall" x="662" y="156" width="52" height="42" fill="#132036" />
      <path id="silo-sides" d="M 662 156 L 662 198 M 714 156 L 714 198" fill="none" stroke="#34d399" stroke-width="1.6" />
      <ellipse id="silo-top" cx="688" cy="156" rx="26" ry="8" fill="#182a45" stroke="#34d399" stroke-width="1.6" />
    </g>
    <text id="idat-title" x="642" y="120.5" fill="#34d399" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700">IDAT STREAM (x4)</text>
    <text id="idat-stats" x="734" y="176" fill="#e2e8f0" font-family="JetBrains Mono, monospace" font-size="10" font-weight="600">145.6 KB</text>
    <text id="idat-ratio" x="734" y="192" fill="#94a3b8" font-family="JetBrains Mono, monospace" font-size="9">56.9x DEFLATE</text>
  </g>
</svg>
```

---

### Walkthrough A.2 — Native Executable Binary: `service_worker.elf` (`x86_64`)

1. **Ingestion (`L0`)**:
   - Tier 1 matches `7F 45 4C 46` (`ELF`), class `2` (`64-bit`), data `1` (`Little-Endian`), `e_machine = 0x3E` (`x86-64`), `e_type = ET_DYN` (`PIE`).
   - Parses Program Header Table (`e_phoff`) and Section Header Table (`e_shoff`) plus `.dynstr` / `.dynsym` string tables.
2. **Key Areas Extracted**:
   - `area_elf_hdr` (`0..64`) -> `notched_header_band` (`amber`) showing `ELF64 LE`, `e_entry = 0x401080`, `PIE: YES`
   - `area_sec_flags` -> `permission_shield` (`emerald` if NX + RELRO + PIE, `rose` warning if `PT_GNU_STACK` is executable)
   - `area_segments` -> `wafer_stack` showing `PT_LOAD (R-X)`, `PT_LOAD (RW-)`, `PT_DYNAMIC`
   - `area_sections` -> `pinout_matrix` listing `.text`, `.rodata`, `.plt`, `.got`, `.data`, `.bss` with size meters
   - `area_dynstr` -> `string_ledger` listing imported `NEEDED` shared libraries (`libc.so.6`, `libpthread.so.0`)
3. **Layout Assembly (`L1` `section_matrix`)**:
   - **Column 1**: `ELF Header` + `Security Shield`
   - **Column 2**: `Program Headers (Segments)` + `Section Matrix`
   - **Column 3**: `.text Vault` + `.dynstr Symbol Ledger`
   - Orthogonal pointer traces connect `e_entry` -> `.text`, and `.plt` -> `.got` -> `.dynstr` imports.

---

### Walkthrough A.3 — Hierarchical Structured Spec: `openapi_service.json` (`84 KB`)

1. **Ingestion (`L0`)**:
   - Tier 2 detects valid UTF-8 JSON (`{ ... }`), builds a lightweight structural index measuring subtree byte weights, depth, array lengths, and `$ref` JSON Pointer strings (`"#/components/schemas/Order"`).
2. **Key Areas Extracted**:
   - `area_root` -> `nested_treemap` (`cyan`) showing `openapi: 3.1.0`, `42 keys`, `max depth: 7`
   - `area_paths` (`51%` of file bytes) -> `nested_treemap` (`cyan`) broken down into weighted tiles (`/orders`, `/payments`, `/webhooks`)
   - `area_components` (`41%` of file bytes) -> `string_ledger` / `kv_socket_strip` (`violet`) listing reusable `schemas` (`Order`, `LineItem`, `Error`)
   - `area_security` (`3%`) -> `permission_shield` (`amber`) showing `bearerAuth (JWT)`
   - `area_broken_ref` (if a `$ref` target is missing) -> `fault_sawtooth` (`rose`) flagging unresolved pointer `#/components/schemas/LegacyAddress`
3. **Layout Assembly (`L1` `nested_treemap` + `orthogonal_router`)**:
   - Containment boxes render `/paths` and `/components` side-by-side in proportion to byte footprint.
   - Dashed violet pointer arcs connect route schemas inside `/paths` directly to their definitions in `/components/schemas`.

---

## Appendix B — Reference Implementation Recipes for `ContextPool` & `ShapeAssembler`

The following modular PixiJS v8 patterns mirror `viz_eip/src/pixi/contextPool.js` and `os_processor_demo/src/library/siliconAssets/primitives.js` so every geometric archetype renders at 60 FPS on GPU **and** compiles cleanly through `svgExporter.js`.

### B.1 Deterministic Shape Archetype Factory Pattern

```javascript
/**
 * Reference Shape Builder for `vault_silo` (Compressed Payload / Storage Silo).
 * Every sub-element receives a semantic `.label` for lossless SVG group extraction.
 */
import { Container, Graphics, Text } from 'pixi.js';

export function createVaultSiloNode({
  id,
  title = 'IDAT STREAM',
  byteRange = '0x0000..0xFFFF',
  sizeLabel = '145.6 KB',
  ratioLabel = '4.2x DEFLATE',
  accent = 0x34d399,
  fillPct = 0.72,
  w = 210,
  h = 132,
}) {
  const root = new Container({ label: `area:${id}` });

  const chassis = new Graphics({ label: 'chassis' });
  chassis.roundRect(4, 5, w, h, 10).fill({ color: 0x000000, alpha: 0.35 });
  chassis.roundRect(0, 0, w, h, 9).fill({ color: 0x0d1626 }).stroke({ color: accent, width: 2 });
  chassis.roundRect(1, 1, w - 2, 24, 8).fill({ color: 0x09101c });
  chassis.roundRect(10, 6, 4, 14, 2).fill({ color: accent });

  const silo = new Graphics({ label: 'vault-silo' });
  const cx = 46;
  const topY = 48;
  const bodyH = 44;
  const rx = 24;
  const ry = 7.5;

  // Bottom cap, wall fill, side borders, mid-ring, top cap
  silo.ellipse(cx, topY + bodyH, rx, ry).fill({ color: 0x132036 }).stroke({ color: accent, width: 1.6 });
  silo.rect(cx - rx, topY, rx * 2, bodyH).fill({ color: 0x132036 });
  silo.moveTo(cx - rx, topY).lineTo(cx - rx, topY + bodyH).stroke({ color: accent, width: 1.6 });
  silo.moveTo(cx + rx, topY).lineTo(cx + rx, topY + bodyH).stroke({ color: accent, width: 1.6 });
  silo.ellipse(cx, topY + bodyH * 0.5, rx, ry - 1).stroke({ color: accent, width: 1, alpha: 0.45 });
  silo.ellipse(cx, topY, rx, ry).fill({ color: 0x1a2d4a }).stroke({ color: accent, width: 1.6 });

  // Fill meter bar on right half
  const barX = 90;
  const barY = 78;
  const barW = w - barX - 16;
  silo.roundRect(barX, barY, barW, 8, 3).fill({ color: 0x09101c });
  silo.roundRect(barX, barY, Math.max(4, barW * fillPct), 8, 3).fill({ color: accent, alpha: 0.9 });

  const titleTxt = new Text({
    label: 'title-label',
    text: title,
    resolution: 3,
    style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 10, fontWeight: '700', fill: accent },
  });
  titleTxt.position.set(20, 7);

  const rangeTxt = new Text({
    label: 'byte-range-label',
    text: byteRange,
    resolution: 3,
    style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 8.5, fill: 0x94a3b8 },
  });
  rangeTxt.anchor.set(1, 0);
  rangeTxt.position.set(w - 10, 8);

  const sizeTxt = new Text({
    label: 'size-label',
    text: sizeLabel,
    resolution: 3,
    style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fontWeight: '700', fill: 0xe2e8f0 },
  });
  sizeTxt.position.set(barX, 46);

  const ratioTxt = new Text({
    label: 'ratio-label',
    text: ratioLabel,
    resolution: 3,
    style: { fontFamily: 'JetBrains Mono, monospace', fontSize: 9, fill: 0x94a3b8 },
  });
  ratioTxt.position.set(barX, 61);

  root.addChild(chassis, silo, titleTxt, rangeTxt, sizeTxt, ratioTxt);
  return root;
}
```

### B.2 Obstacle-Aware Orthogonal Manhattan Trace Router (`L1`)

```javascript
/**
 * Computes a strict 90-degree PCB trace between two port coordinates,
 * stepping cleanly around intermediate KeyArea bounding boxes.
 */
export function routeOrthogonalTrace(fromPt, toPt, boxes = [], channelPad = 22) {
  const midX = Math.round((fromPt.x + toPt.x) * 0.5);

  const hitsAnyBox = (pts) => {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const minX = Math.min(a.x, b.x);
      const maxX = Math.max(a.x, b.x);
      const minY = Math.min(a.y, b.y);
      const maxY = Math.max(a.y, b.y);
      for (const box of boxes) {
        if (a.y === b.y && a.y > box.y && a.y < box.y + box.h && maxX > box.x && minX < box.x + box.w) {
          return true;
        }
        if (a.x === b.x && a.x > box.x && a.x < box.x + box.w && maxY > box.y && minY < box.y + box.h) {
          return true;
        }
      }
    }
    return false;
  };

  const direct = Math.abs(fromPt.y - toPt.y) < 2
    ? [fromPt, toPt]
    : [fromPt, { x: midX, y: fromPt.y }, { x: midX, y: toPt.y }, toPt];

  if (!hitsAnyBox(direct)) return direct;

  // Route along safe upper or lower gutter clear of all obstacles
  const minBoxY = boxes.reduce((acc, b) => Math.min(acc, b.y), Math.min(fromPt.y, toPt.y));
  const maxBoxY = boxes.reduce((acc, b) => Math.max(acc, b.y + b.h), Math.max(fromPt.y, toPt.y));
  const upperGutterY = minBoxY - channelPad;
  const lowerGutterY = maxBoxY + channelPad;

  const upperRoute = [
    fromPt,
    { x: fromPt.x + channelPad, y: fromPt.y },
    { x: fromPt.x + channelPad, y: upperGutterY },
    { x: toPt.x - channelPad, y: upperGutterY },
    { x: toPt.x - channelPad, y: toPt.y },
    toPt,
  ];
  if (!hitsAnyBox(upperRoute)) return upperRoute;

  return [
    fromPt,
    { x: fromPt.x + channelPad, y: fromPt.y },
    { x: fromPt.x + channelPad, y: lowerGutterY },
    { x: toPt.x - channelPad, y: lowerGutterY },
    { x: toPt.x - channelPad, y: toPt.y },
    toPt,
  ];
}
```

---

## Appendix C — Interactive Decode Playback & Parser Designer Grammar Spec

### C.1 Animated Decode Choreography (`Anime.js v4` + `VirtualClock`)
Just as `viz_eip` animates packets along message channels and `os_processor_demo` animates opcode/cache fetches along PCB traces, `@viz-file` supports **Step-by-Step File Decode Playback**:
1. **Step 1 (`Magic & Signature`)**: A glowing `Scan Cursor` capsule enters `area_magic`, verifies the signature bytes, and flashes the `chamfered_seal` green.
2. **Step 2 (`Header & Schema Parse`)**: Extracts metadata fields (`width`, `height`, `endianness`, `entryPoint`) and illuminates `kv_socket_strip` pins.
3. **Step 3 (`Index & Pointer Resolution`)**: Fires animated `Offset Pointer` sparks along dashed orthogonal traces (e.g., `ZIP EOCD -> Central Directory -> Local Entry`, `MP4 stco -> mdat`, `JSON $ref -> Schema`).
4. **Step 4 (`Payload Stream & Entropy Audit`)**: Streams chunk capsules through `compression_funnel` into `vault_silo` while updating the `entropy_heatmap` bar.
5. **Step 5 (`Checksum & Anomaly Gate`)**: Evaluates `CRC-32`/`SHA-256` digests and either stamps `checksum_seal` emerald or triggers a `fault_sawtooth` crimson pulse on any detected defect.

Users can pause at **any** decode step and click **`Sync Frame to SVG`** to freeze and export the exact animated state (including traveling cursor packets and active pointer highlights) as a crisp vector SVG.

### C.2 Complete Custom Parser DSL Field & Validation Reference

| DSL Keyword | Allowed Values / Syntax | Visual Effect in `@viz-file` |
| :--- | :--- | :--- |
| `meta.id` | Snake-case identifier (`sensor_v2`) | Names root SVG `<g id="...">` and registers parser in local `IndexedDB` library. |
| `meta.magic` | Hex string (`"53 45 4E 53"`) + optional `offset` | Auto-generates Tier 1 signature detector + `chamfered_seal` Key Area. |
| `meta.endian` | `le` \| `be` \| `switch-on: field` | Controls multi-byte integer decoding across all `seq` fields. |
| `meta.layoutStrategy` | `linear_strip` \| `nested_treemap` \| `section_matrix` \| `pointer_dag` \| `radial_ring` | Selects the `L1` spatial layout solver automatically. |
| `seq[].type` | `u1`..`u8`, `s1`..`s8`, `f32`, `f64`, `ascii`, `utf8`, `bytes[N]`, `bitfield(N)` | Populates typed rows inside `kv_socket_strip` or `bitfield_strip`. |
| `seq[].repeat` | `eos` \| `expr: "<field>"` \| `until: "<expr>"` | Groups repeated blocks into a `wafer_stack` or `chunk_rail` Key Area. |
| `seq[].pos` | Byte offset expression (`footer.indexOffset`) | Emits a `pointer` edge in `UIR.hierarchy.edges` rendered as an orthogonal dashed trace. |
| `seq[].validate` | `crc32(start..end)` \| `adler32(...)` \| `equals(...)` | Stamps `checksum_seal` (emerald on pass) or `fault_sawtooth` (crimson on fail). |
| `keyAreaMappings` | `{ shapeHint, accentRole, importance }` | Binds each logical parsed struct to any of the 24 geometric shape archetypes. |
