import { useEffect, useRef } from 'react';

/**
 * Deger dolunca ilgili kutuyu gorunur alana getirir ve odaklar; telefonda sonuc ekran disinda kalmaz.
 * Kutuya `tabIndex={-1}` verilmelidir.
 */
export function useReveal<T extends HTMLElement>(value: unknown) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!value) return;
    ref.current?.scrollIntoView({ block: 'nearest' });
    ref.current?.focus({ preventScroll: true });
  }, [value]);
  return ref;
}
