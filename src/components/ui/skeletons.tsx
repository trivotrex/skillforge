import React from 'react';

const BASE = 'animate-pulse rounded bg-[var(--bg-elevated)]';

export function ProjectCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`flex h-full min-h-[280px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-2">
        <div className={`${BASE} h-5 w-20 rounded-full`} />
        <div className={`${BASE} h-5 w-16 rounded-full`} />
      </div>
      <div className={`${BASE} mt-4 h-6 w-4/5`} />
      <div className={`${BASE} mt-2 h-4 w-full`} />
      <div className={`${BASE} mt-2 h-4 w-11/12`} />
      <div className="mt-5 flex gap-2">
        <div className={`${BASE} h-7 w-24 rounded-xl`} />
        <div className={`${BASE} h-7 w-20 rounded-xl`} />
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-6">
        <div className={`${BASE} h-5 w-24`} />
        <div className={`${BASE} h-9 w-24 rounded-xl`} />
      </div>
    </div>
  );
}

export function TalentCardSkeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`h-[250px] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 ${className}`}
      aria-hidden="true"
    >
      <div className="flex items-center gap-3">
        <div className={`${BASE} h-10 w-10 rounded-xl`} />
        <div className="flex-1 space-y-2">
          <div className={`${BASE} h-4 w-2/3`} />
          <div className={`${BASE} h-3 w-1/2`} />
        </div>
      </div>
      <div className={`${BASE} mt-5 h-4 w-full`} />
      <div className={`${BASE} mt-2 h-4 w-5/6`} />
      <div className="mt-4 flex gap-2">
        <div className={`${BASE} h-6 w-20 rounded-md`} />
        <div className={`${BASE} h-6 w-24 rounded-md`} />
      </div>
      <div className={`${BASE} mt-6 h-9 w-full rounded-xl`} />
    </div>
  );
}

export function DashboardListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      aria-hidden="true"
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="flex items-center gap-3 p-4">
          <div className={`${BASE} h-9 w-9 rounded-xl`} />
          <div className="flex-1 space-y-2">
            <div className={`${BASE} h-4 w-1/3`} />
            <div className={`${BASE} h-3 w-2/3`} />
          </div>
          <div className={`${BASE} h-8 w-20 rounded-xl`} />
        </div>
      ))}
    </div>
  );
}

export function ProfileHeaderSkeleton() {
  return (
    <div
      className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
      aria-hidden="true"
    >
      <div className={`${BASE} h-28 w-full rounded-none`} />
      <div className="flex items-end gap-4 p-5">
        <div className={`${BASE} -mt-9 h-16 w-16 rounded-2xl border-4 border-[var(--bg-surface)]`} />
        <div className="flex-1 space-y-2 pb-1">
          <div className={`${BASE} h-5 w-1/3`} />
          <div className={`${BASE} h-3 w-1/2`} />
        </div>
      </div>
    </div>
  );
}
