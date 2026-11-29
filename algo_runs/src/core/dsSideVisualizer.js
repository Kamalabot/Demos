import { animate } from 'animejs';

/**
 * Renders an explicit, animated Data Structure object (Queue, Stack, Singly LL,
 * Doubly Linked List, Dict/HashMap, or Diff-Graph) alongside the active pattern stage.
 * Reusable both in step-synced playback (`syncFromStep`) and in interactive `/playground.html`.
 */
export class DsSideVisualizer {
  constructor(containerEl) {
    this.container = containerEl;
    this.dsType = 'queue';
    this.items = [];
    this.opLabel = 'INIT';
  }

  setMode(dsType, patternName = '') {
    this.dsType = dsType || 'queue';
    this.items = [];
    this.opLabel = patternName ? `OBJ: ${this.dsType.toUpperCase()}` : 'READY';
    this.render();
  }

  /** Derive a visual DS state snapshot automatically from any visualizer step. */
  syncFromStep(pattern, step, stepIdx) {
    this.dsType = pattern.dsType || 'queue';
    const tag = step?.status || '';
    const idx = stepIdx ?? 0;

    if (this.dsType === 'stack') {
      if (idx === 0) this.items = ['frame_0'];
      const frame = step?.active ? String(step.active[0] ?? idx) : `S${idx}`;
      if (idx % 3 === 2 && this.items.length > 1) {
        const popped = this.items.pop();
        this.opLabel = `POP(${popped})`;
      } else {
        if (this.items.length >= 4) this.items.shift();
        this.items.push(frame);
        this.opLabel = `PUSH(${frame})`;
      }
    } else if (this.dsType === 'queue') {
      if (idx === 0) this.items = [];
      const item = step?.val ?? step?.ev?.src ?? (step?.active ? step.active.join(',') : `item_${idx}`);
      if (this.items.length >= 3) {
        const out = this.items.shift();
        this.opLabel = `DEQ(${out}) / ENQ(${item})`;
      } else {
        this.opLabel = `ENQUEUE(${item})`;
      }
      this.items.push(String(item).slice(0, 10));
    } else if (this.dsType === 'll') {
      const n = Math.min(5, step?.n || step?.arr?.length || 4);
      const ptrA = step?.slow ?? step?.l ?? idx % n;
      const ptrB = step?.fast ?? step?.r ?? (idx + 1) % n;
      this.items = Array.from({ length: n }, (_, i) => ({
        val: step?.arr ? step.arr[i] : `N${i}`,
        tag: i === ptrA && i === ptrB ? 'L/R' : i === ptrA ? 'SLOW/L' : i === ptrB ? 'FAST/R' : '',
      }));
      this.opLabel = `LL Walk -> idx (${ptrA}, ${ptrB})`;
    } else if (this.dsType === 'dll') {
      const snap = step?.snapshot || ['emb:42', 'usr:7', 'cfg:1'];
      this.items = snap.slice(0, 4).map((v, i) => ({
        val: v,
        tag: i === 0 ? 'MRU' : i === snap.length - 1 ? 'LRU' : '',
      }));
      this.opLabel = step?.hit ? `DLL PROMOTE(${snap[0]})` : `DLL LINK(${snap[0]})`;
    } else if (this.dsType === 'dict') {
      if (idx === 0) this.items = [{ k: 'state', v: 'init', hot: false }];
      const k = step?.cursor ? `slot@${step.cursor[0] * 32}` : `key_${idx}`;
      const v = step?.patchVal || step?.ch || `v${idx}`;
      const existing = this.items.find((e) => e.k === k);
      this.items.forEach((e) => (e.hot = false));
      if (existing) {
        existing.v = String(v).slice(0, 10);
        existing.hot = true;
      } else {
        if (this.items.length >= 4) this.items.shift();
        this.items.push({ k, v: String(v).slice(0, 10), hot: true });
      }
      this.opLabel = `DICT[${k}] = ${v}`;
    } else {
      // 'graph' — Live Diff-Graph / Node-Link object
      const activeIds = step?.active || step?.ev?.match || ['N1'];
      const visIds = step?.visited || [];
      this.items = [
        { id: 'ROOT', role: 'base', state: 'done' },
        { id: activeIds[0] || 'A', role: step?.ev ? `src:${step.ev.src}` : '+delta', state: 'active' },
        { id: visIds[0] || 'B', role: 'settled', state: 'done' },
        { id: activeIds[1] || 'C', role: step?.phase === 'MATCH' ? 'matched' : 'link', state: step?.phase === 'MATCH' ? 'match' : 'idle' },
      ];
      this.opLabel = tag.slice(0, 26) || 'DIFF-GRAPH UPDATE';
    }

    this.render();
  }

