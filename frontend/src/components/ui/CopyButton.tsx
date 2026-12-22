import { useState } from 'react';

export function CopyButton({
  value,
  label = 'Kopyala',
  copiedLabel = 'Kopyalandı',
  className = '',
}: {
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  async function handleCopy() {
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard) {
        setStatus('error');
        return;
      }
      await navigator.clipboard.writeText(value);
      setStatus('copied');
      setTimeout(() => setStatus('idle'), 2000);
    } catch {
      setStatus('error');
      setTimeout(() => setStatus('idle'), 2500);
    }
  }

  const text = status === 'copied' ? copiedLabel : status === 'error' ? 'Kopyalanamadı' : label;

  return (
    <>
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={`inline-flex items-center justify-center rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-medium text-deep transition hover:border-brand/40 hover:bg-support focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${className}`}
    >
      {text}
    </button>
    <span role="status" className="sr-only">
      {status === 'idle' ? '' : text}
    </span>
    </>
  );
}
