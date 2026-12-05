/**
 * @fileoverview Verification suite for @viz-eip / @viz-arch SVG & JS export across
 * all 65 EIP patterns, all 11+ Architectural Primitives, and all 5 Packet Actors.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { Container, Graphics, Text } from 'pixi.js';

import { EIP_CATALOG } from '../src/core/eipCatalog.js';
import { resolveTheme } from '../src/core/tokens.js';
import { SimLogger } from '../src/core/logger.js';
import { SimEngine } from '../src/engine/simEngine.js';
import { ContextPool } from '../src/pixi/contextPool.js';
import { ArchPrimitiveView } from '../src/pixi/archPrimitiveView.js';
import { EipNodeView } from '../src/pixi/eipNodeView.js';
import { buildVizJsExportBundle, exportVizAssetToSvg } from '../src/augmented/svgExporter.js';

const quietLogger = new SimLogger({ minLevel: 'ERROR', mirrorToConsole: false });

const ARCH_KINDS = [
  { id: 'compute_python', kind: 'compute', variant: 'python-async', label: 'Compute · Python' },
  { id: 'compute_workday', kind: 'compute', variant: 'workday-oms', label: 'Compute · Workday OMS' },
  { id: 'compute_lambda', kind: 'compute', variant: 'lambda', label: 'Compute · AWS Lambda' },
  { id: 'compute_plc', kind: 'compute', variant: 'plc-scan', label: 'Compute · PLC Scan' },
  { id: 'durable_state_pg', kind: 'durable_state', variant: 'postgresql', label: 'Durable State · PG' },
  { id: 'event_log_kafka', kind: 'event_log', variant: 'kafka', label: 'Event Log · Kafka' },
  { id: 'mediation_camel', kind: 'mediation_eip', variant: 'apache-camel', label: 'Mediation · Camel' },
  { id: 'edge_envoy', kind: 'edge_control', variant: 'envoy-apigw-iam', label: 'Edge · Envoy' },
  { id: 'cache_redis', kind: 'cache', variant: 'redis', label: 'Cache · Redis' },
  { id: 'search_opensearch', kind: 'search_index', variant: 'opensearch', label: 'Search · OpenSearch' },
  { id: 'stream_flink', kind: 'stream_processor', variant: 'apache-flink', label: 'Stream · Flink' },
  { id: 'batch_temporal', kind: 'batch_dag', variant: 'temporal', label: 'Batch · Temporal' },
  { id: 'consensus_etcd', kind: 'consensus', variant: 'consul-etcd', label: 'Consensus · etcd' },
  { id: 'mesh_istio', kind: 'service_mesh', variant: 'istio-sidecar', label: 'Mesh · Istio' },
];

function assertValidSvgExport(res, label) {
  assert.ok(res.svg.startsWith('<svg') && res.svg.endsWith('</svg>'), `${label}: invalid SVG wrapper`);
  assert.ok(res.layers.length > 0, `${label}: missing layers`);
  assert.ok(res.flatShapes.length > 0, `${label}: missing shape/text leaves`);
  assert.ok(!res.svg.includes('NaN'), `${label}: contains NaN`);
  for (const s of res.flatShapes) {
    assert.ok(s.markup && s.standaloneSvg.startsWith('<svg') && s.tightSvg.startsWith('<svg'), `${label}: missing shape SVG on ${s.id}`);
    assert.ok(!s.markup.includes('d=""') && !s.markup.includes('d="M 0 0"'), `${label}: empty path on ${s.id}`);
  }
}

test('All 65 EIP patterns export cleanly to layered SVG & JS snippets', () => {
  const theme = resolveTheme('dark-hud');
  const pool = new ContextPool(theme);

  for (const [pattern, meta] of Object.entries(EIP_CATALOG)) {
    const specNode = {
      id: 'target_asset',
      pattern,
      label: meta.label,
      position: { x: 100, y: 120 },
      ports: { in: ['IN'], out: ['OUT'], err: 'ERR' },
    };
    const sim = new SimEngine({
      meta: { seed: 42, fps: 60, resolution: [1280, 720], theme: 'dark-hud', zoomPreset: 'meso' },
      primitives: [],
      standaloneEip: [specNode],
      channels: [],
      faults: [],
    }, { logger: quietLogger });
    sim.step(16.6);

    const view = new EipNodeView(specNode, pool, theme);
    view.update(sim.nodes.get('target_asset'));

    const svgRes = exportVizAssetToSvg(view.container, { assetId: pattern, background: '#0b1020' });
    assertValidSvgExport(svgRes, `EIP:${pattern}`);

    const jsBundle = buildVizJsExportBundle({ tab: 'eip', id: pattern, label: meta.label, specNode });
    assert.ok(jsBundle.usageSnippet.includes('EipNodeView'));
    assert.ok(jsBundle.svgApiSnippet.includes('exportVizAssetToSvg'));
  }
});

test('All 11 Architectural Primitive variants export cleanly to layered SVG & JS snippets', () => {
  const theme = resolveTheme('dark-hud');
  const pool = new ContextPool(theme);

  for (const arch of ARCH_KINDS) {
    const specNode = {
      id: 'target_asset',
      kind: arch.kind,
      variant: arch.variant,
      label: arch.label,
      position: { x: 200, y: 150 },
      capacity: { partitions: 3, bufferSize: 24 },
      embeddedEip: arch.kind === 'mediation_eip' ? [{ id: 'e1', pattern: 'normalizer', label: 'XML->Canon' }] : [],
    };
    const sim = new SimEngine({
      meta: { seed: 42, fps: 60, resolution: [1280, 720], theme: 'dark-hud', zoomPreset: 'meso' },
      primitives: [specNode],
      standaloneEip: [],
      channels: [],
      faults: [],
    }, { logger: quietLogger });
    sim.step(50);

    const view = new ArchPrimitiveView(specNode, pool, theme);
    view.update(sim.nodes.get('target_asset'));

    const svgRes = exportVizAssetToSvg(view.container, { assetId: arch.id, background: '#0b1020' });
    assertValidSvgExport(svgRes, `ARCH:${arch.id}`);

    const jsBundle = buildVizJsExportBundle({ tab: 'arch', id: arch.id, label: arch.label, specNode });
    assert.ok(jsBundle.usageSnippet.includes('ArchPrimitiveView'));
  }
});

test('All 5 Packet actor variants export cleanly with pivot transform preserved', () => {
  const theme = resolveTheme('dark-hud');
  const pool = new ContextPool(theme);

  for (const kind of ['COMMAND', 'DOCUMENT', 'EVENT', 'CLAIM_TICKET', 'POISON']) {
    const root = new Container({ label: `packet-${kind.toLowerCase()}` });
    const body = pool.acquirePacketGraphic(kind);
    const overlay = new Graphics({ label: 'packet-overlay' });
    overlay.circle(0, 0, 20).stroke({ width: 1.5, color: 0x38bdf8 });
    const badge = new Text({ label: 'packet-badge', text: kind, style: { fontFamily: 'monospace', fontSize: 9, fill: 0xffffff } });
    badge.anchor.set(0.5);
    root.addChild(body, overlay, badge);

    const svgRes = exportVizAssetToSvg(root, { assetId: kind });
    assertValidSvgExport(svgRes, `PACKET:${kind}`);
    // Verify pivoted body shape keeps transform in its standaloneSvg
    const bodyShape = svgRes.flatShapes.find((s) => s.id.includes('packet-'));
    assert.ok(bodyShape && bodyShape.standaloneSvg.includes('translate('), `${kind}: expected pivot transform in standaloneSvg`);
  }
});
