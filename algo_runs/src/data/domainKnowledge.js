/**
 * Enriches every pattern with:
 *  - dsType: 'queue' | 'stack' | 'll' | 'dll' | 'dict' | 'graph' (drives the Side DS Visualizer)
 *  - dataStructure: explicit CS structure label
 *  - fullExplanation: step-by-step rationale
 *  - domainBridge: { file, database, web, ai }
 *  - associatedIds: cross-linked pattern IDs (resolved into { id, name } backlinks)
 */

const ARCHETYPE_DEFAULTS = {
  pipeline: {
    dsType: 'queue',
    dataStructure: 'FIFO Stream + Dict',
    associatedIds: ['pipeline-stages', 'file-csv-row-mutate', 'hash-join'],
    bridge: {
      file: 'Streams lines/rows through pure transforms before writing clean CSV/JSON outputs.',
      database: 'SQL SELECT projections, WHERE predicates, GROUP BY aggregations, and Hash Joins.',
      web: 'Array.map/filter/reduce shaping REST/GraphQL JSON responses and UI state.',
      ai: 'Preprocessing & cleaning LLM training corpora, tokenization batches, and RAG chunks.',
    },
  },
  sequence: {
    dsType: 'll',
    dataStructure: 'Array + Dual Pointers / Deque',
    associatedIds: ['binary-search', 'sliding-window-fixed', 'prefix-sum'],
    bridge: {
      file: 'Scans fixed-width log buffers, byte slices, and sorted index offsets without extra RAM.',
      database: 'B-Tree binary search range scans, time-windowed aggregations, and merge joins.',
      web: 'Infinite scroll viewport windows, debounce/rate-window tracking, and DOM layout stacks.',
      ai: 'Token sliding-window context attention, KV-cache sequences, and greedy beam bounds.',
    },
  },
  graph: {
    dsType: 'graph',
    dataStructure: 'Adjacency Graph + Queue / Stack',
    associatedIds: ['bfs', 'dfs', 'topo-sort'],
    bridge: {
      file: 'Traverses nested folders (DFS), XML/JSON DOM trees, and prefix-indexed dictionaries.',
      database: 'Graph DB traversals (Neo4j), recursive CTEs, B-Tree LCA, and Top-K ORDER BY Heaps.',
      web: 'Sitemaps/crawlers (BFS), bundler dependency cycles (3-color DFS), and autocomplete Tries.',
      ai: 'HNSW vector-search graphs, MCTS/Agent DAG workflows (LangGraph), and Top-K token sampling.',
    },
  },
  dp_opt: {
    dsType: 'stack',
    dataStructure: 'Memo Table + LIFO Recursion Stack',
    associatedIds: ['dp-1d', 'knapsack-01', 'memo-lru'],
    bridge: {
      file: 'Computes line-by-line file diffs (LCS / Edit Distance) and optimal split boundaries.',
      database: 'Dynamic programming SQL query-plan join-order optimizers and cost-based planners.',
      web: 'Virtual DOM diffing heuristics, layout grid packing, and knapsack ad-slot selection.',
      ai: 'Viterbi decoding, RL value-iteration tables, BPE/tokenizer DP, and beam pruning.',
    },
  },
  file_io: {
    dsType: 'dict',
    dataStructure: 'File Cursor + Staging Dict / Buffer',
    associatedIds: ['file-json-patch', 'file-atomic-rewrite', 'file-chunk-reader'],
    bridge: {
      file: 'Reads blocks/tags/keys part-by-part, mutates dicts/records in RAM, patches or rewrites safely.',
      database: 'Write-Ahead Logs (WAL), page seek/patch, external merge-sort spills, & Parquet projection.',
      web: 'HTTP Range chunked uploads/downloads, streaming multipart parsers, and .env/JSON config tools.',
      ai: 'Memory-mapped (mmap) model weights (safetensors/GGUF), JSONL dataset sharding, & RAG ingestion.',
    },
  },
  system: {
    dsType: 'queue',
    dataStructure: 'Router + Bounded Queue / DLL',
    associatedIds: ['observer-pubsub', 'queue-backpressure', 'fsm'],
    bridge: {
      file: 'Buffers disk writes via producer-consumer queues, WAL checkpoints, and stateful parsers.',
      database: 'Buffer-pool LRU page eviction, CDC event streams, and ACID transaction state machines.',
      web: 'Pub-Sub WebSockets, API Gateway token-bucket rate limits, and Redux/FSM UI flows.',
      ai: 'Async LLM inference queues with backpressure, semantic prompt caches, & multi-agent orchestration.',
    },
  },
};

