/**
 * Surec ici TTL onbellek. Girissiz ve herkes icin ayni yanitlar icindir (kullaniciya ozel veri koymayin).
 * `generation` degisince tum kayitlar gecersizdir (olay eklendi / gun muhurlendi).
 */
export class TtlCache<V> {
  private readonly entries = new Map<string, { value: V; storedAt: number; generation: number }>();

  constructor(
    private readonly ttlMs: number,
    private readonly generation: () => number = () => 0,
    private readonly maxEntries = 256,
  ) {}

  get(key: string, nowMs: number): V | undefined {
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    const age = nowMs - entry.storedAt;
    // Negatif yas: saat geri alindi (test/saat kaymasi); eski kaydi guvenme.
    if (age < 0 || age >= this.ttlMs || entry.generation !== this.generation()) {
      this.entries.delete(key);
      return undefined;
    }
    return entry.value;
  }

  set(key: string, value: V, nowMs: number, generation: number = this.generation()): void {
    if (this.entries.size >= this.maxEntries) this.entries.clear();
    this.entries.set(key, { value, storedAt: nowMs, generation });
  }

  clear(): void {
    this.entries.clear();
  }
}
