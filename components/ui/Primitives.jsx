'use client';

import { useState } from 'react';
import {
  CircleCheck,
  CircleXmark,
  Clock,
  ShieldExclamation,
  Stethoscope,
  Video,
} from '@gravity-ui/icons';
import { Button, Skeleton } from '@heroui/react';

export function ImageWithFallback({
  src,
  alt,
  className = '',
  fallbackTitle = 'Health Care',
  variant = 'doctor',
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-100 text-slate-500 border border-slate-200 ${className}`}
        role="img"
        aria-label={alt}
      >
        {variant === 'hospital' ? (
          <ShieldExclamation className="w-7 h-7 text-teal-700 mb-1.5" />
        ) : variant === 'telemedicine' ? (
          <Video className="w-7 h-7 text-teal-700 mb-1.5" />
        ) : (
          <Stethoscope className="w-7 h-7 text-teal-700 mb-1.5" />
        )}
        <span className="text-xs font-medium text-slate-600 px-3 text-center truncate max-w-full">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function StatusLabel({ status }) {
  const normalized = String(status || '').toLowerCase();

  let tone = 'text-slate-700 bg-slate-100 border-slate-200';
  let Icon = Clock;

  if (['confirmed', 'approved', 'completed', 'paid', 'active'].includes(normalized)) {
    tone = 'text-teal-800 bg-teal-50 border-teal-200';
    Icon = CircleCheck;
  } else if (['rejected', 'cancelled', 'deactivated', 'failed', 'no show'].includes(normalized)) {
    tone = 'text-red-800 bg-red-50 border-red-200';
    Icon = CircleXmark;
  } else if (['pending', 'initiated', 'in progress', 'gateway_not_configured'].includes(normalized)) {
    tone = 'text-amber-800 bg-amber-50 border-amber-200';
    Icon = Clock;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 ${tone}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function LoadingCardsSkeleton({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-4">
            <Skeleton className="w-16 h-16 rounded-lg shrink-0" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-3/4 rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
            </div>
          </div>
          <Skeleton className="h-3 w-full rounded" />
          <Skeleton className="h-3 w-5/6 rounded" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      ))}
    </div>
  );
}

export function LoadingTableSkeleton({ rows = 5 }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="p-4 flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-1/3 rounded" />
            <Skeleton className="h-3 w-1/2 rounded" />
          </div>
          <Skeleton className="h-7 w-24 rounded-md" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, description, actionLabel, onAction, actionHref }) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-xl mx-auto">
      <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto mb-4">
        <Stethoscope className="w-5 h-5 text-slate-600" />
      </div>
      <h3 className="text-base font-semibold text-slate-900 mb-1.5">{title}</h3>
      <p className="text-sm text-slate-600 mb-5 leading-relaxed">{description}</p>
      {actionLabel && onAction && (
        <Button
          onPress={onAction}
          className="bg-teal-700 text-white hover:bg-teal-800 rounded-lg px-5 py-2 text-sm font-medium whitespace-nowrap"
        >
          {actionLabel}
        </Button>
      )}
      {actionLabel && actionHref && !onAction && (
        <a
          href={actionHref}
          className="inline-flex items-center justify-center bg-teal-700 text-white hover:bg-teal-800 rounded-lg px-5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors"
        >
          {actionLabel}
        </a>
      )}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3">
        <CircleXmark className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-semibold text-red-900">Unable to load data</h4>
          <p className="text-sm text-red-800 mt-0.5">{message || 'Please try again.'}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          onPress={onRetry}
          variant="secondary"
          className="bg-white border border-red-300 text-red-900 hover:bg-red-100 rounded-lg px-4 py-2 text-sm font-medium whitespace-nowrap shrink-0"
        >
          Retry
        </Button>
      )}
    </div>
  );
}

export function FeedbackBanner({ type = 'success', message, onClose }) {
  if (!message) return null;
  const isError = type === 'error';
  return (
    <div
      role="status"
      className={`rounded-lg border px-4 py-3 text-sm flex items-center justify-between gap-4 ${
        isError
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-teal-50 border-teal-200 text-teal-900'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <CircleXmark className="w-4 h-4 text-red-700 shrink-0" />
        ) : (
          <CircleCheck className="w-4 h-4 text-teal-700 shrink-0" />
        )}
        <span>{message}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-medium underline hover:no-underline shrink-0"
        >
          Dismiss
        </button>
      )}
    </div>
  );
}
