'use client';

import { useEffect, useRef, useState } from 'react';

function CheckIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.2 8.2l3.3 3.3 6.3-6.7" />
    </svg>
  );
}

function ErrorIcon({ className = '' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M8 4v4.5"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="8" cy="11.75" r="1.15" fill="currentColor" />
    </svg>
  );
}

function ToastCard({ toast, onDismiss }) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(toast.duration);
  const startedAtRef = useRef(Date.now());
  const timerRef = useRef(null);

  useEffect(() => {
    if (toast.exiting || toast.duration <= 0) return;

    if (paused) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDismiss(toast.id);
    }, Math.max(0, remainingRef.current));

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [paused, toast.id, toast.duration, toast.exiting, onDismiss]);

  function handlePause() {
    if (paused || toast.exiting) return;
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    setPaused(true);
  }

  function handleResume() {
    if (!paused || toast.exiting) return;
    setPaused(false);
  }

  const isError = toast.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      aria-atomic="true"
      onClick={() => onDismiss(toast.id)}
      onMouseEnter={handlePause}
      onMouseLeave={handleResume}
      onFocus={handlePause}
      onBlur={handleResume}
      onTouchStart={handlePause}
      onTouchEnd={handleResume}
      className={`pointer-events-auto relative flex w-full max-w-[380px] sm:w-[380px] min-h-[50px] items-center justify-start gap-3 rounded-xl squircle border border-line bg-white px-4 py-2.5 text-ink shadow-[0_12px_30px_-8px_rgba(53,53,53,0.16),0_2px_6px_-1px_rgba(53,53,53,0.06)] cursor-pointer select-none ${
        toast.exiting ? 'toast-exit' : 'toast-enter'
      }`}
    >
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white ${
          isError ? 'bg-rust' : 'bg-ledger'
        }`}
      >
        {isError ? (
          <ErrorIcon className="h-3.5 w-3.5" />
        ) : (
          <CheckIcon className="h-3 w-3" />
        )}
      </span>

      <p className="font-display text-[13px] sm:text-sm font-medium leading-snug tracking-tight text-ink text-left">
        {toast.title}
      </p>
    </div>
  );
}

export default function ToastViewport({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed z-[90] pointer-events-none bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 flex flex-col items-center sm:items-end gap-2 pb-[env(safe-area-inset-bottom)]"
      aria-label="Notifications"
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
