import * as PIXI from 'pixi.js';
import { animate } from 'animejs';
import { PALETTE, createCard, createText, restyleCard } from './pixiHelpers.js';

function getFormatParts(mode) {
  if (mode === 'json_patch') {
    return {
      parts: ['{', '"user":"Ravi"', '"plan":"free"', '"role":"dev"', '"active":true', '}'],
      isTarget: (i) => i === 2,
      extractLabel: (s) => `dict["plan"] = "free"  (mutate -> "pro")`,
      mutated: '"plan":"pro"',
      hdr: 'JSON FILE PARTS (settings.json) — PARSE TO DICT -> MUTATE KEY -> WRITE BACK',
    };
  }
  if (mode === 'xml_edit') {
    return {
      parts: ['<diagram>', '<el id="1">', 'val="10k"', 'label="R1"', '</el>', '</diagram>'],
      isTarget: (i) => i === 2,
      extractLabel: () => `tag.attrib -> {'val':'10k'} (update -> '22k')`,
      mutated: 'val="22k"',
      hdr: 'XML TAG TREE (schematic.qet) — EXTRACT TAG ATTRS -> UPDATE -> WRITE BACK',
    };
  }
  if (mode === 'dict_config') {
    return {
      parts: ['# DB cfg', 'HOST=local', 'PORT=5432', '# auth', 'MODE=dev', 'LOG=info'],
      isTarget: (i) => i === 2,
      extractLabel: () => `cfg_dict["PORT"] = "5432" -> "5433" (keep comments)`,
      mutated: 'PORT=5433',
      hdr: 'TEXT / .ENV CONFIG LINES — PARSE KEY=VAL DICT -> PATCH -> KEEP COMMENTS',
    };
  }
  if (mode === 'csv_mutate') {
    return {
      parts: ['id,usd', '1, 10', '2, 25', '3, 50', '4, 15', 'EOF'],
      isTarget: (i) => i >= 1 && i <= 4,
      extractLabel: (s) => `row_dict = {'usd': ${s.split(',')[1]?.trim() || 0}} -> add inr`,
      mutated: null,
      hdr: 'CSV STREAM (orders.csv) — DICTREADER EXTRACT -> COMPUTE COL -> DICTWRITER',
    };
  }
  return {
    parts: ['HDR', 'R1:10', 'R2:25', 'TAG_A', 'R3:40', 'TAG_B', 'R4:88', 'EOF', 'R5:12', 'PAD'],
    isTarget: (i) => i >= 2 && i <= 4,
    extractLabel: (s) => `Extract block "${s}" into RAM staging buffer`,
    mutated: null,
    hdr: '1. SOURCE FILE ON DISK (BYTE / RECORD BLOCKS)',
  };
}

/**
 * Tier 5 PixiJS + Anime.js Visualizer covering all 15 File-Based I/O Patterns:
 *   Band 1 (Top):    SOURCE FILE ON DISK (Text/JSON/XML/CSV/Binary parts) + Read Cursor
 *   Band 2 (Middle): RAM EXTRACTION & DICT/STRUCT STAGING BUFFER
 *   Band 3 (Bottom): UPDATED OUTPUT FILE (Written part-by-part or Patched in-place)
 */