  render() {
    if (!this.container) return;
    const headerTitle = {
      queue: 'LIVE QUEUE (FIFO)',
      stack: 'LIVE STACK (LIFO)',
      ll: 'SINGLY LINKED LIST',
      dll: 'DOUBLY LINKED LIST',
      dict: 'LIVE DICT / BUFFER',
      graph: 'DIFF / LINK GRAPH',
    }[this.dsType] || 'DATA STRUCTURE';

    let bodyHtml = '';
    if (this.dsType === 'stack') {
      const rev = [...this.items].reverse();
      bodyHtml = `<div class="ds-stack-well">${
        rev
          .map(
            (v, i) =>
              `<div class="ds-node ${i === 0 ? 'hot' : ''}">${i === 0 ? '<span class="ptr">TOP</span>' : ''}<span>${v}</span></div>`
          )
          .join('') || '<div class="ds-empty">Stack Empty</div>'
      }</div>`;
    } else if (this.dsType === 'queue') {
      bodyHtml = `<div class="ds-queue-belt">${
        this.items
          .map(
            (v, i) =>
              `<div class="ds-node ${i === this.items.length - 1 ? 'hot' : ''}">
                ${i === 0 ? '<span class="ptr">FRONT</span>' : ''}
                <span>${v}</span>
                ${i === this.items.length - 1 ? '<span class="ptr rear">REAR</span>' : ''}
              </div>`
          )
          .join('<span class="ds-arrow">&larr;</span>') || '<div class="ds-empty">Queue Empty</div>'
      }</div>`;
    } else if (this.dsType === 'll' || this.dsType === 'dll') {
      const arrow = this.dsType === 'dll' ? '&rlarr;' : '&rarr;';
      bodyHtml = `<div class="ds-ll-chain">${
        this.items
          .map(
            (n) =>
              `<div class="ds-ll-node ${n.tag ? 'hot' : ''}">
                ${n.tag ? `<span class="ptr">${n.tag}</span>` : ''}
                <span class="ll-val">${n.val}</span>
                <span class="ll-next">${this.dsType === 'dll' ? '⇄' : '•→'}</span>
              </div>`
          )
          .join(`<span class="ds-arrow">${arrow}</span>`) + '<span class="ds-null">null</span>'
      }</div>`;
    } else if (this.dsType === 'dict') {
      bodyHtml = `<div class="ds-dict-rows">${this.items
        .map(
          (e) =>
            `<div class="ds-dict-row ${e.hot ? 'hot' : ''}"><span class="dk">${e.k}</span><span>:</span><span class="dv">${e.v}</span></div>`
        )
        .join('')}</div>`;
    } else {
      // Diff-Graph / Node-Edge SVG
      bodyHtml = `
        <svg class="ds-diff-svg" viewBox="0 0 210 132">
          <line x1="42" y1="30" x2="105" y2="68" stroke="#38bdf8" stroke-width="2" />
          <line x1="105" y1="68" x2="170" y2="32" stroke="#34d399" stroke-width="2.2" />
          <line x1="105" y1="68" x2="170" y2="104" stroke="#fbbf24" stroke-width="2" stroke-dasharray="4 3" />
          ${this.items
            .slice(0, 4)
            .map((n, i) => {
              const coords = [
                [42, 30],
                [105, 68],
                [170, 32],
                [170, 104],
              ][i];
              const fill = n.state === 'active' ? '#78350f' : n.state === 'match' || n.state === 'done' ? '#064e3b' : '#121c2d';
              const stroke = n.state === 'active' ? '#fbbf24' : n.state === 'match' || n.state === 'done' ? '#34d399' : '#38bdf8';
              return `
                <g class="ds-svg-node">
                  <circle cx="${coords[0]}" cy="${coords[1]}" r="18" fill="${fill}" stroke="${stroke}" stroke-width="2" />
                  <text x="${coords[0]}" y="${coords[1] + 3}" text-anchor="middle" fill="#f8fafc" font-size="10" font-family="monospace">${n.id}</text>
                  <text x="${coords[0]}" y="${coords[1] + 28}" text-anchor="middle" fill="#94a3b8" font-size="8.5" font-family="monospace">${n.role}</text>
                </g>`;
            })
            .join('')}
        </svg>`;
    }

    this.container.innerHTML = `
      <div class="ds-side-hdr">
        <span>${headerTitle}</span>
        <span class="ds-op-badge">${this.opLabel}</span>
      </div>
      <div class="ds-side-body">${bodyHtml}</div>
    `;

    const hotEls = this.container.querySelectorAll('.ds-node.hot, .ds-ll-node.hot, .ds-dict-row.hot');
    if (hotEls.length) {
      animate(hotEls, { scale: [0.92, 1], duration: 280, ease: 'out(3)' });
    }
  }
}
