'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  ShieldAlert,
  RefreshCw,
  GitPullRequest,
  KeyRound,
  CheckCheck,
  Loader2,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { markAsRead, markAllAsRead } from '@/actions/notifications';

const KIND_ICONS = {
  security: ShieldAlert,
  rotation: RefreshCw,
  approval: GitPullRequest,
  system: KeyRound,
};

const KIND_LABELS = {
  security: 'Security',
  rotation: 'Rotation',
  approval: 'Approvals',
  system: 'System',
};

const FILTERS = ['all', 'security', 'rotation', 'approval', 'system'] as const;

function formatTimeAgo(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface NotificationsViewProps {
  notifications: Array<{
    id: string;
    kind: 'security' | 'rotation' | 'approval' | 'system';
    title: string;
    message: string;
    metadata: unknown;
    readAt: Date | null;
    createdAt: Date;
  }>;
  activeFilter: typeof FILTERS[number];
}

export default function NotificationsView({ notifications: initialNotifications, activeFilter: initialFilter }: NotificationsViewProps) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [activeFilter, setActiveFilter] = useState<typeof FILTERS[number]>(initialFilter);
  const [markingAll, setMarkingAll] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  const filteredNotifications = notifications.filter((n) =>
    activeFilter === 'all' ? true : n.kind === activeFilter
  );

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  async function handleMarkAsRead(id: string) {
    try {
      const res = await markAsRead({ notificationId: id });
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, readAt: new Date() } : n))
        );
      }
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  }

  async function handleMarkAllAsRead() {
    setMarkingAll(true);
    try {
      const kind = activeFilter === 'all' ? undefined : activeFilter;
      await markAllAsRead({ kind: kind as 'security' | 'rotation' | 'approval' | 'system' });
      setNotifications((prev) =>
        prev.map((n) =>
          activeFilter === 'all' || n.kind === activeFilter ? { ...n, readAt: new Date() } : n
        )
      );
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-4xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true"><use href="#zentra-wave" /></svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> vault-web
            </Link>
            <Link href="/account" className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200 transition hover:bg-white/10" aria-label="Account">
              AR
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Notifications</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Notifications</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Security, rotation and approval events in one place.</p>
          </div>
          <Button variant="ghost" onClick={handleMarkAllAsRead} disabled={markingAll || unreadCount === 0} className="btn-ghost self-start sm:self-auto gap-1.5">
            {markingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
            Mark all read
          </Button>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1" role="group" aria-label="Filter notifications">
          {FILTERS.map((filter) => (
            <Button
              key={filter}
              variant={activeFilter === filter ? 'default' : 'ghost'}
              className="env-tab"
              onClick={() => setActiveFilter(filter)}
            >
              {filter.charAt(0).toUpperCase() + filter.slice(1)}
            </Button>
          ))}
        </div>

        <section className="panel mt-3 overflow-hidden animate-slide-up">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold">Inbox</h2>
            <span className="text-[11px] text-slate-400">{unreadCount} unread</span>
          </div>

          {filteredNotifications.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <X className="h-12 w-12 mx-auto text-slate-400/50" />
              <p className="mt-3 text-sm text-slate-400">No notifications.</p>
              <p className="mt-1 text-xs text-slate-500">Activity will appear here when it happens.</p>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.06]">
              {filteredNotifications.map((notification) => {
                const Icon = KIND_ICONS[notification.kind];
                return (
                  <li key={notification.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-white/[0.02]">
                    {notification.readAt ? (
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0"></span>
                    ) : (
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#8CB5F8]" />
                    )}
                    <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-200">{notification.title}</span>
                      <span className="block text-[11px] text-slate-400">{notification.message}</span>
                    </span>
                    <span className="flex-shrink-0 text-[11px] text-slate-400">{formatTimeAgo(notification.createdAt)}</span>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400">
            Read notifications are kept for 30 days.
          </div>
        </section>
      </main>
    </div>
  );
}