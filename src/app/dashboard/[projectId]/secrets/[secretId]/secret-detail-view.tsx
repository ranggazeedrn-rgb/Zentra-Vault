'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Download,
  Clock,
  Shield,
  AlertTriangle,
  Hash,
  Layers,
  X,
  Loader2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { revealSecret, deleteSecret, updateSecret, exportEnv, type SecretDetail } from '@/actions/secrets';
import type { Environment } from '@/db/schema';

const ENV_LABELS: Record<Environment, string> = {
  development: 'Development',
  staging: 'Staging',
  production: 'Production',
};

const ENV_PILL: Record<Environment, string> = {
  development: 'bg-white/5 text-slate-400',
  staging: 'bg-white/5 text-slate-300',
  production: 'bg-[#8CB5F8]/15 text-[#8CB5F8]',
};

function formatDate(date: Date | string): string {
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

  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
  return d.toLocaleDateString('en-US', options);
}

function formatTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

interface SecretDetailViewProps {
  projectId: string;
  secret: SecretDetail;
  initialLogs: Array<{
    id: string;
    action: string;
    secretKeyName: string | null;
    environment: Environment | null;
    metadata: string | null;
    createdAt: Date;
    projectName: string | null;
    secretId: string | null;
    projectId: string | null;
  }>;
}

