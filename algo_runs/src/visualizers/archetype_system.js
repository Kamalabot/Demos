import * as PIXI from 'pixi.js';
import { animate } from 'animejs';
import { PALETTE, createCard, createText, drawConnector, restyleCard } from './pixiHelpers.js';

function drawBezierLink(gfx, x1, y1, x2, y2, color, width, alpha = 1) {
  const mx = (x1 + x2) * 0.5;
  gfx.moveTo(x1, y1).bezierCurveTo(mx, y1, mx, y2, x2, y2).stroke({ color, width, alpha });
}

/** Dedicated Multi-Stage Processing Pipeline Visualizer (`sys_pipeline`) */
function renderMultiStagePipeline(stage, width, height, params) {
  const rate = params.packetRate || 1;
  createText(
    stage,
    `MULTI-STAGE PIPELINE (Flow=${rate}x): Sources enter Stage 1 -> Stage 2 -> Stage 3 -> Route to Matching Sinks`,
    22,
    18,
    { anchor: 0, size: 11, color: PALETTE.amber }
  );

  const sources = [
    { id: 'S1', name: 'CSV Upload', tag: 'fmt: csv (valid)', color: PALETTE.cyan },
    { id: 'S2', name: 'API JSON', tag: 'fmt: json (valid)', color: PALETTE.emerald },
    { id: 'S3', name: 'Corrupt XML', tag: 'fmt: bad_schema', color: PALETTE.rose },
  ];
  const stages = [
    { id: 'P1', title: '1. PARSE', sub: 'Tokenize / Read' },
    { id: 'P2', title: '2. VALIDATE', sub: 'Schema Check' },
    { id: 'P3', title: '3. ENRICH', sub: 'Transform Dict' },
  ];
  const dests = [
    { id: 'D1', name: 'Warehouse DB', tag: 'accepts: csv/json' },
    { id: 'D2', name: 'Vector Index', tag: 'accepts: enriched' },
    { id: 'D3', name: 'Dead-Letter (.dlq)', tag: 'failed validation' },
  ];

  const leftX = Math.max(20, width * 0.03);
  const stageStartX = width * 0.30;
  const stageGap = Math.max(115, (width * 0.42) / 3);
  const rightX = Math.min(width - 185, width * 0.77);
  const cy = height * 0.53;

  const lineLayer = new PIXI.Graphics();
  stage.addChild(lineLayer);

  const srcCards = {};
  const srcPos = {};
  sources.forEach((s, i) => {
    const y = cy - 95 + i * 74;
    const c = createCard(stage, { x: leftX, y, w: 148, h: 52 });
    createText(c, s.name, 10, 17, { anchor: 0, size: 11.5 });
    createText(c, s.tag, 10, 36, { anchor: 0, size: 9.5, color: s.color });
    srcCards[s.id] = c;
    srcPos[s.id] = { x: leftX + 148, y: y + 26 };
  });

  const stageCards = {};
  const stagePos = {};
  stages.forEach((st, i) => {
    const x = stageStartX + i * stageGap;
    const c = createCard(stage, { x, y: cy - 36, w: 106, h: 72, fill: 0x16243a, stroke: PALETTE.violet });
    createText(c, st.title, 53, 25, { size: 11, color: PALETTE.white });
    createText(c, st.sub, 53, 47, { size: 9.5, color: PALETTE.cyan });
    stageCards[st.id] = c;
    stagePos[st.id] = { x, y: cy, rightX: x + 106 };
  });

  const dstCards = {};
  const dstPos = {};
  dests.forEach((d, i) => {
    const y = cy - 95 + i * 74;
    const c = createCard(stage, { x: rightX, y, w: 162, h: 52 });
    createText(c, d.name, 10, 17, { anchor: 0, size: 11.5 });
    createText(c, d.tag, 10, 36, { anchor: 0, size: 9.5, color: PALETTE.slate });
    dstCards[d.id] = c;
    dstPos[d.id] = { x: rightX, y: y + 26 };
  });

  const pkt = createCard(stage, { x: leftX, y: cy, w: 58, h: 24, fill: 0x2e1f05, stroke: PALETTE.amber, radius: 5 });
  const pktTxt = createText(pkt, 'RAW', 29, 12, { size: 9.5, color: PALETTE.amber });

  const runs = [
    { src: 'S1', failAt: null, match: ['D1'], lbl: 'CSV' },
    { src: 'S2', failAt: null, match: ['D1', 'D2'], lbl: 'JSON' },
    { src: 'S3', failAt: 'P2', match: ['D3'], lbl: 'BAD' },
  ];

  const steps = [];
  runs.forEach((r) => {
    steps.push({ run: r, stageId: 'P1', status: `[${r.lbl}] Stage 1 (Parse): extracting fields from source payload` });
    steps.push({
      run: r,
      stageId: 'P2',
      status: r.failAt === 'P2' ? `[${r.lbl}] Stage 2 (Validate): SCHEMA MISMATCH -> abort to Dead-Letter!` : `[${r.lbl}] Stage 2 (Validate): schema passed`,
    });
    if (!r.failAt) {
      steps.push({ run: r, stageId: 'P3', status: `[${r.lbl}] Stage 3 (Enrich): transformed dict ready` });
    }
    steps.push({
      run: r,
      stageId: 'DEST',
      status: r.failAt ? `[${r.lbl}] Routed malformed payload to Dead-Letter (.dlq)` : `[${r.lbl}] Connected to matching sink(s): ${r.match.join(', ')}`,
    });
  });

  const render = (step) => {
    const { run, stageId } = step;
    lineLayer.clear();
    sources.forEach((s) => drawBezierLink(lineLayer, srcPos[s.id].x, srcPos[s.id].y, stagePos.P1.x, cy, PALETTE.border, 1.2, 0.35));
    drawConnector(lineLayer, stagePos.P1.rightX, cy, stagePos.P2.x, cy, PALETTE.violet, 2);
    drawConnector(lineLayer, stagePos.P2.rightX, cy, stagePos.P3.x, cy, PALETTE.violet, 2);
    dests.forEach((d) => drawBezierLink(lineLayer, stagePos.P3.rightX, cy, dstPos[d.id].x, dstPos[d.id].y, PALETTE.border, 1.2, 0.35));

    sources.forEach((s) =>
      restyleCard(srcCards[s.id], {
        fill: s.id === run.src ? 0x2e1f05 : PALETTE.bgCard,
        stroke: s.id === run.src ? PALETTE.amber : PALETTE.border,
      })
    );
    drawBezierLink(lineLayer, srcPos[run.src].x, srcPos[run.src].y, stagePos.P1.x, cy, PALETTE.amber, 2.8, 0.95);

    stages.forEach((st) => {
      const isCur = st.id === stageId;
      const isFail = isCur && run.failAt === st.id;
      restyleCard(stageCards[st.id], {
        fill: isFail ? 0x4c0519 : isCur ? 0x2e1f05 : 0x16243a,
        stroke: isFail ? PALETTE.rose : isCur ? PALETTE.amber : PALETTE.violet,
      });
    });

    dests.forEach((d) => {
      const hit = stageId === 'DEST' && run.match.includes(d.id);
      const isErr = hit && run.failAt;
      restyleCard(dstCards[d.id], {
        fill: hit ? (isErr ? 0x4c0519 : 0x064e3b) : PALETTE.bgCard,
        stroke: hit ? (isErr ? PALETTE.rose : PALETTE.emerald) : PALETTE.border,
      });
      if (hit) {
        const originX = run.failAt ? stagePos.P2.rightX : stagePos.P3.rightX;
        drawBezierLink(lineLayer, originX, cy, dstPos[d.id].x, dstPos[d.id].y, isErr ? PALETTE.rose : PALETTE.emerald, 3, 1);
      }
    });

    pktTxt.text = run.lbl;
    if (stageId === 'DEST') {
      const dTarget = dstPos[run.match[0]];
      animate(pkt, { x: dTarget.x - 28, y: dTarget.y - 12, duration: 420, ease: 'out(3)' });
    } else {
      animate(pkt, { x: stagePos[stageId].x + 24, y: cy - 52, duration: 400, ease: 'out(3)' });
    }
  };

  return { steps, render };
}

