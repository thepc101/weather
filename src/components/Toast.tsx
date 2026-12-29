import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';

export interface ToastData {
  id: number;
  message: string;
  tone: 'info' | 'error';
}

interface ToastProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 5600);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return createPortal(
    <div className={`toast${toast.tone === 'error' ? ' toast--error' : ''}`} role="status" aria-live="polite">
      <span className="toast__icon">
        <Icon name={toast.tone === 'error' ? 'alert' : 'info'} size={18} />
      </span>
      <span className="toast__message">{toast.message}</span>
      <button type="button" className="toast__close" onClick={onDismiss} aria-label="Dismiss notification">
        <Icon name="xmark" size={15} strokeWidth={2.2} />
      </button>
    </div>,
    document.body,
  );
}
