import { createHash, timingSafeEqual } from 'node:crypto';

export interface MerkleProofStep {
  position: 'L' | 'R';
  hash: string;
}

const HEX_64_RE = /^[0-9a-f]{64}$/;
const LEAF_PREFIX = new Uint8Array([0x00]);
const NODE_PREFIX = new Uint8Array([0x01]);

function assertHex32(hex: string, label: string): Buffer {
  if (!HEX_64_RE.test(hex)) {
    throw new Error(`Gecersiz 32 bayt kucuk harf hex (${label}).`);
  }
  return Buffer.from(hex, 'hex');
}

/** yaprak = SHA-256(0x00 || bytes(hash)) */
export function hashLeaf(eventHashHex: string): Buffer {
  const hashBytes = assertHex32(eventHashHex, 'leaf');
  return createHash('sha256').update(LEAF_PREFIX).update(hashBytes).digest();
}

/** ic dugum = SHA-256(0x01 || sol || sag) (32'ser bayt ham) */
function hashInternal(left: Buffer, right: Buffer): Buffer {
  return createHash('sha256').update(NODE_PREFIX).update(left).update(right).digest();
}

function buildNextLevel(level: readonly Buffer[]): Buffer[] {
  const next: Buffer[] = [];
  for (let i = 0; i < level.length; i += 2) {
    const left = level[i];
    if (!left) continue;
    // Tek sayida dugumde son dugum kendisiyle eslenir.
    const right = level[i + 1] ?? left;
    next.push(hashInternal(left, right));
  }
  return next;
}

/**
 * Gunun olay hash'lerinden (seq artan) Merkle koku hesaplar.
 * Tek yaprakta kok = yaprak; bos dizide hata firlatir.
 */
export function merkleRoot(hashes: readonly string[]): string {
  if (hashes.length === 0) {
    throw new Error('Bos olay listesi icin Merkle koku hesaplanamaz.');
  }
  let level: Buffer[] = hashes.map(hashLeaf);
  while (level.length > 1) {
    level = buildNextLevel(level);
  }
  const root = level[0];
  if (!root) {
    throw new Error('Merkle koku uretilemedi.');
  }
  return root.toString('hex');
}

/**
 * Verilen dizindeki olay icin yapraktan koke kardes dugum kanitini uretir.
 * Tek yaprakta bos dizi doner. position 'L' = kardes solda, 'R' = kardes sagda.
 */
export function merkleProof(hashes: readonly string[], index: number): MerkleProofStep[] {
  if (hashes.length === 0) {
    throw new Error('Bos olay listesi icin Merkle kaniti uretilemez.');
  }
  if (!Number.isInteger(index) || index < 0 || index >= hashes.length) {
    throw new Error(`Gecersiz yaprak dizini: ${index}`);
  }

  let level: Buffer[] = hashes.map(hashLeaf);
  let idx = index;
  const proof: MerkleProofStep[] = [];

  while (level.length > 1) {
    if (idx % 2 === 0) {
      const sibling = level[idx + 1] ?? level[idx];
      if (!sibling) throw new Error('Kardes dugum bulunamadi.');
      proof.push({ position: 'R', hash: sibling.toString('hex') });
    } else {
      const sibling = level[idx - 1];
      if (!sibling) throw new Error('Kardes dugum bulunamadi.');
      proof.push({ position: 'L', hash: sibling.toString('hex') });
    }
    level = buildNextLevel(level);
    idx = Math.floor(idx / 2);
  }

  return proof;
}

/** Olay hash'inin verilen Merkle kaniti ile koke ulastigini dogrular. */
export function verifyProof(
  eventHash: string,
  proof: readonly MerkleProofStep[],
  root: string,
): boolean {
  if (!HEX_64_RE.test(eventHash) || !HEX_64_RE.test(root)) {
    return false;
  }

  let current = hashLeaf(eventHash);
  for (const step of proof) {
    if (!HEX_64_RE.test(step.hash)) {
      return false;
    }
    const sibling = Buffer.from(step.hash, 'hex');
    if (step.position === 'L') {
      current = hashInternal(sibling, current);
    } else if (step.position === 'R') {
      current = hashInternal(current, sibling);
    } else {
      return false;
    }
  }

  const rootBytes = Buffer.from(root, 'hex');
  return current.length === rootBytes.length && timingSafeEqual(current, rootBytes);
}