/** Dedicated Token Bucket Rate Limiter Visualizer (`rate_limiter`) */
function renderTokenBucket(stage, width, height, params) {
  const cap = params.capacity || 5;
  createText(
    stage,
    `TOKEN BUCKET RATE LIMITER (Cap=${cap}): Clients consume tokens -> Allow 200 OK if tokens >= cost, else 429 Retry-After!`,
    22,
    18,
    { anchor: 0, size: 11, color: PALETTE.amber }
  );

  const leftX = Math.max(24, width * 0.04);
  const bucketX = width * 0.5 - 86;
  const bucketY = height * 0.54 - 75;
  const rightX = Math.min(width - 200, width * 0.72);

  const sources = [
    { id: 'S1', name: 'Web Client', tag: 'cost: 1 token', color: PALETTE.cyan },
    { id: 'S2', name: 'Batch Sync', tag: 'cost: 2 tokens', color: PALETTE.amber },
    { id: 'S3', name: 'Bot Flood', tag: 'cost: 4 tokens', color: PALETTE.rose },
  ];
  const dests = [
    { id: 'D1', name: '200 OK -> Core API', tag: 'tokens deducted' },
    { id: 'D2', name: 'Analytics Event', tag: 'request allowed' },
    { id: 'D3', name: '429 Rate Limited', tag: 'bucket empty!' },
  ];

  const lineLayer = new PIXI.Graphics();
  stage.addChild(lineLayer);

  const srcCards = {};
  const srcPos = {};
  sources.forEach((s, i) => {
    const y = height * 0.53 - 92 + i * 74;
    const c = createCard(stage, { x: leftX, y, w: 162, h: 52 });
    createText(c, s.name, 10, 17, { anchor: 0, size: 11.5 });
    createText(c, s.tag, 10, 36, { anchor: 0, size: 10, color: s.color });
    srcCards[s.id] = c;
    srcPos[s.id] = { x: leftX + 162, y: y + 26 };
  });

  // Visual Token Bucket Container + Coin Slots
  const bucketCard = createCard(stage, { x: bucketX, y: bucketY, w: 172, h: 150, fill: 0x09101a, stroke: PALETTE.violet, strokeWidth: 2 });
  const bucketTitle = createText(bucketCard, `TOKEN BUCKET (${cap}/${cap})`, 86, 18, { size: 11, color: PALETTE.cyan });
  const coinSlots = Array.from({ length: cap }, (_, i) => {
    const row = Math.floor(i / 4);
    const col = i % 4;
    const coin = new PIXI.Graphics();
    coin.position.set(22 + col * 34, 46 + row * 38);
    bucketCard.addChild(coin);
    return coin;
  });

  const dstCards = {};
  const dstPos = {};
  dests.forEach((d, i) => {
    const y = height * 0.53 - 92 + i * 74;
    const c = createCard(stage, { x: rightX, y, w: 178, h: 52 });
    createText(c, d.name, 10, 17, { anchor: 0, size: 11.5 });
    createText(c, d.tag, 10, 36, { anchor: 0, size: 10, color: PALETTE.slate });
    dstCards[d.id] = c;
    dstPos[d.id] = { x: rightX, y: y + 26 };
  });

  // Deterministic burst -> drain -> throttle -> refill trace
  let tokens = cap;
  const traceInputs = [
    { type: 'REQ', src: 'S1', cost: 1 },
    { type: 'REQ', src: 'S2', cost: 2 },
    { type: 'REQ', src: 'S3', cost: 4 },
    { type: 'REFILL', add: 3 },
    { type: 'REQ', src: 'S3', cost: 4 },
  ];
  const steps = traceInputs.map((t) => {
    if (t.type === 'REFILL') {
      tokens = Math.min(cap, tokens + t.add);
      return { src: null, match: [], tokens, allowed: true, status: `REFILL TICK (+${t.add}) -> Bucket now holds ${tokens}/${cap} tokens` };
    }
    const allowed = tokens >= t.cost;
    if (allowed) tokens -= t.cost;
    return {
      src: t.src,
      cost: t.cost,
      allowed,
      tokens,
      match: allowed ? ['D1', 'D2'] : ['D3'],
      status: allowed
        ? `Allowed ${t.src} (-${t.cost} tok) -> ${tokens}/${cap} remaining -> 200 OK`
        : `Blocked ${t.src} (needs ${t.cost}, only ${tokens} left) -> 429 Too Many Requests`,
    };
  });

  const render = (step) => {
    bucketTitle.text = `TOKEN BUCKET (${step.tokens}/${cap})`;
    coinSlots.forEach((coin, i) => {
      coin.clear();
      const filled = i < step.tokens;
      coin.circle(12, 12, 12).fill({ color: filled ? PALETTE.amber : 0x1e293b }).stroke({ color: filled ? 0xfef3c7 : PALETTE.border, width: 1.5 });
    });

    lineLayer.clear();
    sources.forEach((s) => {
      const act = s.id === step.src;
      restyleCard(srcCards[s.id], { fill: act ? 0x2e1f05 : PALETTE.bgCard, stroke: act ? PALETTE.amber : PALETTE.border });
      drawBezierLink(lineLayer, srcPos[s.id].x, srcPos[s.id].y, bucketX, bucketY + 75, act ? PALETTE.amber : PALETTE.border, act ? 2.8 : 1.2, act ? 0.95 : 0.35);
    });

    dests.forEach((d) => {
      const hit = step.match.includes(d.id);
      const is429 = hit && !step.allowed;
      restyleCard(dstCards[d.id], {
        fill: hit ? (is429 ? 0x4c0519 : 0x064e3b) : PALETTE.bgCard,
        stroke: hit ? (is429 ? PALETTE.rose : PALETTE.emerald) : PALETTE.border,
      });
      drawBezierLink(lineLayer, bucketX + 172, bucketY + 75, dstPos[d.id].x, dstPos[d.id].y, hit ? (is429 ? PALETTE.rose : PALETTE.emerald) : PALETTE.border, hit ? 3 : 1.2, hit ? 1 : 0.35);
    });
  };

  return { steps, render };
}

