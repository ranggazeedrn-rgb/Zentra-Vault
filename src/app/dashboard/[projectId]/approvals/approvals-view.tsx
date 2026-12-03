'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  X,
  Check,
  X as XIcon,
  Clock,
  AlertTriangle,
  Loader2,
  Shield,
  User,
  ArrowLeft,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { decideApproval, type Approval } from '@/actions/approvals';
import type { Environment } from '@/db/schema';

const ENV_LABELS: Record<Environment, string> = {
  development: 'Development',
  staging: 'Staging',
  production: 'Production',
};

const STATUS_PILL: Record<Approval['status'], string> = {
  pending: 'bg-amber-400/10 text-amber-200',
  approved: 'bg-emerald-400/10 text-emerald-200',
  rejected: 'bg-rose-400/10 text-rose-200',
  expired: 'bg-white/5 text-slate-300',
};

const STATUS_LABEL: Record<Approval['status'], string> = {
  pending: 'waiting',
  approved: 'applied',
  rejected: 'rejected',
  expired: 'expired',
};

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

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

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

interface ApprovalsViewProps {
  project: { id: string; name: string; slug: string };
  approvals: Approval[];
  initialLogs: Array<{
    id: string;
    action: string;
    secretKeyName: string | null;
    environment: Environment | null;
    metadata: string | null;
    createdAt: Date;
    projectName: string | null;
  }>;
}

export default function ApprovalsView({ project, approvals: initialApprovals, initialLogs }: ApprovalsViewProps) {
  const [approvals, setApprovals] = useState<Approval[]>(initialApprovals);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const [decidingId, setDecidingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setApprovals(initialApprovals);
  }, [initialApprovals]);

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const historyApprovals = approvals.filter((a) => a.status !== 'pending');

  async function handleDecide(approvalId: string, action: 'approve' | 'reject') {
    setDecidingId(approvalId);
    setError(null);

    try {
      const res = await decideApproval({ approvalId, action });
      if (res.error) {
        setError(res.error);
      } else if (res.data) {
        setApprovals((prev) =>
          prev.map((a) => (a.id === approvalId ? res.data! : a))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process approval.');
    } finally {
      setDecidingId(null);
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
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Dashboard
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Approvals</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Pending approval</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Production changes wait for a second person before they apply.</p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
            {error}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-1" role="tablist" aria-label="Approval sections">
          <Button
            variant={activeTab === 'pending' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('pending')}
            role="tab"
            aria-selected={activeTab === 'pending'}
          >
            <Clock className="h-4 w-4" /> Pending ({pendingApprovals.length})
          </Button>
          <Button
            variant={activeTab === 'history' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('history')}
            role="tab"
            aria-selected={activeTab === 'history'}
          >
            <Shield className="h-4 w-4" /> History ({historyApprovals.length})
          </Button>
        </div>

        {activeTab === 'pending' && (
          <section id="approvals-pending" className="panel mt-3 overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">Requests waiting for review</h2>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <Shield className="h-12 w-12 mx-auto text-slate-400/50" />
                <p className="mt-3 text-sm text-slate-400">No pending approvals.</p>
                <p className="mt-1 text-xs text-slate-500">Production changes will appear here when requested.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {pendingApprovals.map((approval, index) => (
                  <li key={approval.id} className="animate-slide-up" style={{ animationDelay: `${index * 80}ms` }}>
                    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:gap-4">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200">
                          {getInitials(approval.requester.name)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="block font-mono text-xs text-slate-200">{approval.secret.keyName}</span>
                            <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUS_PILL.pending}`}>
                              {STATUS_LABEL.pending}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {approval.requester.name} wants to update <span className="font-mono">{approval.secret.keyName}</span>
                            · requested {formatTimeAgo(approval.createdAt)}
                          </p>
                          {approval.reason && (
                            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
                              Reason: {approval.reason}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:ml-auto">
                        <div className="hidden sm:block text-right text-[11px] text-slate-400">
                          <p>Expires {formatTimeAgo(approval.expiresAt)}</p>
                          <p className="font-mono text-slate-300">{formatDate(approval.expiresAt)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDecide(approval.id, 'reject')}
                            disabled={decidingId === approval.id}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            {decidingId === approval.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XIcon className="h-4 w-4" />}
                            Reject
                          </Button>
                          <Button
                            onClick={() => handleDecide(approval.id, 'approve')}
                            disabled={decidingId === approval.id}
                            className="btn-primary btn-sheen gap-1.5"
                          >
                            {decidingId === approval.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                            Approve &amp; apply
                          </Button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {activeTab === 'history' && (
          <section id="approvals-history" className="panel mt-3 overflow-hidden animate-slide-up">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
              <h2 className="text-sm font-semibold">Recent decisions</h2>
            </div>

            {historyApprovals.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <Shield className="h-12 w-12 mx-auto text-slate-400/50" />
                <p className="mt-3 text-sm text-slate-400">No approval history yet.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {historyApprovals.map((approval, index) => (
                  <li key={approval.id} className="flex items-center justify-between gap-3 px-4 py-3 animate-slide-up" style={{ animationDelay: `${index * 50}ms` }}>
                    <span className="min-w-0">
                      <span className="block font-mono text-[11px] text-slate-300">{approval.secret.keyName}</span>
                      <span className="block text-[11px] text-slate-400">
                        {approval.status === 'approved' ? 'approved' : approval.status === 'rejected' ? 'rejected' : 'expired'}
                        {approval.approver ? ` by ${approval.approver.name}` : ''}
                        · {formatTimeAgo(approval.decidedAt || approval.expiresAt)}
                      </span>
                    </span>
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUS_PILL[approval.status]}`}>
                      {STATUS_LABEL[approval.status]}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="panel mt-4 overflow-hidden animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold">Policy</h2>
          </div>
          <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
            <li className="px-4 py-3"><span className="block text-sm text-slate-200">Production only</span>Staging and development apply immediately.</li>
            <li className="px-4 py-3"><span className="block text-sm text-slate-200">Two people, one change</span>Requesters cannot approve their own work.</li>
            <li className="px-4 py-3"><span className="block text-sm text-slate-200">24-hour window</span>Unreviewed requests expire.</li>
            <li className="px-4 py-3"><span className="block text-sm text-slate-200">Old value stays</span>Approval creates a version, not a deletion.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}