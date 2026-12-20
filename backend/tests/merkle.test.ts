import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { hashLeaf, merkleProof, merkleRoot, verifyProof } from '../src/modules/ledger/merkle.ts';

function sha256Hex(input: string): string {
  return createHash('sha256').update(input, 'utf8').digest('hex');
}

describe('Merkle agaci (merkle.ts)', () => {
  const sampleHashes = [1, 2, 3, 4, 5].map((i) => sha256Hex(`event-${i}`));

  it('1 yaprak: kok = yaprak, kanit bos dizi, dogrulama gecer', () => {
    const single = sampleHashes.slice(0, 1);
    const eventHash = single[0]!;
    const root = merkleRoot(single);
    const proof = merkleProof(single, 0);

    expect(root).toBe(hashLeaf(eventHash).toString('hex'));
    expect(proof).toEqual([]);
    expect(verifyProof(eventHash, proof, root)).toBe(true);
  });

  it.each([2, 3, 5])('%i yaprak: her yaprak kaniti ayni koke ulasir', (count) => {
    const hashes = sampleHashes.slice(0, count);
    const root = merkleRoot(hashes);
    expect(root).toMatch(/^[0-9a-f]{64}$/);

    for (let i = 0; i < hashes.length; i += 1) {
      const proof = merkleProof(hashes, i);
      expect(proof.length).toBeGreaterThan(0);
      expect(verifyProof(hashes[i]!, proof, root)).toBe(true);
    }
  });

  it('3 yaprak: son dugum kendisiyle eslenir (deterministik kanit)', () => {
    const hashes = sampleHashes.slice(0, 3);
    const root = merkleRoot(hashes);
    const lastLeafHex = hashLeaf(hashes[2]!).toString('hex');
    const proofLast = merkleProof(hashes, 2);

    expect(proofLast[0]).toEqual({ position: 'R', hash: lastLeafHex });
    expect(verifyProof(hashes[2]!, proofLast, root)).toBe(true);
  });

  it('bozuk kanit, yanlis pozisyon, yanlis kok veya degismis yaprak reddedilir', () => {
    const hashes = sampleHashes.slice(0, 5);
    const root = merkleRoot(hashes);
    const proof = merkleProof(hashes, 1);
    const firstStep = proof[0]!;

    // Hash bozulmasi
    const tamperedHash = [
      { ...firstStep, hash: sha256Hex('tampered') },
      ...proof.slice(1),
    ];
    expect(verifyProof(hashes[1]!, tamperedHash, root)).toBe(false);

    // Pozisyon bozulmasi
    const flippedPosition = [
      { ...firstStep, position: firstStep.position === 'L' ? ('R' as const) : ('L' as const) },
      ...proof.slice(1),
    ];
    expect(verifyProof(hashes[1]!, flippedPosition, root)).toBe(false);

    // Baska olay hash'i ile ayni kanit
    expect(verifyProof(hashes[0]!, proof, root)).toBe(false);

    // Baska gunun koku
    const otherRoot = merkleRoot(sampleHashes.slice(0, 2));
    expect(verifyProof(hashes[1]!, proof, otherRoot)).toBe(false);

    // Gecersiz hex
    expect(verifyProof('not-hex', proof, root)).toBe(false);
  });

  it('bos dizi ve sinir disi dizin hata verir', () => {
    expect(() => merkleRoot([])).toThrow();
    expect(() => merkleProof([], 0)).toThrow();
    expect(() => merkleProof(sampleHashes.slice(0, 2), -1)).toThrow();
    expect(() => merkleProof(sampleHashes.slice(0, 2), 2)).toThrow();
  });
});
