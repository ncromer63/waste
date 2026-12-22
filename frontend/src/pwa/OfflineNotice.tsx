import { useSyncExternalStore } from 'react';

function subscribe(listener: () => void): () => void {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

export function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status">
      {online ? null : (
        <p className="bg-gold-soft px-4 py-2.5 text-center text-sm font-medium text-deep">
          İnternet bağlantınız yok. Bağlantı gelince işlemlere devam edebilirsiniz.
        </p>
      )}
    </div>
  );
}
