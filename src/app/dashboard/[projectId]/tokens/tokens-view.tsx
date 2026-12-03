'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  X,
  Copy,
  Plus,
  Trash2,
  KeyRound,
  AlertTriangle,
  Loader2,
  Check,
  Clock,
  Shield,
  Terminal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createToken, revokeToken, deleteToken, type APIToken } from '@/actions/tokens';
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

const SCOPE_PILL: Record<'read' | 'write', string> = {
  read: 'bg-emerald-400/10 text-emerald-200',
  write: 'bg-amber-400/10 text-amber-200',
};

function formatTimeAgo(date: Date | string | null): string {
  if (!date) return 'never';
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

function formatExpiry(date: Date | string | null): string {
  if (!date) return 'Never';
  const d = new Date(date);
  const now = new Date();
  if (d < now) return 'Expired';
  const diffMs = d.getTime() - now.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  if (diffDays < 30) return `in ${diffDays} days`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface TokensViewProps {
  project: { id: string; name: string; slug: string };
  tokens: APIToken[];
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

export default function TokensView({ project, tokens: initialTokens, initialLogs }: TokensViewProps) {
  const [tokens, setTokens] = useState<APIToken[]>(initialTokens);
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTokenData, setNewTokenData] = useState<{ token: string; tokenData: APIToken } | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  // Form state
  const [formName, setFormName] = useState('');
  const [formScope, setFormScope] = useState<'read' | 'write'>('read');
  const [formEnvironment, setFormEnvironment] = useState<Environment>('production');
  const [formExpiry, setFormExpiry] = useState('90');

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setTokens(initialTokens);
  }, [initialTokens]);

  const expiryOptions = [
    { value: '30', label: '30 days' },
    { value: '90', label: '90 days' },
    { value: '365', label: '1 year' },
    { value: 'never', label: 'Never' },
  ];

  async function handleCreateToken(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setError(null);

    try {
      const expiresInDays = formExpiry === 'never' ? undefined : parseInt(formExpiry, 10);
      const res = await createToken({
        projectId: project.id,
        name: formName,
        scope: formScope,
        environment: formEnvironment,
        expiresInDays,
      });
      if (res.error) {
        setError(res.error);
      } else if (res.data) {
        setNewTokenData(res.data);
        setTokens((prev) => [res.data!.tokenData, ...prev]);
        setShowForm(false);
        setFormName('');
        setFormScope('read');
        setFormEnvironment('production');
        setFormExpiry('90');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create token.');
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(tokenId: string) {
    if (!window.confirm('Revoke this token? It can no longer be used to access secrets.')) return;

    setRevokingId(tokenId);
    try {
      const res = await revokeToken({ tokenId });
      if (res.error) {
        window.alert(res.error);
      } else {
        setTokens((prev) => prev.map((t) => (t.id === tokenId ? { ...t, revokedAt: new Date() } : t)));
      }
    } catch (err) {
      window.alert('Failed to revoke token.');
    } finally {
      setRevokingId(null);
    }
  }

  async function handleDelete(tokenId: string) {
    if (!window.confirm('Delete this token permanently? This cannot be undone.')) return;

    setDeletingId(tokenId);
    try {
      const res = await deleteToken({ tokenId });
      if (res.error) {
        window.alert(res.error);
      } else {
        setTokens((prev) => prev.filter((t) => t.id !== tokenId));
      }
    } catch (err) {
      window.alert('Failed to delete token.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleCopyToken() {
    if (!newTokenData) return;
    try {
      await navigator.clipboard.writeText(newTokenData.token);
      setNewTokenData((prev) => prev ? { ...prev, tokenData: { ...prev.tokenData } } : null);
      // Could add a toast here
    } catch (err) {
      window.alert('Failed to copy token.');
    }
  }

  const activeTokens = tokens.filter((t) => !t.revokedAt && (!t.expiresAt || new Date(t.expiresAt) > new Date()));
  const revokedTokens = tokens.filter((t) => t.revokedAt);
  const expiredTokens = tokens.filter((t) => !t.revokedAt && t.expiresAt && new Date(t.expiresAt) <= new Date());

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
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> Dashboard
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / CLI &amp; API</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Pull secrets into any machine</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">
              One token, scoped per project and environment. No .env files pasted into chat.
            </p>
          </div>
          <Link href={`/dashboard/${project.id}/secrets`} className="btn-ghost self-start sm:self-auto gap-1.5">
            <X className="h-4 w-4" />
            Back to vault
          </Link>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
            {error}
          </div>
        )}

        <section className="panel mt-6 overflow-hidden animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold">Quick start</h2>
            <span className="text-[11px] text-slate-400">Node 20+ · works in CI</span>
          </div>
          <div className="px-4 py-4">
            <div className="code">
              <span className="code-line"><span className="code-dim"># install once</span></span>
              <span className="code-line">npm i -g @zentra/cli</span>
              <span className="code-line">zentra login</span>
              <span className="code-line"> </span>
              <span className="code-line"><span className="code-dim"># pull production into a local file</span></span>
              <span className="code-line">zentra pull production --out .env.local</span>
              <span className="code-line"> </span>
              <span className="code-line"><span className="code-dim"># or inject at runtime, nothing written to disk</span></span>
              <span className="code-line">zentra run -- npm run dev</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="ghost" size="sm" className="gap-1.5">
                <Copy className="h-3.5 w-3.5" />
                Copy commands
              </Button>
              <span className="text-[11px] text-slate-400">Set <span className="font-mono text-slate-300">ZENTRA_TOKEN</span> in your CI secrets.</span>
            </div>
          </div>
        </section>

        <section className="panel mt-4 overflow-hidden animate-slide-up" style={{ animationDelay: '100ms' }}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-slate-400" />
              Service tokens
            </h2>
            <Button
              onClick={() => setShowForm(true)}
              className="btn-primary btn-sheen px-3 py-1.5 text-xs gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              New token
            </Button>
          </div>

          {showForm && (
            <form onSubmit={handleCreateToken} className="border-b border-white/[0.07] px-4 py-4 animate-slide-up">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="token-name" className="label">Name</label>
                  <Input
                    id="token-name"
                    type="text"
                    className="field"
                    placeholder="ci-deploy"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    disabled={creating}
                    autoFocus
                  />
                </div>
                <div>
                  <label htmlFor="token-scope" className="label">Scope</label>
                  <select
                    id="token-scope"
                    value={formScope}
                    onChange={(e) => setFormScope(e.target.value as 'read' | 'write')}
                    className="field"
                    disabled={creating}
                  >
                    <option value="read">Read-only</option>
                    <option value="write">Read &amp; write</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="token-env" className="label">Environment</label>
                  <select
                    id="token-env"
                    value={formEnvironment}
                    onChange={(e) => setFormEnvironment(e.target.value as Environment)}
                    className="field"
                    disabled={creating}
                  >
                    <option value="production">Production</option>
                    <option value="staging">Staging</option>
                    <option value="development">Development</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="token-expiry" className="label">Expires</label>
                  <select
                    id="token-expiry"
                    value={formExpiry}
                    onChange={(e) => setFormExpiry(e.target.value)}
                    className="field"
                    disabled={creating}
                  >
                    {expiryOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              {error && <p className="mt-3 text-sm text-red-400" role="alert">{error}</p>}
              <div className="mt-4 flex items-center justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={creating}>
                  Cancel
                </Button>
                <Button type="submit" disabled={creating || !formName} className="btn-primary btn-sheen">
                  {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create token'}
                </Button>
              </div>
            </form>
          )}

          {newTokenData && (
            <div id="token-created" className="border-b border-white/[0.07] px-4 py-4 animate-slide-up bg-emerald-400/5 border-emerald-400/10">
              <p className="flex items-center gap-2 text-xs text-emerald-300">
                <KeyRound className="h-3.5 w-3.5" />
                Copy this token now — it is shown once.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code
                  className="min-w-0 flex-1 truncate rounded-lg bg-black/40 px-3 py-2 font-mono text-xs text-slate-200"
                >{newTokenData.token}</code>
                <Button variant="ghost" size="sm" onClick={handleCopyToken} className="gap-1.5">
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setNewTokenData(null)}>
                  Done
                </Button>
              </div>
            </div>
          )}

          <ul id="token-list" className="divide-y divide-white/[0.06]">
            {tokens.length === 0 ? (
              <li className="flex flex-col items-center justify-center py-12 text-center">
                <KeyRound className="h-10 w-10 text-slate-400/50" />
                <p className="mt-3 text-sm text-slate-400">No service tokens yet.</p>
                <p className="mt-1 text-xs text-slate-500">Create one to start pulling secrets via CLI or API.</p>
              </li>
            ) : (
              <>
                {activeTokens.length > 0 && (
                  <>
                    {activeTokens.map((token, index) => (
                      <li key={token.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center animate-slide-up" style={{ animationDelay: `${index * 30}ms` }}>
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs text-slate-200">{token.name}</p>
                          <p className="mt-1 text-[11px] text-slate-400">
                            {ENV_LABELS[token.environment]} · {token.scope === 'read' ? 'read-only' : 'read &amp; write'} · expires {formatExpiry(token.expiresAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-slate-400">used {formatTimeAgo(token.lastUsedAt)}</span>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${SCOPE_PILL[token.scope]}`}>{token.scope}</span>
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${ENV_PILL[token.environment]}`}>{ENV_LABELS[token.environment]}</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRevoke(token.id)}
                            disabled={revokingId === token.id}
                            className="text-slate-400 hover:text-rose-400"
                            aria-label={`Revoke ${token.name}`}
                          >
                            {revokingId === token.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </>
                )}

                {revokedTokens.length > 0 && (
                  <>
                    {revokedTokens.map((token, index) => (
                      <li key={token.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center opacity-50 animate-slide-up" style={{ animationDelay: `${index * 30}ms` }}>
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs text-slate-300 line-through">{token.name}</p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {ENV_LABELS[token.environment]} · {token.scope === 'read' ? 'read-only' : 'read &amp; write'} · revoked {formatTimeAgo(token.revokedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded bg-rose-400/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-200">revoked</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(token.id)}
                            disabled={deletingId === token.id}
                            className="text-rose-400 hover:text-rose-300"
                            aria-label={`Delete ${token.name}`}
                          >
                            {deletingId === token.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </>
                )}

                {expiredTokens.length > 0 && (
                  <>
                    {expiredTokens.map((token, index) => (
                      <li key={token.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center opacity-50 animate-slide-up" style={{ animationDelay: `${index * 30}ms` }}>
                        <div className="min-w-0 flex-1">
                          <p className="font-mono text-xs text-slate-300">{token.name}</p>
                          <p className="mt-1 text-[11px] text-slate-500">
                            {ENV_LABELS[token.environment]} · {token.scope === 'read' ? 'read-only' : 'read &amp; write'} · expired
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="rounded bg-rose-400/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-200">expired</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(token.id)}
                            disabled={deletingId === token.id}
                            className="text-rose-400 hover:text-rose-300"
                            aria-label={`Delete ${token.name}`}
                          >
                            {deletingId === token.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </>
                )}
              </>
            )}
          </ul>

          <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400">
            Tokens are hashed at rest. The plaintext is never shown again after creation.
          </div>
        </section>
      </main>
    </div>
  );
}