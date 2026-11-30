'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import ToastViewport from '../components/ToastViewport';

const ToastContext = createContext(null);

const MAX_TOASTS = 3;
const DEFAULT_DURATION = {
  success: 4000,
  error: 5000,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idCounterRef = useRef(0);

  const dismiss = useCallback((id) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 220);
  }, []);

  const show = useCallback(
    ({ type = 'success', title, message = '', duration } = {}) => {
      if (!title && !message) return null;
      idCounterRef.current += 1;
      const id = `toast-${Date.now()}-${idCounterRef.current}`;
      const resolvedDuration =
        typeof duration === 'number'
          ? duration
          : DEFAULT_DURATION[type] ?? DEFAULT_DURATION.success;

      const nextToast = {
        id,
        type: type === 'error' ? 'error' : 'success',
        title: title || (type === 'error' ? 'Something went wrong' : 'Done'),
        message,
        duration: resolvedDuration,
        exiting: false,
      };

      setToasts((prev) => {
        const active = prev.filter((t) => !t.exiting);
        const trimmed =
          active.length >= MAX_TOASTS
            ? prev.slice(prev.length - (MAX_TOASTS - 1))
            : prev;
        return [...trimmed, nextToast];
      });

      return id;
    },
    []
  );

  const success = useCallback(
    (title, message = '', options = {}) =>
      show({ ...options, type: 'success', title, message }),
    [show]
  );

  const error = useCallback(
    (title, message = '', options = {}) =>
      show({ ...options, type: 'error', title, message }),
    [show]
  );

  // Memoized actions so consumers of useToast() never re-render when toasts update
  const api = useMemo(
    () => ({ show, success, error, dismiss }),
    [show, success, error, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
