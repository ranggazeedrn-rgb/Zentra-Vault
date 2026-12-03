'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  KeyRound,
  Eye,
  Edit,
  Plus,
  ShieldCheck,
  Clock,
  MapPin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

const ACTION_LABELS: Record<string, string> = {
  REVEAL_SECRET: 'Reveal',
  UPDATE_SECRET: 'Update',
  CREATE_SECRET: 'Create',
  DELETE_SECRET: 'Delete',
  EXPORT_ENV: 'Export',
};

const ACTION_COLORS: Record<string, string> = {
  REVEAL_SECRET: 'bg-[#8CB5F8]/15 text-[#8CB5F8]',
  UPDATE_SECRET: 'bg-white/5 text-slate-300',
  CREATE_SECRET: 'bg-emerald-400/15 text-emerald-400',
  DELETE_SECRET: 'bg-rose-400/15 text-rose-400',
  EXPORT_ENV: 'bg-amber-400/15 text-amber-400',
};

const ACTION_ICONS: Record<string, React.ReactNode> = {
  REVEAL_SECRET: <Eye className="h-3.5 w-3.5" />,
  UPDATE_SECRET: <Edit className="h-3.5 w-3.5" />,
  CREATE_SECRET: <Plus className="h-3.5 w-3.5" />,
  DELETE_SECRET: <ShieldCheck className="h-3.5 w-3.5" />,
  EXPORT_ENV: <KeyRound className="h-3.5 w-3.5" />,
};

function formatTimeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface AccessLogViewProps {
  project: { id: string; name: string; slug: string };
  secret: {
    id: string;
    keyName: string;
    environment: string;
  };
  logs: Array<{
    id: string;
    action: string;
    secretKeyName: string | null;
    environment: string | null;
    metadata: string | null;
    createdAt: Date;
    projectName: string | null;
  }>;
}

export default function AccessLogView({ project, secret, logs }: AccessLogViewProps) {
  const [activeFilter, setActiveFilter] = useState<'all' | 'reveal' | 'update' | 'create' | 'delete' | 'export'>('all');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (activeFilter === 'all') return true;
    const actionMap: Record<string, string> = {
      reveal: 'REVEAL_SECRET',
      update: 'UPDATE_SECRET',
      create: 'CREATE_SECRET',
      delete: 'DELETE_SECRET',
      export: 'EXPORT_ENV',
    };
    return log.action === actionMap[activeFilter];
  });

  const revealCount = logs.filter((l) => l.action === 'REVEAL_SECRET').length;
  const uniqueUsers = new Set(logs.map((l) => l.metadata).filter(Boolean)).size;
  const lastReveal = logs.find((l) => l.action === 'REVEAL_SECRET');

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-3xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              href={`/dashboard/${project.id}/secrets`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5"
            >
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> {project.slug}
            </Link>
            <Link
              href={`/dashboard/${project.id}/secrets/${secret.id}`}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10"
              aria-label="Secret detail"
            >
              <KeyRound className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-3xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">{project.slug} / Secrets / {secret.keyName}</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Access log</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Every reveal and change for this key, with who and from where.</p>
          </div>
          <Link
            href={`/dashboard/${project.id}/secrets/${secret.id}`}
            className="btn-ghost self-start sm:self-auto gap-1.5"
          >
            <ChevronRight className="h-4 w-4" />
            Back to secret
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Reveals 30d</p>
            <p className="mt-1 text-xl font-semibold">{revealCount}</p>
          </div>
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">People</p>
            <p className="mt-1 text-xl font-semibold">{uniqueUsers}</p>
          </div>
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Last reveal</p>
            <p className="mt-1 text-xl font-semibold">{lastReveal ? formatTimeAgo(lastReveal.createdAt) : 'Never'}</p>
          </div>
        </div>

        <section className="panel mt-4 overflow-hidden animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold">Events</h2>
            <div className="flex flex-wrap items-center gap-1">
              <Button
                variant={activeFilter === 'all' ? 'default' : 'ghost'}
                className="env-tab"
                onClick={() => setActiveFilter('all')}
              >
                All
              </Button>
              <Button
                variant={activeFilter === 'reveal' ? 'default' : 'ghost'}
                className="env-tab"
                onClick={() => setActiveFilter('reveal')}
              >
                Reveals
              </Button>
              <Button
                variant={activeFilter === 'update' ? 'default' : 'ghost'}
                className="env-tab"
                onClick={() => setActiveFilter('update')}
              >
                Changes
              </Button>
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <KeyRound className="h-12 w-12 mx-auto text-slate-400/50" />
              <p className="mt-3 text-sm text-slate-400">No access events.</p>
              <p className="mt-1 text-xs text-slate-500">Activity will appear here when the secret is used.</p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {filteredLogs.map((log) => {
                const actionColor = ACTION_COLORS[log.action] || 'bg-white/5 text-slate-300';
                const actionIcon = ACTION_ICONS[log.action] || <KeyRound className="h-3.5 w-3.5" />;
                const actionLabel = ACTION_LABELS[log.action] || log.action;

                return (
                  <li key={log.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${actionColor}`}>
                          {actionLabel}
                        </span>
                        <span className="truncate text-sm text-slate-200">{log.metadata || 'Unknown'}</span>
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        <MapPin className="h-3 w-3 inline mr-1" /> {log.environment || 'Unknown'}
                      </span>
                    </span>
                    <span className="flex-shrink-0 text-[11px] text-slate-400">{formatTimeAgo(log.createdAt)}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400">
            Values are never recorded, only the action and its context.
          </div>
        </section>
      </main>
    </div>
  );
}