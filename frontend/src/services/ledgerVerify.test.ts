import { describe, expect, it } from 'vitest';
import { api, setApiMode } from './api.ts';
import {
  GENESIS_PREV_HASH,
  buildMerkleTree,
  bytesToHex,
  computeEventHash,
  computeInternalHash,
  computeLeafHash,
  parseReceiptJson,
  verifyReceipt,
} from './ledgerVerify.ts';
import { resetMockStore } from './mockApi.ts';
import type { Receipt } from './types.ts';

async function makeChainReceipts(count: number, day = '2026-12-18'): Promise<{
  receipts: Receipt[];
  root: string;
}> {
  const events: Array<{
    eventId: string;
    seq: number;
    type: 'EARN';
    canonical: string;
    commitment: string;
    prevHash: string;
    hash: string;
  }> = [];

  let prevHash = GENESIS_PREV_HASH;
  for (let i = 1; i <= count; i++) {
    const commitment = i.toString(16).padStart(64, 'a');
    const hash = await computeEventHash(prevHash, i, 'EARN', commitment);
    events.push({
      eventId: `evt-${i}`,
      seq: i,
      type: 'EARN',
      canonical: JSON.stringify({ v: 1, eventId: `evt-${i}`, type: 'EARN', grams: 1000 * i, points: 10 * i, day }),
      commitment,
      prevHash,
      hash,
    });
    prevHash = hash;
  }

  const { root, proofs } = await buildMerkleTree(events.map((e) => e.hash));
  if (!root) throw new Error('Kok bos olmamali');

  const receipts: Receipt[] = events.map((e, idx) => ({
    eventId: e.eventId,
    seq: e.seq,
    type: e.type,
    canonical: e.canonical,
    commitment: e.commitment,
    hash: e.hash,
    prevHash: e.prevHash,
    day,
    merkleRoot: root,
    proof: proofs[idx] ?? [],
  }));

  return { receipts, root };
}

describe('ledgerVerify — Merkle agaci ve makbuz dogrulama', () => {
  it.each([1, 2, 3, 5])('%i yaprakli el yapimi agacta tum yapraklar dogrulanir', async (leafCount) => {
    const { receipts, root } = await makeChainReceipts(leafCount);

    // El yapimi kok hesabini ayrica teyit et
    const leaves = await Promise.all(receipts.map((r) => computeLeafHash(r.hash)));
    const leafBytes = leaves.map((l) => {
      expect(l).not.toBeNull();
      return l!;
    });

    if (leafCount === 1) {
      expect(root).toBe(bytesToHex(leafBytes[0]!));
      expect(receipts[0]!.proof).toEqual([]);
    } else if (leafCount === 2) {
      const manualRoot = bytesToHex(await computeInternalHash(leafBytes[0]!, leafBytes[1]!));
      expect(root).toBe(manualRoot);
    } else if (leafCount === 3) {
      const h01 = await computeInternalHash(leafBytes[0]!, leafBytes[1]!);
      const h22 = await computeInternalHash(leafBytes[2]!, leafBytes[2]!);
      const manualRoot = bytesToHex(await computeInternalHash(h01, h22));
      expect(root).toBe(manualRoot);
    } else if (leafCount === 5) {
      const h01 = await computeInternalHash(leafBytes[0]!, leafBytes[1]!);
      const h23 = await computeInternalHash(leafBytes[2]!, leafBytes[3]!);
      const h44 = await computeInternalHash(leafBytes[4]!, leafBytes[4]!);
      const h0123 = await computeInternalHash(h01, h23);
      const h4444 = await computeInternalHash(h44, h44);
      const manualRoot = bytesToHex(await computeInternalHash(h0123, h4444));
      expect(root).toBe(manualRoot);
    }

    for (const receipt of receipts) {
      const result = await verifyReceipt(receipt, root);
      expect(result.sealed).toBe(true);
      expect(result.chainOk).toBe(true);
      expect(result.inclusionOk).toBe(true);
      expect(result.rootMatches).toBe(true);
      expect(result.computedRoot).toBe(root);
    }
  });

  it('bozulmus Merkle kaniti (degisen hash veya yon) false doner', async () => {
    const { receipts, root } = await makeChainReceipts(3);
    const target = receipts[0]!;
    const firstStep = target.proof![0]!;

    const tamperedHash: Receipt = {
      ...target,
      proof: [{ position: firstStep.position, hash: 'f'.repeat(64) }, ...target.proof!.slice(1)],
    };
    const res1 = await verifyReceipt(tamperedHash, root);
    expect(res1.chainOk).toBe(true);
    expect(res1.inclusionOk).toBe(false);
    expect(res1.rootMatches).toBe(false);

    const flippedPos: Receipt = {
      ...target,
      proof: [
        { position: firstStep.position === 'L' ? 'R' : 'L', hash: firstStep.hash },
        ...target.proof!.slice(1),
      ],
    };
    const res2 = await verifyReceipt(flippedPos, root);
    expect(res2.inclusionOk).toBe(false);
    expect(res2.rootMatches).toBe(false);
  });

  it('degistirilmis olay alani chainOk false doner', async () => {
    const { receipts, root } = await makeChainReceipts(2);
    const tampered: Receipt = { ...receipts[1]!, seq: 99 };
    const result = await verifyReceipt(tampered, root);
    expect(result.chainOk).toBe(false);
  });

  it('yayimlanan kok uyusmazsa rootMatches false doner', async () => {
    const { receipts } = await makeChainReceipts(2);
    const result = await verifyReceipt(receipts[0]!, 'e'.repeat(64));
    expect(result.chainOk).toBe(true);
    expect(result.inclusionOk).toBe(true);
    expect(result.rootMatches).toBe(false);
  });

  it('gun kapanmadiysa (proof null) sealed false doner', async () => {
    const { receipts } = await makeChainReceipts(1);
    const openReceipt: Receipt = { ...receipts[0]!, merkleRoot: null, proof: null };
    const result = await verifyReceipt(openReceipt);
    expect(result.chainOk).toBe(true);
    expect(result.sealed).toBe(false);
    expect(result.inclusionOk).toBe(false);
    expect(result.rootMatches).toBe(false);
  });

  it('DEMO makbuzlari gercekten dogrulanabilir', async () => {
    setApiMode('demo');
    resetMockStore('u-citizen');
    const page = await api.myReceipts();
    const closedItem = page.items.find((i) => i.closed);
    expect(closedItem).toBeDefined();

    const receipt = await api.receiptById(closedItem!.eventId);
    const day = await api.transparencyDay(receipt.day);
    const verified = await verifyReceipt(receipt, day.merkleRoot);
    expect(verified).toMatchObject({
      chainOk: true,
      inclusionOk: true,
      rootMatches: true,
      sealed: true,
    });
  });

  it('parseReceiptJson gecersiz JSON ve eksik alanlari reddeder', () => {
    expect(parseReceiptJson('').ok).toBe(false);
    expect(parseReceiptJson('{bozuk').ok).toBe(false);
    expect(parseReceiptJson('{}').ok).toBe(false);
  });
});
