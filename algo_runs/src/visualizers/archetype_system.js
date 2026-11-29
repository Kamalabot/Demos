import * as PIXI from 'pixi.js';
import { animate } from 'animejs';
import { PALETTE, createCard, createText, restyleCard } from './pixiHelpers.js';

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
  if (mode === 'lru_cache') {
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
  // sys_pipeline & rate_limiter
  return {
    banner: `${pattern.name.toUpperCase()}: Multi-Source Payloads checked against Router Rules -> Routed to Matching Destinations!`,
    hubTitle: mode === 'rate_limiter' ? `TOKEN BUCKET\nCap: ${params.capacity || 5} tokens` : 'SCHEMA & RULE\nROUTER CORE',
    sources: [
      { id: 'S1', name: 'ProClient', tag: 'hdr: valid/pro', color: PALETTE.emerald },
      { id: 'S2', name: 'CSV Ingest', tag: 'fmt: text/csv', color: PALETTE.cyan },
      { id: 'S3', name: 'BurstBot', tag: 'rate: 999 req/s', color: PALETTE.rose },
    ],
    dests: [
      { id: 'D1', name: 'Core API 200', tag: 'accept: valid' },
      { id: 'D2', name: 'Warehouse DB', tag: 'accept: csv/ok' },
      { id: 'D3', name: 'Vector Index', tag: 'accept: embed' },
      { id: 'D4', name: '429 / DLQ Sink', tag: 'reject/throttle' },
    ],
    events: [
      { src: 'S1', match: ['D1', 'D3'], rule: 'ProClient token & schema MATCHED -> Connected to Core API + Vector Index!' },
      { src: 'S2', match: ['D2'], rule: 'CSV Ingest matched format rule -> Streamed to Warehouse DB!' },
      { src: 'S3', match: ['D4'], rule: 'BurstBot exceeded token quota -> Rejected to 429 / DLQ Sink!' },
    ],
  };
}

function drawBezierLink(gfx, x1, y1, x2, y2, color, width, alpha = 1) {
  const mx = (x1 + x2) * 0.5;
  gfx.moveTo(x1, y1).bezierCurveTo(mx, y1, mx, y2, x2, y2).stroke({ color, width, alpha });
}

/**
 * Overhauled Tier 6 PixiJS + Anime.js Visualizer:
 * Explicitly shows Multiple Sources -> Matcher/Broker Hub -> Multiple Destinations
 * with real attribute/topic matching arcs lit up step-by-step.
 */
export function createSystemVisualizer({ stage, width, height, pattern, params }) {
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

  // Center Hub
  const hubY = height * 0.52 - 48;
  const hubCard = createCard(stage, { x: hubX, y: hubY, w: 184, h: 96, fill: 0x1e1b4b, stroke: PALETTE.violet, strokeWidth: 2 });
  createText(hubCard, sc.hubTitle, 92, 48, { size: 11.5, color: PALETTE.white });

  // Source Cards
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

  // Destination Cards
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

  // Build 2 phases per event: (1) Emit Source -> Hub, (2) Match & Connect to specific Destinations
  const steps = [];
  sc.events.forEach((ev) => {
    const srcObj = sc.sources.find((s) => s.id === ev.src);
    steps.push({
      phase: 'EMIT',
      ev,
      status: `[EMIT] ${srcObj.name} (${srcObj.tag}) sends payload to matching core...`,
    });
    steps.push({
      phase: 'MATCH',
      ev,
      status: `[MATCHED] ${ev.rule}`,
    });
  });

  const render = (step) => {
    const { ev, phase } = step;
    const sp = srcPos[ev.src];
    const hubIn = { x: hubX, y: hubY + 48 };
    const hubOut = { x: hubX + 184, y: hubY + 48 };

    lineLayer.clear();
    // Dim baseline mesh
    sc.sources.forEach((s) => drawBezierLink(lineLayer, srcPos[s.id].x, srcPos[s.id].y, hubIn.x, hubIn.y, PALETTE.border, 1.2, 0.35));
    sc.dests.forEach((d) => drawBezierLink(lineLayer, hubOut.x, hubOut.y, dstPos[d.id].x, dstPos[d.id].y, PALETTE.border, 1.2, 0.35));

    // Active Source highlight + incoming arc
    sc.sources.forEach((s) => {
      const isAct = s.id === ev.src;
      restyleCard(srcCards[s.id], {
        fill: isAct ? 0x2e1f05 : PALETTE.bgCard,
        stroke: isAct ? PALETTE.amber : PALETTE.border,
        strokeWidth: isAct ? 2.4 : 1.4,
      });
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
        restyleCard(dstCards[d.id], {
          fill: matched ? 0x064e3b : PALETTE.bgDim,
          stroke: matched ? PALETTE.emerald : PALETTE.border,
          strokeWidth: matched ? 2.6 : 1.2,
        });
        if (matched) {
          drawBezierLink(lineLayer, hubOut.x, hubOut.y, dstPos[d.id].x, dstPos[d.id].y, PALETTE.emerald, 3.2, 1.0);
        }
      });
      const firstMatch = dstPos[ev.match[0]];
      pktTxt.text = 'OK ✓';
      pkt.position.set(hubOut.x - 34, hubOut.y - 12);
      animate(pkt, { x: firstMatch.x - 34, y: firstMatch.y - 12, duration: 480, ease: 'out(3)' });
    }
  };

  return { steps, render };
}