function getSystemScenario(mode, params) {
  if (mode === 'pubsub') {
    return {
      banner: 'PUB/SUB TOPIC MATCHING: Multiple Sensors emit events -> Broker matches details -> Only matching Subscribers connect!',
      hubTitle: 'TOPIC EVENT BUS\nMatch: event.topic & guard',
      sources: [
        { id: 'S1', name: 'TempSensor', tag: 'topic: temp=85C', color: PALETTE.amber },
        { id: 'S2', name: 'OrderAPI', tag: 'topic: order.paid', color: PALETTE.cyan },
        { id: 'S3', name: 'AuthGate', tag: 'topic: auth.fail', color: PALETTE.rose },
      ],
      dests: [
        { id: 'D1', name: 'AlertPager', tag: 'sub: temp > 80' },
        { id: 'D2', name: 'FanControl', tag: 'sub: temp > 80' },
        { id: 'D3', name: 'BillingDB', tag: 'sub: order.*' },
        { id: 'D4', name: 'AuditLog', tag: 'sub: * (all)' },
        { id: 'D5', name: 'EmailDigest', tag: 'sub: weekly' },
      ],
      events: [
        { src: 'S1', match: ['D1', 'D2', 'D4'], rule: 'temp=85C matches [temp>80] & [*] -> D1, D2, D4 connected!' },
        { src: 'S2', match: ['D3', 'D4'], rule: 'order.paid matches [order.*] & [*] -> D3, D4 connected!' },
        { src: 'S3', match: ['D4'], rule: 'auth.fail matches [*] only -> D4 connected (others skipped)' },
      ],
    };
  }
  if (mode === 'queue_bp') {
    const cap = params.capacity || 5;
    return {
      banner: `PRODUCER-CONSUMER QUEUE (Cap=${cap}): Typed jobs enqueue FIFO -> Workers pull ONLY matching job types!`,
      hubTitle: `FIFO JOB QUEUE\nDepth: ${cap} slots + Type Match`,
      sources: [
        { id: 'S1', name: 'WebUpload', tag: 'job: type=IMG', color: PALETTE.cyan },
        { id: 'S2', name: 'InvoiceGen', tag: 'job: type=PDF', color: PALETTE.amber },
        { id: 'S3', name: 'SignupFlow', tag: 'job: type=MAIL', color: PALETTE.emerald },
      ],
      dests: [
        { id: 'D1', name: 'GPU Resizer', tag: 'handles: IMG' },
        { id: 'D2', name: 'PDF Render', tag: 'handles: PDF' },
        { id: 'D3', name: 'SMTP Worker', tag: 'handles: MAIL' },
        { id: 'D4', name: 'Metrics Sink', tag: 'handles: ALL' },
      ],
      events: [
        { src: 'S1', match: ['D1', 'D4'], rule: 'Dequeued job[IMG] matches GPU Resizer & Metrics Sink!' },
        { src: 'S2', match: ['D2', 'D4'], rule: 'Dequeued job[PDF] matches PDF Render & Metrics Sink!' },
        { src: 'S3', match: ['D3', 'D4'], rule: 'Dequeued job[MAIL] matches SMTP Worker; Queue full -> Backpressure!' },
      ],
    };
  }
  if (mode === 'fsm') {
    return {
      banner: 'FINITE STATE MACHINE (FSM): Event Sources fire -> Guard checks (state + event) -> Connect ONLY legal Target State!',
      hubTitle: 'FSM GUARD ENGINE\nValidate (State, Event)',
      sources: [
        { id: 'S1', name: 'Operator', tag: 'ev: START_CMD', color: PALETTE.emerald },
        { id: 'S2', name: 'HeatSensor', tag: 'ev: TEMP_FAULT', color: PALETTE.rose },
        { id: 'S3', name: 'MaintTech', tag: 'ev: RESET_OK', color: PALETTE.cyan },
      ],
      dests: [
        { id: 'D1', name: 'STATE: IDLE', tag: 'allows: START' },
        { id: 'D2', name: 'STATE: RUNNING', tag: 'allows: FAULT' },
        { id: 'D3', name: 'STATE: ALARM', tag: 'allows: RESET' },
        { id: 'D4', name: 'STATE: PAUSED', tag: 'guard: manual' },
      ],
      events: [
        { src: 'S1', match: ['D2'], rule: 'IDLE + START_CMD -> Guard PASS -> Transition to RUNNING!' },
        { src: 'S2', match: ['D3'], rule: 'RUNNING + TEMP_FAULT -> Guard PASS -> Lock into ALARM!' },
        { src: 'S3', match: ['D1'], rule: 'ALARM + RESET_OK -> Guard PASS -> Safely return to IDLE!' },
      ],
    };
  }
  return {
    banner: 'LRU CACHE + DB FALLBACK: Clients query keys -> Cache HIT connects straight back; MISS fetches DB & evicts LRU!',
    hubTitle: `LRU CACHE (Cap=${params.capacity || 3})\n[emb:42, usr:7, cfg:1]`,
    sources: [
      { id: 'S1', name: 'AI Agent', tag: 'get("emb:42")', color: PALETTE.violet },
      { id: 'S2', name: 'Web Profile', tag: 'get("usr:7")', color: PALETTE.cyan },
      { id: 'S3', name: 'Checkout', tag: 'get("tax:99")', color: PALETTE.amber },
    ],
    dests: [
      { id: 'D1', name: 'RAM Slot #1', tag: 'HIT: emb:42' },
      { id: 'D2', name: 'RAM Slot #2', tag: 'HIT: usr:7' },
      { id: 'D3', name: 'Postgres DB', tag: 'MISS fallback' },
      { id: 'D4', name: 'Evict Logger', tag: 'LRU tail out' },
    ],
    events: [
      { src: 'S1', match: ['D1'], rule: 'Key "emb:42" matched RAM Slot #1 -> Instant O(1) HIT!' },
      { src: 'S2', match: ['D2'], rule: 'Key "usr:7" matched RAM Slot #2 -> Promoted to MRU!' },
      { src: 'S3', match: ['D3', 'D4'], rule: 'Key "tax:99" MISSED cache -> Fetch Postgres + Evict LRU!' },
    ],
  };
}

