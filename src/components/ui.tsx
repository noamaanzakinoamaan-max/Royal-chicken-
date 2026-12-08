'use client';
import { ReactNode } from 'react';

export function StatCard({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${accent ? 'text-orange-600' : ''}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}
export function PageHeader({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
      <div><h1 className="text-2xl font-bold tracking-tight">{title}</h1>{desc && <p className="text-sm text-zinc-500 mt-0.5">{desc}</p>}</div>
      {action}
    </div>
  );
}
export function Badge({ tone, children }: { tone: 'green' | 'red' | 'amber' | 'zinc' | 'blue'; children: ReactNode }) {
  const map: Record<string, string> = {
    green: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300',
    red: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
    zinc: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    blue: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  };
  return <span className={`badge ${map[tone]}`}>{children}</span>;
}
export function EmptyState({ text }: { text: string }) {
  return <div className="card p-10 text-center text-sm text-zinc-500">{text}</div>;
}
export function Spinner() {
  return <div className="flex items-center justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-4 border-orange-600 border-t-transparent" /></div>;
}
