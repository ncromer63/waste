// V5 seffaf defter kriptografik dogrulama (Web Crypto API — crypto.subtle).
// Sozlesme (contracts/openapi.yaml 0.2.0):
// - eventHash = hex(SHA-256(utf8(prevHash + '|' + seq + '|' + type + '|' + commitment)))
// - leaf = SHA-256(0x00 || bytes(eventHash))
// - internal = SHA-256(0x01 || left || right)
// - Tek sayida dugumde son dugum kendisiyle eslenir; tek yaprakta kok = yaprak, proof = [].
// - position 'L' = kardes solda, 'R' = kardes sagda.

import type { LedgerEventType, ProofStep, Receipt } from './types.ts';

const HEX_64_RE = /^[0-9a-f]{64}$/;
const encoder = new TextEncoder();

export const GENESIS_PREV_HASH = '0'.repeat(64);

export function isValidHex64(value: string): boolean {
  return HEX_64_RE.test(value);
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i]!.toString(16).padStart(2, '0');
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array | null {
  if (!HEX_64_RE.test(hex)) return null;
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function utf8Bytes(text: string) {
  const encoded = encoder.encode(text);
  const out = new Uint8Array(encoded.byteLength);
  out.set(encoded);
  return out;
}

async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const digest = await crypto.subtle.digest('SHA-256', copy);
  return new Uint8Array(digest);
}

export async function computeEventHash(
  prevHash: string,
  seq: number,
  type: string,
  commitment: string,
): Promise<string> {
  const payload = utf8Bytes(`${prevHash}|${seq}|${type}|${commitment}`);
  const digest = await sha256(payload);
  return bytesToHex(digest);
}

export async function computeLeafHash(eventHashHex: string): Promise<Uint8Array | null> {
  const hashBytes = hexToBytes(eventHashHex);
  if (!hashBytes) return null;
  const buf = new Uint8Array(1 + 32);
  buf[0] = 0x00;
  buf.set(hashBytes, 1);
  return sha256(buf);
}

export async function computeInternalHash(left: Uint8Array, right: Uint8Array): Promise<Uint8Array> {
  const buf = new Uint8Array(1 + 32 + 32);
  buf[0] = 0x01;
  buf.set(left, 1);
  buf.set(right, 33);
  return sha256(buf);
}

export interface MerkleTreeResult {
  root: string | null;
  proofs: ProofStep[][];
}

/** Olay ozetlerinden Merkle koku ve her yaprak icin kanit uretir. */
export async function buildMerkleTree(eventHashes: string[]): Promise<MerkleTreeResult> {
  if (eventHashes.length === 0) return { root: null, proofs: [] };

  const leaves: Uint8Array[] = [];
  for (const h of eventHashes) {
    const leaf = await computeLeafHash(h);
    if (!leaf) throw new Error(`Gecersiz olay ozeti: ${h}`);
    leaves.push(leaf);
  }

  const levels: Uint8Array[][] = [leaves];
  let current = leaves;

  while (current.length > 1) {
    const next: Uint8Array[] = [];
    for (let i = 0; i < current.length; i += 2) {
      const left = current[i]!;
      const right = current[i + 1] ?? left;
      next.push(await computeInternalHash(left, right));
    }
    levels.push(next);
    current = next;
  }

  const root = bytesToHex(levels[levels.length - 1]![0]!);
  const proofs: ProofStep[][] = [];

  for (let leafIndex = 0; leafIndex < leaves.length; leafIndex++) {
    const proof: ProofStep[] = [];
    let idx = leafIndex;
    for (let levelIndex = 0; levelIndex < levels.length - 1; levelIndex++) {
      const level = levels[levelIndex]!;
      if (idx % 2 === 0) {
        const sibling = level[idx + 1] ?? level[idx]!;
        proof.push({ position: 'R', hash: bytesToHex(sibling) });
      } else {
        const sibling = level[idx - 1]!;
        proof.push({ position: 'L', hash: bytesToHex(sibling) });
      }
      idx = Math.floor(idx / 2);
    }
    proofs.push(proof);
  }

  return { root, proofs };
}

export interface ReceiptVerificationResult {
  chainOk: boolean;
  inclusionOk: boolean;
  rootMatches: boolean;
  sealed: boolean;
  computedHash: string;
  computedRoot: string | null;
}

/**
 * Tek bir makbuzu tarayicida bagimsiz olarak dogrular.
 * publishedRoot verilirse gunluk yayimlanan kok ile de karsilastirir.
 */