/**
 * Overhauled Tier 6 PixiJS + Anime.js Visualizer:
 * Dedicated scenarios for Pub/Sub, Producer-Consumer Queue, FSM, LRU Cache,
 * Multi-Stage Processing Pipeline (`sys_pipeline`), and Token Bucket Rate Limiter (`rate_limiter`).
 */
export function createSystemVisualizer({ stage, width, height, pattern, params }) {
  if (pattern.mode === 'sys_pipeline') return renderMultiStagePipeline(stage, width, height, params);
  if (pattern.mode === 'rate_limiter') return renderTokenBucket(stage, width, height, params);

  const sc = getSystemScenario(pattern.mode, params);
  createText(stage, sc.banner, 22, 18, { anchor: 0, size: 11, color: PALETTE.amber });

  const leftX = Math.max(24, width * 0.05);
  const hubX = width * 0.5 - 92;
  const rightX = Math.min(width - 210, width * 0.72);
  const cardW = 168;

  createText(stage, 'SOURCE NODES (PRODUCERS)', leftX, 50, { anchor: 0, size: 10, color: PALETTE.cyan });
  createText(stage, 'ROUTER / MATCHING CORE', hubX + 92, 50, { size: 10, color: PALETTE.violet });
  createText(stage, 'DESTINATION NODES (CONSUMERS)', rightX, 50, { anchor: 0, size: 10, color: PALETTE.emerald });

  const lineLayer = new PIXI.Graphics();
  stage.addChild(lineLayer);

  const hubY = height * 0.52 - 48;
  const hubCard = createCard(stage, { x: hubX, y: hubY, w: 184, h: 96, fill: 0x1e1b4b, stroke: PALETTE.violet, strokeWidth: 2 });
  createText(hubCard, sc.hubTitle, 92, 48, { size: 11.5, color: PALETTE.white });

  const srcCards = {};
  const srcPos = {};
  const sStep = Math.min(92, (height - 130) / sc.sources.length);
  const sStartY = height * 0.52 - ((sc.sources.length - 1) * sStep) / 2 - 26;
  sc.sources.forEach((s, i) => {
    const y = sStartY + i * sStep;
    const c = createCard(stage, { x: leftX, y, w: cardW, h: 52 });
    createText(c, s.name, 10, 17, { anchor: 0, size: 12, color: PALETTE.white });
    createText(c, s.tag, 10, 36, { anchor: 0, size: 10, color: s.color });
    srcCards[s.id] = c;
    srcPos[s.id] = { x: leftX + cardW, y: y + 26 };
  });

  const dstCards = {};
  const dstPos = {};
  const dStep = Math.min(72, (height - 120) / sc.dests.length);
  const dStartY = height * 0.52 - ((sc.dests.length - 1) * dStep) / 2 - 24;
  sc.dests.forEach((d, i) => {
    const y = dStartY + i * dStep;
    const c = createCard(stage, { x: rightX, y, w: cardW + 18, h: 48 });
    createText(c, d.name, 10, 16, { anchor: 0, size: 11.5, color: PALETTE.white });
    createText(c, d.tag, 10, 33, { anchor: 0, size: 10, color: PALETTE.slate });
    dstCards[d.id] = c;
    dstPos[d.id] = { x: rightX, y: y + 24 };
  });

  const pkt = createCard(stage, { x: leftX, y: hubY, w: 68, h: 24, fill: 0x2e1f05, stroke: PALETTE.amber, radius: 5 });
  const pktTxt = createText(pkt, 'MSG', 34, 12, { size: 10, color: PALETTE.amber });

  const steps = [];
  sc.events.forEach((ev) => {
    const srcObj = sc.sources.find((s) => s.id === ev.src);
    steps.push({ phase: 'EMIT', ev, status: `[EMIT] ${srcObj.name} (${srcObj.tag}) sends payload to matching core...` });
    steps.push({ phase: 'MATCH', ev, status: `[MATCHED] ${ev.rule}` });
  });

  const render = (step) => {
    const { ev, phase } = step;
    const sp = srcPos[ev.src];
    const hubIn = { x: hubX, y: hubY + 48 };
    const hubOut = { x: hubX + 184, y: hubY + 48 };

    lineLayer.clear();
    sc.sources.forEach((s) => drawBezierLink(lineLayer, srcPos[s.id].x, srcPos[s.id].y, hubIn.x, hubIn.y, PALETTE.border, 1.2, 0.35));
    sc.dests.forEach((d) => drawBezierLink(lineLayer, hubOut.x, hubOut.y, dstPos[d.id].x, dstPos[d.id].y, PALETTE.border, 1.2, 0.35));

    sc.sources.forEach((s) => {
      const isAct = s.id === ev.src;
      restyleCard(srcCards[s.id], { fill: isAct ? 0x2e1f05 : PALETTE.bgCard, stroke: isAct ? PALETTE.amber : PALETTE.border, strokeWidth: isAct ? 2.4 : 1.4 });
    });
    drawBezierLink(lineLayer, sp.x, sp.y, hubIn.x, hubIn.y, PALETTE.amber, 3.0, 0.95);

    if (phase === 'EMIT') {
      sc.dests.forEach((d) => restyleCard(dstCards[d.id], { fill: PALETTE.bgCard, stroke: PALETTE.border, strokeWidth: 1.4 }));
      pktTxt.text = ev.src;
      pkt.position.set(sp.x - 10, sp.y - 12);
      animate(pkt, { x: hubIn.x - 34, y: hubIn.y - 12, duration: 460, ease: 'out(3)' });
    } else {
      sc.dests.forEach((d) => {
        const matched = ev.match.includes(d.id);
        restyleCard(dstCards[d.id], { fill: matched ? 0x064e3b : PALETTE.bgDim, stroke: matched ? PALETTE.emerald : PALETTE.border, strokeWidth: matched ? 2.6 : 1.2 });
        if (matched) drawBezierLink(lineLayer, hubOut.x, hubOut.y, dstPos[d.id].x, dstPos[d.id].y, PALETTE.emerald, 3.2, 1.0);
      });
      const firstMatch = dstPos[ev.match[0]];
      pktTxt.text = 'OK ✓';
      pkt.position.set(hubOut.x - 34, hubOut.y - 12);
      animate(pkt, { x: firstMatch.x - 34, y: firstMatch.y - 12, duration: 480, ease: 'out(3)' });
    }
  };

  return { steps, render };
}
