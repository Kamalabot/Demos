import Two from 'two.js';
import { animate } from 'animejs';

const COLORS = {
  inFill: '#0f1d32',
  inStroke: '#38bdf8',
  gateFill: '#172554',
  gateStroke: '#a78bfa',
  outFill: '#064e3b',
  outStroke: '#34d399',
  dropFill: '#4c0519',
  dropStroke: '#fb7185',
  text: '#f1f5f9',
  muted: '#94a3b8',
};

function makeVecCapsule(two, x, y, w, h, label, fill, stroke) {
  const g = two.makeGroup();
  const rect = two.makeRoundedRectangle(0, 0, w, h, 8);
  rect.fill = fill;
  rect.stroke = stroke;
  rect.linewidth = 1.8;
  const txt = two.makeText(String(label), 0, 1, {
    family: 'JetBrains Mono, Consolas, monospace',
    size: 12,
    weight: 600,
    fill: COLORS.text,
  });
  g.add(rect, txt);
  g.translation.set(x, y);
  return { group: g, rect, txt };
}

function buildInputData(mode, params) {
  const n = params.itemCount || 5;
  if (mode === 'filter') return [12, -5, 8, -1, 19, 3, -4].slice(0, n);
  if (mode === 'groupby') return ['A:10', 'B:5', 'A:3', 'C:7', 'B:2', 'A:4'].slice(0, n);
  if (mode === 'join') return ['u:42', 'u:17', 'u:42', 'u:99', 'u:17', 'u:08'].slice(0, n);
  if (mode === 'set') return ['1', '2', '3', '4', '5', '6'].slice(0, n);
  if (mode === 'flatten') return ['[1,2]', '[3,4]', '[5]', '[6,7]', '[8,9]'].slice(0, n);
  if (mode === 'sort') return ['C:1', 'A:3', 'D:0', 'B:2', 'E:5', 'F:4', 'G:2'].slice(0, n);
  if (mode === 'dedup') return ['A', 'B', 'A', 'C', 'B', 'D', 'A'].slice(0, n);
  if (mode === 'partition') return [72, 31, 88, 19, 64, 42, 95].slice(0, n);
  if (mode === 'zip') return ['a:10', 'b:20', 'c:30', 'd:40', 'e:50', 'f:60'].slice(0, n);
  if (mode === 'pivot') return ['R0C0', 'R0C1', 'R1C0', 'R1C1', 'R2C0', 'R2C1'].slice(0, n);
  return [10, 20, 30, 40, 50, 60, 70].slice(0, n);
}

function transformItem(mode, val, idx, params) {
  if (mode === 'map') return `${val * (params.multiplier || 84)}`;
  if (mode === 'filter') return val >= (params.threshold ?? 0) ? `${val} (KEEP)` : 'DROP';
  if (mode === 'reduce') return `acc += ${val}`;
  if (mode === 'groupby') return `Bucket ${String(val).split(':')[0]}`;
  if (mode === 'join') return `${val}+Name`;
  if (mode === 'set') return idx % 2 === 0 ? `${val} ∈ A∩B` : `${val} ∈ A-B`;
  if (mode === 'flatten') return String(val).replace(/[\[\]]/g, '');
  if (mode === 'sort') return val;
  if (mode === 'partition') return val >= (params.threshold ?? 50) ? `PASS(${val})` : `DLQ(${val})`;
  if (mode === 'zip') return `(${String(val).replace(':', ', ')})`;
  if (mode === 'pivot') return String(val).replace('R', 'C_').replace('C', 'R_');
  return String(val);
}

/**
 * Tier 1 Two.js + Anime.js Pipeline Visualizer covering all 12 Data Transform patterns.
 */