const MODE_OVERRIDES = {
  mono_stack: {
    dsType: 'stack',
    dataStructure: 'LIFO Monotonic Stack',
    associatedIds: ['monotonic-deque', 'dfs', 'sliding-window-var'],
    explain: 'Uses a Last-In First-Out (LIFO) Stack keeping elements strictly sorted. When a taller element arrives, shorter elements pop immediately because they have found their "Next Greater" answer.',
    ai: 'Used in compiler expression parsing, syntax-tree bracket matching, and monotonic attention bounds.',
  },
  mono_deque: {
    dsType: 'dll',
    dataStructure: 'Doubly Linked Deque (DLL)',
    associatedIds: ['monotonic-stack', 'sliding-window-fixed', 'memo-lru'],
    explain: 'Uses a Doubly Linked Deque for O(1) push/pop at BOTH ends: expire old indices at Front and pop weaker values at Back.',
  },
  fast_slow: {
    dsType: 'll',
    dataStructure: 'Singly Linked List (LL)',
    associatedIds: ['two-pointers', 'cycle-detect', 'merge-intervals'],
    explain: 'Traverses a Singly Linked List (`node -> next`) with two pointers at 1x and 2x speed to detect cycles or midpoints in O(1) space.',
  },
  bfs: {
    dsType: 'queue',
    dataStructure: 'FIFO Queue + Visited Set',
    associatedIds: ['multi-bfs', 'dijkstra', 'queue-backpressure'],
    explain: 'Uses a First-In First-Out (FIFO) Queue so nodes are explored strictly ring-by-ring by distance. The first time BFS touches a target, the path is guaranteed to be shortest (unweighted).',
  },
  dfs: {
    dsType: 'stack',
    dataStructure: 'LIFO Call Stack + Visited Set',
    associatedIds: ['cycle-detect', 'backtracking', 'monotonic-stack'],
    explain: 'Uses a LIFO Stack (explicit or recursion) to dive down one branch completely before popping back to try siblings.',
  },
  cycle_detect: {
    dsType: 'graph',
    dataStructure: 'Directed Graph + 3-Color Stack',
    associatedIds: ['topo-sort', 'dfs', 'fast-slow'],
    explain: 'Tracks UNVISITED/VISITING/DONE states across a Directed Graph; touching a VISITING node exposes a cycle.',
  },
  freq_map: {
    dsType: 'dict',
    dataStructure: 'HashMap / Python Dict',
    associatedIds: ['group-by', 'hash-join', 'dedup-ordered'],
    explain: 'Increments `{symbol: count}` inside a HashMap/Dict in O(1) average per symbol.',
  },
  trie: {
    dsType: 'graph',
    dataStructure: 'Prefix Tree (Nested Dicts)',
    associatedIds: ['bst-lca', 'file-block-regex', 'binary-search'],
    explain: 'Stores strings character-by-character in nested dictionaries/nodes so shared prefixes share one path.',
    ai: 'Powers subword tokenizers (WordPiece/Trie lookup) and constrained LLM JSON grammar decoding.',
  },
  heap_topk: {
    dsType: 'graph',
    dataStructure: 'Binary Min-Heap (Priority Queue)',
    associatedIds: ['two-heaps', 'dijkstra', 'sort-transform'],
    explain: 'Keeps only the K largest items in a balanced tree where the smallest of the K sits on top.',
    ai: 'Directly drives Top-K / Nucleus sampling over 50k+ LLM vocabulary logits at each token step.',
  },
  json_patch: {
    dsType: 'dict',
    dataStructure: 'Nested Dict / JSON Object',
    associatedIds: ['file-xml-tag-edit', 'file-dict-config', 'file-atomic-rewrite'],
    explain: 'Reads a JSON file into an in-memory Dict/Object, navigates directly to the target key path to update only that value, and writes back cleanly.',
    web: 'Core mechanism behind REST PATCH endpoints, `package.json` tooling, and browser localStorage config.',
    ai: 'Extracts and updates structured LLM tool-call payloads, prompt manifests, and OpenAI JSON schemas.',
  },
  xml_edit: {
    dsType: 'graph',
    dataStructure: 'XML DOM Tree + Attr Dict',
    associatedIds: ['file-json-patch', 'file-marker-patch', 'dfs'],
    explain: 'Parses XML tags into an Element tree where each tag exposes `.attrib` as a Dict, updating matching nodes while preserving siblings.',
    file: 'Used to patch `.qet` electrical schematics, `.drawio` diagrams, `.svg` vectors, and Maven `pom.xml`.',
  },
  dict_config: {
    dsType: 'dict',
    dataStructure: 'Line Stream + Ordered Dict',
    associatedIds: ['file-json-patch', 'file-csv-row-mutate', 'file-atomic-rewrite'],
    explain: 'Scans text config files line-by-line: comments pass through untouched while `KEY=VAL` lines parse into a Dict, merge updates, and write back.',
  },
  csv_mutate: {
    dsType: 'queue',
    dataStructure: 'Row Queue + DictReader',
    associatedIds: ['file-line-stream', 'map', 'filter'],
    explain: 'Streams each CSV row as a `{col: val}` dict, computes/cleans columns, and writes rows incrementally to disk.',
    ai: 'Standard streaming preprocessing step before dataset splitting or embedding generation.',
  },
  pubsub: {
    dsType: 'graph',
    dataStructure: 'Topic Router Graph + Fan-Out',
    associatedIds: ['queue-backpressure', 'fsm', 'hash-join'],
    explain: 'Producers publish typed events to a central Event Bus. Only Destinations whose subscription filter matches the event details connect and fire.',
    web: 'Powers DOM CustomEvents, Webhook fan-out, Redis Pub/Sub, and WebSocket room broadcasts.',
    ai: 'Coordinates multi-agent event buses where Vision, Planner, and Logger agents subscribe to specific tool events.',
  },
  queue_bp: {
    dsType: 'queue',
    dataStructure: 'Bounded FIFO Queue + Workers',
    associatedIds: ['observer-pubsub', 'token-bucket', 'bfs'],
    explain: 'Multiple producers push typed jobs into a bounded FIFO Queue. Workers whose capability tag matches the dequeued job claim it; full queues apply backpressure.',
    database: 'Used in Postgres/Celery async job queues and write-buffer ingestion pipelines.',
    ai: 'Prevents GPU OOM during bursty LLM batch inference by queueing prompts with backpressure.',
  },
  fsm: {
    dsType: 'graph',
    dataStructure: 'Directed State Graph + Guard Dict',
    associatedIds: ['observer-pubsub', 'cycle-detect', 'file-block-regex'],
    explain: 'Models discrete states and explicit guard checks. Incoming events only trigger transitions when both current state and guard conditions match.',
    ai: 'Governs ReAct / LangGraph agent loops (THINK -> TOOL_CALL -> OBSERVE -> ANSWER / RETRY).',
  },
  lru_cache: {
    dsType: 'dll',
    dataStructure: 'HashMap + Doubly Linked List (DLL)',
    associatedIds: ['memo-lru', 'hash-join', 'monotonic-deque'],
    explain: 'Pairs an O(1) Dict lookup with a Doubly Linked List tracking recency. Cache hits promote to MRU head; misses fetch from DB and evict the LRU tail.',
    ai: 'Essential for KV-Cache page eviction (vLLM PagedAttention) and semantic prompt/embedding caching.',
  },
};

