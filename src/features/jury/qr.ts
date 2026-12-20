/**
 * Kucuk QR uretici: bayt modu, M duzeltme seviyesi, surum 1-6 (en fazla 106 bayt).
 * ISO/IEC 18004. Yeni paket eklememek icin yazildi; dis kutuphaneyle karsilastirilarak dogrulandi.
 */
const EC_PER_BLOCK = [10, 16, 26, 18, 24, 16];
const BLOCKS = [1, 1, 1, 2, 2, 4];
const TOTAL = [26, 44, 70, 100, 134, 172];

function gfMultiply(a: number, b: number): number {
  let result = 0;
  for (let i = 7; i >= 0; i--) {
    result = (result << 1) ^ ((result >>> 7) * 0x11d);
    result ^= ((b >>> i) & 1) * a;
  }
  return result;
}

function errorCorrection(data: number[], degree: number): number[] {
  const divisor: number[] = Array.from({ length: degree }, (_, i) => (i === degree - 1 ? 1 : 0));
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      divisor[j] = gfMultiply(divisor[j]!, root) ^ (divisor[j + 1] ?? 0);
    }
    root = gfMultiply(root, 2);
  }
  const rest = new Array<number>(degree).fill(0);
  for (const byte of data) {
    const factor = byte ^ rest.shift()!;
    rest.push(0);
    divisor.forEach((d, i) => (rest[i]! ^= gfMultiply(d, factor)));
  }
  return rest;
}

function codewords(text: string): { version: number; bytes: number[] } {
  const input = [...new TextEncoder().encode(text)];
  const index = TOTAL.findIndex((total, i) => input.length + 2 <= total - EC_PER_BLOCK[i]! * BLOCKS[i]!);
  if (index === -1) throw new Error('QR icin adres cok uzun.');
  const capacity = TOTAL[index]! - EC_PER_BLOCK[index]! * BLOCKS[index]!;
  // Kip (0100) + uzunluk (8 bit) + veri + sonlandirici (0000)
  const nibbles = [4, input.length >> 4, input.length & 15, ...input.flatMap((b) => [b >> 4, b & 15]), 0];
  const data: number[] = [];
  for (let i = 0; i < nibbles.length; i += 2) data.push((nibbles[i]! << 4) | nibbles[i + 1]!);
  for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

  const count = BLOCKS[index]!;
  const size = capacity / count;
  const blocks = Array.from({ length: count }, (_, i) => data.slice(i * size, (i + 1) * size));
  const ec = blocks.map((block) => errorCorrection(block, EC_PER_BLOCK[index]!));
  const weave = (rows: number[][]) => rows[0]!.flatMap((_, i) => rows.map((row) => row[i]!));
  return { version: index + 1, bytes: [...weave(blocks), ...weave(ec)] };
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

/** Okumayi zorlastiran uzun seritleri ve dolu kareleri sayar; dusuk olan iyidir. */
function penalty(grid: boolean[][]): number {
  const size = grid.length;
  let score = 0;
  for (const at of [(a: number, b: number) => grid[a]![b]!, (a: number, b: number) => grid[b]![a]!]) {
    for (let a = 0; a < size; a++) {
      let run = 1;
      for (let b = 1; b <= size; b++) {
        if (b < size && at(a, b) === at(a, b - 1)) run++;
        else {
          if (run >= 5) score += run - 2;
          run = 1;
        }
      }
    }
  }
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      const c = grid[y]![x]!;
      if (c === grid[y]![x - 1] && c === grid[y - 1]![x] && c === grid[y - 1]![x - 1]) score += 3;
    }
  }
  return score;
}

function build(version: number, bytes: number[], mask: number): boolean[][] {
  const size = version * 4 + 17;
  const grid = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const set = (x: number, y: number, dark: boolean) => {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    grid[y]![x] = dark;
    fixed[y]![x] = true;
  };
  for (let i = 0; i < size; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }
  const square = (cx: number, cy: number, radius: number, light: number[]) => {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        set(cx + dx, cy + dy, !light.includes(Math.max(Math.abs(dx), Math.abs(dy))));
      }
    }
  };
  if (version > 1) square(size - 7, size - 7, 2, [1]);
  square(3, 3, 4, [2, 4]);
  square(size - 4, 3, 4, [2, 4]);
  square(3, size - 4, 4, [2, 4]);

  // Bicim bilgisi: M seviyesi (00) + maske, BCH ile
  let rest = mask;
  for (let i = 0; i < 10; i++) rest = (rest << 1) ^ ((rest >>> 9) * 0x537);
  const format = ((mask << 10) | rest) ^ 0x5412;
  const bit = (i: number) => ((format >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) set(8, i, bit(i));
  set(8, 7, bit(6));
  set(8, 8, bit(7));
  set(7, 8, bit(8));
  for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
  for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
  for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
  set(8, size - 8, true);

  let i = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const upward = ((right + 1) & 2) === 0;
      const y = upward ? size - 1 - step : step;
      for (const x of [right, right - 1]) {
        if (fixed[y]![x]) continue;
        const dark = i < bytes.length * 8 && ((bytes[i >>> 3]! >>> (7 - (i & 7))) & 1) === 1;
        grid[y]![x] = dark !== MASKS[mask]!(x, y);
        i++;
      }
    }
  }
  return grid;
}

/** Koyu moduller true. Kenar boslugu dahil degildir; cizen en az 4 modul birakmalidir. */
export function qrMatrix(text: string, forcedMask?: number): boolean[][] {
  const { version, bytes } = codewords(text);
  if (forcedMask !== undefined) return build(version, bytes, forcedMask);
  const options = MASKS.map((_, mask) => build(version, bytes, mask));
  return options.reduce((best, next) => (penalty(next) < penalty(best) ? next : best));
}