export async function verifyReceipt(
  receipt: Receipt,
  publishedRoot?: string | null,
): Promise<ReceiptVerificationResult> {
  const computedHash = await computeEventHash(
    receipt.prevHash,
    receipt.seq,
    receipt.type,
    receipt.commitment,
  );

  const chainOk =
    isValidHex64(receipt.prevHash) &&
    isValidHex64(receipt.commitment) &&
    isValidHex64(receipt.hash) &&
    Number.isInteger(receipt.seq) &&
    receipt.seq >= 1 &&
    computedHash === receipt.hash;

  const sealed = receipt.proof !== null && receipt.merkleRoot !== null;

  if (!sealed || receipt.proof === null || receipt.merkleRoot === null) {
    return {
      chainOk,
      inclusionOk: false,
      rootMatches: false,
      sealed: false,
      computedHash,
      computedRoot: null,
    };
  }

  let current = await computeLeafHash(receipt.hash);
  if (!current) {
    return {
      chainOk,
      inclusionOk: false,
      rootMatches: false,
      sealed: true,
      computedHash,
      computedRoot: null,
    };
  }

  for (const step of receipt.proof) {
    const sibling = hexToBytes(step.hash);
    if (!sibling) {
      return {
        chainOk,
        inclusionOk: false,
        rootMatches: false,
        sealed: true,
        computedHash,
        computedRoot: null,
      };
    }
    if (step.position === 'L') {
      current = await computeInternalHash(sibling, current);
    } else if (step.position === 'R') {
      current = await computeInternalHash(current, sibling);
    } else {
      return {
        chainOk,
        inclusionOk: false,
        rootMatches: false,
        sealed: true,
        computedHash,
        computedRoot: null,
      };
    }
  }

  const computedRoot = bytesToHex(current);
  const inclusionOk = isValidHex64(receipt.merkleRoot) && computedRoot === receipt.merkleRoot;

  const rootMatches =
    publishedRoot === undefined
      ? inclusionOk
      : publishedRoot !== null &&
        isValidHex64(publishedRoot) &&
        inclusionOk &&
        computedRoot === publishedRoot;

  return {
    chainOk,
    inclusionOk,
    rootMatches,
    sealed: true,
    computedHash,
    computedRoot,
  };
}

/** DEMO taahhudu uretmek icin HMAC-SHA256 yardimcisi (yalniz DEMO verisinde kullanilir). */
export async function computeHmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    utf8Bytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, utf8Bytes(message));
  return bytesToHex(new Uint8Array(sig));
}

const VALID_EVENT_TYPES: ReadonlySet<string> = new Set<LedgerEventType>(['EARN', 'REDEEM', 'EXPIRE', 'ADJUST']);

export type ParseReceiptResult = { ok: true; receipt: Receipt } | { ok: false; error: string };

/** Kullanicinin yapistirdigi JSON metnini guvenli sekilde Receipt tipine cozumler. */
export function parseReceiptJson(raw: string): ParseReceiptResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Lütfen doğrulamak için makbuz JSON verisini yapıştırın.' };

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Geçerli bir JSON biçimi değil. Makbuz verisini eksiksiz kopyalayın.' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, error: 'Makbuz bir JSON nesnesi olmalıdır.' };
  }

  const obj = parsed as Record<string, unknown>;
  const { eventId, seq, type, canonical, commitment, hash, prevHash, day, merkleRoot, proof } = obj;

  if (
    typeof eventId !== 'string' ||
    typeof seq !== 'number' ||
    typeof type !== 'string' ||
    !VALID_EVENT_TYPES.has(type) ||
    typeof canonical !== 'string' ||
    typeof commitment !== 'string' ||
    typeof hash !== 'string' ||
    typeof prevHash !== 'string' ||
    typeof day !== 'string'
  ) {
    return { ok: false, error: 'Makbuzda zorunlu alanlar eksik veya geçersiz.' };
  }

  if (merkleRoot !== null && typeof merkleRoot !== 'string') {
    return { ok: false, error: 'merkleRoot alanı metin veya null olmalıdır.' };
  }

  let parsedProof: ProofStep[] | null = null;
  if (proof !== null) {
    if (!Array.isArray(proof)) {
      return { ok: false, error: 'proof alanı dizi veya null olmalıdır.' };
    }
    const steps: ProofStep[] = [];
    for (const item of proof) {
      if (typeof item !== 'object' || item === null) {
        return { ok: false, error: 'Merkle kanıt adımı geçersiz.' };
      }
      const rec = item as Record<string, unknown>;
      if ((rec.position !== 'L' && rec.position !== 'R') || typeof rec.hash !== 'string') {
        return { ok: false, error: 'Merkle kanıt adımı position (L/R) ve hash içermelidir.' };
      }
      steps.push({ position: rec.position, hash: rec.hash });
    }
    parsedProof = steps;
  }

  return {
    ok: true,
    receipt: {
      eventId,
      seq,
      type: type as LedgerEventType,
      canonical,
      commitment,
      hash,
      prevHash,
      day,
      merkleRoot,
      proof: parsedProof,
    },
  };
}