export function enrichPatternsList(rawPatterns) {
  const nameMap = Object.fromEntries(rawPatterns.map((p) => [p.id, p.name]));

  return rawPatterns.map((p) => {
    const arch = ARCHETYPE_DEFAULTS[p.archetype] || ARCHETYPE_DEFAULTS.pipeline;
    const ov = MODE_OVERRIDES[p.mode] || {};

    const dsType = ov.dsType || arch.dsType;
    const dataStructure = ov.dataStructure || arch.dataStructure;
    const fullExplanation =
      ov.explain ||
      `${p.mentalModel} Operating on ${dataStructure}, it transforms "${p.exampleInput}" into "${p.exampleOutput}" deterministically.`;

    const domainBridge = {
      file: ov.file || arch.bridge.file,
      database: ov.database || arch.bridge.database,
      web: ov.web || arch.bridge.web,
      ai: ov.ai || arch.bridge.ai,
    };

    const assocIds = (ov.associatedIds || arch.associatedIds).filter((id) => id !== p.id && nameMap[id]);
    const associatedPatterns = assocIds.map((id) => ({ id, name: nameMap[id] }));

    return {
      ...p,
      dsType,
      dataStructure,
      fullExplanation,
      domainBridge,
      associatedPatterns,
    };
  });
}