export function createFileIoVisualizer({ stage, width, height, pattern, params }) {
  const mode = pattern.mode;
  const fmt = getFormatParts(mode);
  const total = Math.min(params.totalBlocks || fmt.parts.length, 10);
  const chunkSize = mode === 'chunk_read' || mode === 'mmap_window' ? Math.min(params.chunkSize || 2, 3) : 1;
  const slotW = Math.min(92, (width - 130) / total - 8);
  const gap = 8;
  const startX = (width - total * (slotW + gap) + gap) / 2;

  const ySrc = height * 0.24;
  const yBuf = height * 0.53;
  const yOut = height * 0.81;

  createText(stage, `SCENARIO: ${pattern.exampleInput}`, 24, 18, { anchor: 0, size: 11.5, color: PALETTE.amber });
  createText(stage, fmt.hdr, startX, ySrc - 34, { anchor: 0, size: 10.5, color: PALETTE.cyan });
  createText(stage, '2. RAM EXTRACTION BUFFER (PARSE TO DICT / RECORD -> TRANSFORM)', startX, yBuf - 34, { anchor: 0, size: 10.5, color: PALETTE.violet });
  const outTitle =
    mode === 'inplace_seek'
      ? '3. IN-PLACE SEEK & OVERWRITE TARGET (r+b DIRECT SLOT PATCH)'
      : mode === 'atomic_rewrite'
      ? '3. STAGED .TMP FILE -> ATOMIC os.replace() SWAP'
      : mode === 'wal_compact'
      ? '3. WRITE-AHEAD LOG (WAL) -> COMPACTED SNAPSHOT'
      : '3. UPDATED OUTPUT FILE (UNTOUCHED KEPT + TARGETS UPDATED PART-BY-PART)';
  createText(stage, outTitle, startX, yOut - 34, { anchor: 0, size: 10.5, color: PALETTE.emerald });

  const sampleParts = fmt.parts;
  const srcCards = [];
  const outCards = [];
  const outTexts = [];
  for (let i = 0; i < total; i++) {
    const x = startX + i * (slotW + gap);
    const partLbl = sampleParts[i] || `B${i}`;
    const sCard = createCard(stage, { x, y: ySrc - 18, w: slotW, h: 46 });
    createText(sCard, partLbl, slotW / 2, 16, { size: 10 });
    createText(sCard, `@${i * 32}B`, slotW / 2, 34, { size: 9, color: PALETTE.slate });
    srcCards.push(sCard);

    const oCard = createCard(stage, { x, y: yOut - 18, w: slotW, h: 46, fill: PALETTE.bgDim });
    const oTxt = createText(oCard, mode === 'inplace_seek' ? partLbl : '---', slotW / 2, 23, { size: 10, color: PALETTE.slate });
    outCards.push(oCard);
    outTexts.push(oTxt);
  }

  const readCursor = new PIXI.Graphics();
  stage.addChild(readCursor);

  const bufCard = createCard(stage, { x: width * 0.5 - 210, y: yBuf - 18, w: 420, h: 48, fill: 0x1e1b4b, stroke: PALETTE.violet });
  const bufText = createText(bufCard, 'Staging Buffer Ready', 210, 24, { size: 11.5, color: PALETTE.white });

  const packet = createCard(stage, { x: startX, y: ySrc, w: 88, h: 28, fill: 0x2e1f05, stroke: PALETTE.amber, radius: 5 });
  const pktTxt = createText(packet, '', 44, 14, { size: 9.5, color: PALETTE.amber });

  const steps = [];
  if (mode === 'inplace_seek') {
    const targetSlot = Math.min(params.seekTarget || 3, total - 1);
    steps.push({ cursor: [0], action: 'SEEK', outSlot: -1, buf: `f.seek(${targetSlot * 32}) — jump directly to target byte offset`, status: `Seek directly to byte offset ${targetSlot * 32}` });
    steps.push({ cursor: [targetSlot], action: 'EXTRACT', outSlot: -1, buf: `Read fixed struct '${sampleParts[targetSlot] || `B${targetSlot}`}' into RAM`, status: `Extracted part at slot ${targetSlot} without reading full file` });
    steps.push({ cursor: [targetSlot], action: 'PATCH', outSlot: targetSlot, patchVal: 'PATCH*', buf: `Mutate in RAM -> overwrite @${targetSlot * 32}B in place`, status: `Patched slot ${targetSlot} in-place; other slots untouched!` });
  } else if (mode === 'column_proj') {
    const targetCol = Math.min(params.seekTarget || 2, total - 1);
    steps.push({ cursor: [total - 1], action: 'EXTRACT', outSlot: -1, buf: `Read Footer metadata -> Col ${targetCol} at @${targetCol * 32}B`, status: 'Read Footer offsets first' });
    steps.push({ cursor: [targetCol, Math.min(total - 1, targetCol + 1)], action: 'PATCH', outSlot: targetCol, patchVal: 'COL_OK', buf: `Byte-range seek -> extracted ONLY target column bytes`, status: `Skipped ${(total - 2) * 32}B of unused columns on disk!` });
  } else {
    for (let i = 0; i < total; i += chunkSize) {
      const span = Array.from({ length: Math.min(chunkSize, total - i) }, (_, k) => i + k);
      const rawLbl = span.map((idx) => sampleParts[idx] || `B${idx}`).join('+');
      const isMarked = fmt.isTarget(i);
      const outVal = isMarked
        ? fmt.mutated || (mode === 'csv_mutate' ? `${rawLbl},*` : mode === 'atomic_rewrite' ? `${rawLbl}*` : mode === 'wal_compact' ? `WAL:${i}` : `UPD:${rawLbl}`)
        : rawLbl;

      steps.push({
        cursor: span,
        action: 'EXTRACT',
        outSlot: -1,
        buf: isMarked ? fmt.extractLabel(rawLbl) : `Read part "${rawLbl}" (no mutation needed)`,
        status: `Step 1: Read & extract part "${rawLbl}" into RAM`,
      });
      steps.push({
        cursor: span,
        action: 'WRITE',
        outSlot: i,
        span,
        patchVal: outVal,
        isMarked,
        buf: isMarked ? `Updated target part -> write "${outVal}" back to file` : `Keep untouched part "${rawLbl}" verbatim in output`,
        status: isMarked ? `Step 2: Wrote updated part "${outVal}"` : `Step 2: Preserved "${rawLbl}" verbatim`,
      });
    }
  }

  const render = (step, stepIdx) => {
    if (stepIdx === 0) {
      outCards.forEach((c, i) => {
        restyleCard(c, { fill: PALETTE.bgDim, stroke: PALETTE.border });
        outTexts[i].text = mode === 'inplace_seek' ? (sampleParts[i] || `B${i}`) : '---';
        outTexts[i].style.fill = PALETTE.slate;
      });
    }

    const first = step.cursor[0];
    const last = step.cursor[step.cursor.length - 1];
    const cx0 = startX + first * (slotW + gap) - 4;
    const cw = (last - first + 1) * (slotW + gap) - gap + 8;
    readCursor.clear();
    readCursor
      .roundRect(cx0, ySrc - 23, cw, 56, 8)
      .fill({ color: PALETTE.cyan, alpha: 0.14 })
      .stroke({ color: PALETTE.cyan, width: 2.2 });

    srcCards.forEach((c, i) => {
      const active = step.cursor.includes(i);
      restyleCard(c, { fill: active ? 0x16243a : PALETTE.bgCard, stroke: active ? PALETTE.cyan : PALETTE.border });
    });

    bufText.text = step.buf;

    const srcCenterX = cx0 + cw / 2 - 44;
    pktTxt.text = step.patchVal || sampleParts[first] || `B${first}`;
    if (step.action === 'EXTRACT' || step.action === 'SEEK') {
      packet.position.set(srcCenterX, ySrc);
      animate(packet, { x: width * 0.5 - 44, y: yBuf - 8, duration: 460, ease: 'out(3)' });
    } else {
      const targetIndices = step.span || [step.outSlot];
      targetIndices.forEach((idx) => {
        if (idx >= 0 && idx < outCards.length) {
          restyleCard(outCards[idx], {
            fill: step.isMarked === false ? 0x16243a : 0x064e3b,
            stroke: step.isMarked === false ? PALETTE.cyan : PALETTE.emerald,
          });
          outTexts[idx].text = step.patchVal;
          outTexts[idx].style.fill = PALETTE.white;
        }
      });
      const destX = startX + targetIndices[0] * (slotW + gap);
      packet.position.set(width * 0.5 - 44, yBuf - 8);
      animate(packet, { x: destX, y: yOut - 10, duration: 460, ease: 'out(3)' });
    }
  };

  return { steps, render };
}