export default function SecretDetailView({ projectId, secret, initialLogs }: SecretDetailViewProps) {
  const router = useRouter();
  const [revealed, setRevealed] = useState(false);
  const [revealedValue, setRevealedValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState('');
  const [editDesc, setEditDesc] = useState(secret.description ?? '');
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [logs, setLogs] = useState(initialLogs);
  const [logsLoading, setLogsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'detail' | 'access' | 'references'>('detail');

  // Filter logs by active tab
  const filteredLogs = activeTab === 'access' ? logs.filter(
    (log) => log.secretId === secret.id && log.projectId === projectId
  ) : [];

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  async function handleReveal() {
    if (revealed) {
      setRevealed(false);
      setRevealedValue('');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { value } = await revealSecret({ secretId: secret.id });
      setRevealedValue(value);
      setRevealed(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reveal secret.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    const value = revealed ? revealedValue : '';
    if (!value) {
      setLoading(true);
      try {
        const { value: v } = await revealSecret({ secretId: secret.id });
        setRevealedValue(v);
        setRevealed(true);
        await navigator.clipboard.writeText(v);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to copy.');
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to copy.');
    }
  }

  async function handleSaveEdit() {
    setLoading(true);
    setError(null);
    try {
      await updateSecret({
        secretId: secret.id,
        ...(editValue.trim() ? { value: editValue.trim() } : {}),
        description: editDesc,
      });
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update secret.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (deleteConfirm !== 'DELETE') return;

    setDeleting(true);
    setError(null);
    try {
      await deleteSecret({ secretId: secret.id });
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete secret.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      const { content, filename } = await exportEnv({ projectId, environment: secret.environment });
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `.env.${secret.environment}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export.');
    } finally {
      setExporting(false);
    }
  }

  const secretLogs = logs.filter(
    (log) => log.secretId === secret.id && log.projectId === projectId
  );

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav
          id="nav"
          className="nav-pill flex h-12 w-full max-w-5xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5"
        >
          <Link href="/" className="flex items-center gap-2.5">
            <svg className="h-6 w-6 flex-shrink-0" aria-hidden="true">
              <img src="/logo/symbol.svg" alt="" width="24" height="24" className="flex-shrink-0" />
            </svg>
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/dashboard" className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5">
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              Dashboard
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-5xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <nav className="flex flex-wrap items-center gap-2 text-xs text-slate-400" aria-label="Breadcrumb">
          <Link href="/dashboard" className="transition hover:text-white">Dashboard</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href={`/dashboard/${projectId}/secrets`} className="transition hover:text-white">Secrets</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-mono text-slate-300">{secret.keyName}</span>
        </nav>

        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-mono text-xl font-semibold tracking-tight sm:text-2xl">{secret.keyName}</h1>
              <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${ENV_PILL[secret.environment]}`}>
                {ENV_LABELS[secret.environment]}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Updated {formatDate(secret.updatedAt)} by {getInitials(secret.createdBy)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" onClick={handleExport} disabled={exporting} className="gap-1.5">
              <Download className="h-4 w-4" aria-hidden />
              Export .env
            </Button>
            <Button variant="ghost" onClick={() => setEditing(true)} className="gap-1.5">
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </Button>
            <Button variant="ghost" onClick={handleCopy} disabled={loading || copied} className="gap-1.5">
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden />
                  Copy
                </>
              )}
            </Button>
            <Button onClick={handleReveal} disabled={loading} className="btn-primary btn-sheen gap-1.5">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : revealed ? (
                <EyeOff className="h-4 w-4" aria-hidden />
              ) : (
                <Eye className="h-4 w-4" aria-hidden />
              )}
              <span id="reveal-label">{revealed ? 'Hide' : 'Reveal'}</span>
            </Button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
            {error}
          </div>
        )}

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '100ms' }}>
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Hash className="h-4 w-4 text-slate-400" />
                  Value
                </h2>
                <span className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Shield className="h-3 w-3" aria-hidden />
                  AES-256-GCM encrypted
                </span>
              </div>

              <div className="px-4 py-4">
                {revealed ? (
                  <div className="relative">
                    <pre className="font-mono text-sm text-slate-200 bg-white/[0.02] rounded-xl p-4 overflow-x-auto whitespace-pre-wrap break-all select-all">
                      {revealedValue}
                    </pre>
                    <div className="absolute top-4 right-4 flex gap-1">
                      <Button variant="ghost" size="icon" onClick={handleCopy} disabled={loading || copied} aria-label="Copy value">
                        {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" onClick={handleReveal} disabled={loading} aria-label="Hide value">
                        <EyeOff className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="relative">
                    <pre className="font-mono text-sm text-slate-500 bg-white/[0.02] rounded-xl p-4 overflow-x-auto whitespace-pre-wrap break-all">
                      {revealedValue || '••••••••••••••••••••••••••••••••••••••••••••'}
                    </pre>
                    <div className="absolute top-4 right-4 flex gap-1">
                      <Button variant="ghost" size="icon" onClick={handleReveal} disabled={loading} aria-label="Reveal value">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {secret.description && (
              <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '150ms' }}>
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Layers className="h-4 w-4 text-slate-400" />
                    Description
                  </h2>
                </div>
                <div className="px-4 py-4 text-sm text-slate-300">{secret.description}</div>
              </section>
            )}

            <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Clock className="h-4 w-4 text-slate-400" />
                  Activity Log
                </h2>
              </div>
              <div className="px-4 py-4">
                {secretLogs.length === 0 ? (
                  <p className="text-sm text-slate-400 text-center py-8">No activity recorded for this secret yet.</p>
                ) : (
                  <ul className="space-y-2" role="list">
                    {secretLogs.slice(0, 10).map((log, index) => (
                      <li
                        key={log.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg hover:bg-white/[0.02] transition-colors animate-slide-up"
                        style={{ animationDelay: `${250 + index * 30}ms` }}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-slate-400">
                            {log.action === 'CREATE_SECRET' && <AlertTriangle className="h-4 w-4 text-emerald-400" />}
                            {log.action === 'REVEAL_SECRET' && <Eye className="h-4 w-4 text-[#8CB5F8]" />}
                            {log.action === 'UPDATE_SECRET' && <Pencil className="h-4 w-4 text-amber-400" />}
                            {log.action === 'DELETE_SECRET' && <Trash2 className="h-4 w-4 text-red-400" />}
                            {log.action === 'EXPORT_ENV' && <Download className="h-4 w-4 text-slate-400" />}
                          </span>
                          <div className="min-w-0">
                            <span className="block text-sm font-medium text-slate-200 truncate">
                              {log.action.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}
                            </span>
                            <span className="block text-[11px] text-slate-400 truncate">
                              {log.environment ? `Environment: ${ENV_LABELS[log.environment]}` : 'Project level'}
                            </span>
                          </div>
                        </div>
                        <span className="text-[11px] text-slate-500 whitespace-nowrap flex-shrink-0">
                          {formatTime(log.createdAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '100ms' }}>
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Shield className="h-4 w-4 text-slate-400" />
                  Encryption Details
                </h2>
              </div>
              <dl className="px-4 py-4 space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Algorithm</dt>
                  <dd className="font-mono text-slate-200">AES-256-GCM</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Key Derivation</dt>
                  <dd className="font-mono text-slate-200">Envelope Encryption</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">IV Length</dt>
                  <dd className="font-mono text-slate-200">96-bit (12 bytes)</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Auth Tag</dt>
                  <dd className="font-mono text-slate-200">128-bit (16 bytes)</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">DEK</dt>
                  <dd className="font-mono text-slate-200">Per-secret random</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Master Key</dt>
                  <dd className="font-mono text-slate-200">Env: MASTER_ENCRYPTION_KEY</dd>
                </div>
              </dl>
            </section>

            <section className="panel overflow-hidden animate-slide-up" style={{ animationDelay: '150ms' }}>
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Hash className="h-4 w-4 text-slate-400" />
                  Metadata
                </h2>
              </div>
              <dl className="px-4 py-4 space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Secret ID</dt>
                  <dd className="font-mono text-slate-200 truncate max-w-[160px]">{secret.id}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Project ID</dt>
                  <dd className="font-mono text-slate-200 truncate max-w-[160px]">{secret.projectId}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Environment</dt>
                  <dd className={`font-mono text-slate-200 px-1.5 py-0.5 rounded ${ENV_PILL[secret.environment]}`}>
                    {ENV_LABELS[secret.environment]}
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Created</dt>
                  <dd className="font-mono text-slate-200">{formatDate(secret.createdAt)}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Updated</dt>
                  <dd className="font-mono text-slate-200">{formatDate(secret.updatedAt)}</dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <dt className="text-slate-400">Created By</dt>
                  <dd className="font-mono text-slate-200">{getInitials(secret.createdBy)}</dd>
                </div>
              </dl>
            </section>

            <section className="panel overflow-hidden animate-slide-up bg-red-500/5 border-red-500/10" style={{ animationDelay: '200ms' }}>
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold flex items-center gap-2 text-red-400">
                  <AlertTriangle className="h-4 w-4" />
                  Danger Zone
                </h2>
              </div>
              <div className="px-4 py-4 space-y-3">
                <p className="text-[11px] text-slate-400">
                  Deleting this secret is irreversible. All audit logs for this secret will remain but the secret value will be permanently destroyed.
                </p>
                <div className="space-y-2">
                  <label htmlFor="delete-confirm" className="label">
                    Type <span className="font-mono text-red-300">DELETE</span> to confirm
                  </label>
                  <Input
                    id="delete-confirm"
                    type="text"
                    className="field font-mono tracking-widest text-center"
                    placeholder="DELETE"
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value.toUpperCase())}
                    autoComplete="off"
                    maxLength={6}
                  />
                  <Button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting || deleteConfirm !== 'DELETE'}
                    className="w-full bg-red-500/20 hover:bg-red-500/30 border-red-500/30 text-red-300"
                  >
                    {deleting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Delete Secret
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </section>
          </aside>
        </div>

        {editing && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md panel animate-slide-up">
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Edit Secret</h2>
                <Button variant="ghost" size="icon" onClick={() => setEditing(false)} aria-label="Close">
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <div className="px-4 py-4 space-y-4">
                <div>
                  <label htmlFor="edit-value" className="label">Secret Value</label>
                  <Input
                    id="edit-value"
                    type="password"
                    className="field font-mono"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    placeholder="Enter new secret value"
                    autoComplete="off"
                  />
                </div>
                <div>
                  <label htmlFor="edit-desc" className="label">Description (optional)</label>
                  <Input
                    id="edit-desc"
                    type="text"
                    className="field"
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                    placeholder="Optional description"
                    maxLength={240}
                  />
                </div>
                <div className="flex gap-2 pt-2">
                  <Button variant="ghost" className="flex-1" onClick={() => setEditing(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleSaveEdit} disabled={loading} className="flex-1">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}