import type { CSSProperties, ElementType, ReactNode } from 'react';
import { useReveal } from '../../hooks/useReveal.ts';

interface RevealProps {
  children: ReactNode;
  /** Kademeli belirme: sira numarasi x 70 ms gecikme. */
  index?: number;
  /** Ek gecikme (ms). */
  delay?: number;
  as?: ElementType;
  className?: string;
}

/** Kaydirinca belirir (fade + 14 px kayma). Hareket azaltilinca aninda gorunur. */
export function Reveal({ children, index = 0, delay = 0, as, className = '' }: RevealProps) {
  const { ref, shown } = useReveal<HTMLElement>();
  const Tag: ElementType = as ?? 'div';
  const style = { '--reveal-delay': `${delay + index * 70}ms` } as CSSProperties;
  return (
    <Tag ref={ref} data-shown={shown} style={style} className={`reveal ${className}`}>
      {children}
    </Tag>
  );
}