export function createPipelineVisualizer({ two, width, height, pattern, params }) {
  const mode = pattern.mode;
  const inputs = buildInputData(mode, params);
  const cy = height * 0.5;
  const leftX = Math.max(105, width * 0.16);
  const midX = width * 0.5;
  const rightX = Math.min(width - 115, width * 0.84);

  // Column labels
  two.makeText(`SCENARIO: ${pattern.exampleInput} -> ${pattern.exampleOutput}`, width * 0.5, height - 22, {
    family: 'JetBrains Mono, monospace',
    size: 11,
    weight: 600,
    fill: '#fbbf24',
  });
  two.makeText('INPUT STREAM', leftX, 34, { family: 'JetBrains Mono, monospace', size: 12, weight: 700, fill: '#38bdf8' });
  two.makeText(`STAGE: ${pattern.name.split('(')[0].trim().toUpperCase()}`, midX, 34, { family: 'JetBrains Mono, monospace', size: 12, weight: 700, fill: '#a78bfa' });
  two.makeText('OUTPUT / SINK', rightX, 34, { family: 'JetBrains Mono, monospace', size: 12, weight: 700, fill: '#34d399' });

  // Flow rails
  const rail1 = two.makeLine(leftX + 60, cy, midX - 82, cy);
  rail1.stroke = '#1e3a5f';
  rail1.linewidth = 2;
  const rail2 = two.makeLine(midX + 82, cy, rightX - 68, cy);
  rail2.stroke = '#1e3a5f';
  rail2.linewidth = 2;

  // Center operator gate
  const gate = makeVecCapsule(two, midX, cy, 156, 84, mode.toUpperCase(), COLORS.gateFill, COLORS.gateStroke);
  const accText = two.makeText('', midX, cy + 68, {
    family: 'JetBrains Mono, monospace',
    size: 13,
    weight: 700,
    fill: '#fbbf24',
  });

  const startY = Math.max(78, cy - ((inputs.length - 1) * 48) / 2);
  const inNodes = inputs.map((val, i) =>
    makeVecCapsule(two, leftX, startY + i * 48, 108, 34, val, COLORS.inFill, COLORS.inStroke)
  );
  const packet = makeVecCapsule(two, leftX, startY, 104, 34, '', '#1e293b', '#fbbf24');
  packet.group.opacity = 0;

  const outNodes = [];
  const seen = new Set();
  let runningSum = 0;

  // Precompute deterministic steps
  const steps = inputs.map((val, idx) => {
    const isDrop =
      (mode === 'filter' && val < (params.threshold ?? 0)) ||
      (mode === 'dedup' && seen.has(val));
    if (mode === 'dedup') seen.add(val);
    if (mode === 'reduce') runningSum += Number(val) || 0;

    return {
      idx,
      val,
      isDrop,
      outLabel: mode === 'reduce' ? `Sum = ${runningSum}` : transformItem(mode, val, idx, params),
      runningSum,
      status: isDrop
        ? `Dropped '${val}' at ${pattern.mode} gate`
        : `Transformed '${val}' -> '${mode === 'reduce' ? runningSum : transformItem(mode, val, idx, params)}'`,
    };
  });

  const clearOutputs = () => {
    while (outNodes.length) {
      const n = outNodes.pop();
      n.group.remove();
    }
    accText.value = '';
  };

  const render = (step, stepIdx) => {
    if (stepIdx === 0) clearOutputs();

    inNodes.forEach((n, i) => {
      n.rect.stroke = i === step.idx ? '#fbbf24' : COLORS.inStroke;
      n.rect.linewidth = i === step.idx ? 2.6 : 1.6;
    });

    const srcY = startY + step.idx * 48;
    packet.txt.value = String(step.val);
    packet.group.translation.set(leftX + 20, srcY);
    packet.group.opacity = 1;
    packet.rect.fill = step.isDrop ? COLORS.dropFill : COLORS.gateFill;
    packet.rect.stroke = step.isDrop ? COLORS.dropStroke : '#fbbf24';

    const targetY = step.isDrop ? cy + 95 : startY + outNodes.length * 48;

    animate(packet.group.translation, {
      x: [midX, step.isDrop ? midX : rightX],
      y: [cy, targetY],
      duration: 620,
      ease: 'out(3)',
      onComplete: () => {
        packet.txt.value = step.outLabel;
      },
    });

    if (mode === 'reduce') {
      accText.value = `Accumulator = ${step.runningSum}`;
    }

    if (!step.isDrop) {
      const outNode = makeVecCapsule(
        two,
        rightX,
        startY + outNodes.length * 48,
        122,
        34,
        step.outLabel,
        COLORS.outFill,
        COLORS.outStroke
      );
      outNodes.push(outNode);
    }
  };

  return { steps, render, destroy: () => clearOutputs() };
}
