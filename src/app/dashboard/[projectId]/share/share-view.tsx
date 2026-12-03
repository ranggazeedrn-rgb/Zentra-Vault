'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  X,
  Copy,
  Link2,
  Clock,
  ExternalLink,
  Loader2,
  AlertTriangle,
  Trash2,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createShareLink, revokeShareLink, type ShareLink } from '@/actions/share';
import type { SecretListItem } from '@/actions/secrets';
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

function formatExpiry(date: Date | string): string {
  const d = new Date(date);
  const now = new Date();
  if (d < now) return 'expired';
  const diffMs = d.getTime() - now.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'expires in <1m';
  if (diffMins < 60) return `expires in ${diffMins}m`;
  if (diffHours < 24) return `expires in ${diffHours}h`;
  if (diffDays < 7) return `expires in ${diffDays}d`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

interface ShareViewProps {
  project: { id: string; name: string; slug: string };
  secrets: (SecretListItem & { environment: Environment })[];
  shareLinks: ShareLink[];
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

export default function ShareView({ project, secrets, shareLinks: initialLinks, initialLogs }: ShareViewProps) {
  const [links, setLinks] = useState<ShareLink[]>(initialLinks);
  const [showCreated, setShowCreated] = useState<{ url: string; secretName: string } | null>(null);
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);

  // Form state
  const [formSecretId, setFormSecretId] = useState('');
  const [formExpiry, setFormExpiry] = useState('24');
  const [formViews, setFormViews] = useState('1');
  const [formRequireSignIn, setFormRequireSignIn] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setLinks(initialLinks);
  }, [initialLinks]);

  const selectedSecret = secrets.find((s) => s.id === formSecretId);

  async function handleCreateLink(e: React.FormEvent) {
    e.preventDefault();
    if (!formSecretId) return;

    setCreating(true);
    setError(null);

    try {
      const res = await createShareLink({
        projectId: project.id,
        secretId: formSecretId,
        expiresInHours: parseInt(formExpiry, 10),
        maxViews: formViews === 'unlimited' ? 100 : parseInt(formViews, 10),
        requireSignIn: formRequireSignIn,
      });
      if (res.error) {
        setError(res.error);
      } else if (res.data) {
        setLinks((prev) => [res.data!.shareLink, ...prev]);
        setShowCreated({ url: res.data.link, secretName: res.data.shareLink.secret.keyName });
        setFormSecretId('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create share link.');
    } finally {
      setCreating(false);
    }
  }

  async function handleRevoke(linkId: string) {
    if (!window.confirm('Revoke this share link? It can no longer be accessed.')) return;

    setRevokingId(linkId);
    try {
      const res = await revokeShareLink({ linkId });
      if (res.error) {
        window.alert(res.error);
      } else {
        setLinks((prev) => prev.map((l) => (l.id === linkId ? { ...l, revokedAt: new Date() } : l)));
      }
    } catch (err) {
      window.alert('Failed to revoke link.');
    } finally {
      setRevokingId(null);
    }
  }

  async function handleCopyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      // Could add toast
    } catch (err) {
      window.alert('Failed to copy link.');
    }
  }

  const activeLinks = links.filter((l) => !l.revokedAt && new Date(l.expiresAt) > new Date());
  const revokedLinks = links.filter((l) => l.revokedAt);
  const expiredLinks = links.filter((l) => !l.revokedAt && new Date(l.expiresAt) <= new Date());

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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Sharing</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Share a secret</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">A link that expires, can be limited to one view, and is always logged.</p>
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

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Create a link</h2>
              </div>
              <form onSubmit={handleCreateLink} className="px-4 py-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="share-secret" className="label">Secret</label>
                    <select
                      id="share-secret"
                      value={formSecretId}
                      onChange={(e) => setFormSecretId(e.target.value)}
                      className="field"
                      required
                      disabled={creating}
                    >
                      <option value="">Select a secret…</option>
                      {secrets.map((secret) => (
                        <option key={secret.id} value={secret.id}>
                          {secret.keyName} · {ENV_LABELS[secret.environment]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="share-expiry" className="label">Expires</label>
                    <select
                      id="share-expiry"
                      value={formExpiry}
                      onChange={(e) => setFormExpiry(e.target.value)}
                      className="field"
                      disabled={creating}
                    >
                      <option value="1">1 hour</option>
                      <option value="24">24 hours</option>
                      <option value="168">7 days</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="share-views" className="label">Max views</label>
                    <select
                      id="share-views"
                      value={formViews}
                      onChange={(e) => setFormViews(e.target.value)}
                      className="field"
                      disabled={creating}
                    >
                      <option value="1">1 view</option>
                      <option value="3">3 views</option>
                      <option value="unlimited">Unlimited until expiry</option>
                    </select>
                  </div>
                </div>

                <label className="mt-4 flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formRequireSignIn}
                    onChange={(e) => setFormRequireSignIn(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30"
                    disabled={creating}
                  />
                  Require the recipient to sign in
                </label>

                <div className="mt-4 flex items-center justify-end">
                  <Button type="submit" disabled={creating || !formSecretId} className="btn-primary btn-sheen">
                    {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create link'}
                  </Button>
                </div>
              </form>
            </section>

            {showCreated && (
              <section id="share-result" className="panel overflow-hidden mt-4 animate-slide-up bg-emerald-400/5 border-emerald-400/10">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Link2 className="h-4 w-4 text-emerald-400" />
                    Share link created
                  </h2>
                  <span className="rounded bg-emerald-400/15 text-emerald-300 px-1.5 py-0.5 text-[10px] font-medium">
                    {formViews === '1' ? 'one-time' : formViews === 'unlimited' ? 'unlimited' : `${formViews} views`}
                  </span>
                </div>
                <div className="px-4 py-4">
                  <label htmlFor="share-url" className="label">Share link</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      id="share-url"
                      type="text"
                      readOnly
                      className="field font-mono"
                      value={showCreated.url}
                    />
                    <Button variant="ghost" size="sm" onClick={() => handleCopyUrl(showCreated.url)} className="gap-1.5 sm:w-24">
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    {formViews === '1' ? 'One view, ' : ''}expires in {formExpiry === '1' ? '1 hour' : formExpiry === '24' ? '24 hours' : '7 days'}.
                    {formViews === '1' && ' The link is invalidated after it is opened.'}
                  </p>
                  <Button variant="ghost" size="sm" onClick={() => setShowCreated(null)} className="mt-2">
                    Done
                  </Button>
                </div>
              </section>
            )}

            <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Active links</h2>
                <span className="text-[11px] text-slate-400">{activeLinks.length} active</span>
              </div>
              <ul className="divide-y divide-white/[0.06]">
                {activeLinks.length === 0 ? (
                  <li className="px-4 py-8 text-center text-slate-400">No active share links.</li>
                ) : (
                  activeLinks.map((link) => (
                    <li key={link.id} className="flex items-center justify-between gap-3 px-4 py-3">
                      <span className="min-w-0">
                        <span className="block font-mono text-xs text-slate-200">/s/{link.token.slice(0, 8)}</span>
                        <span className="block text-[11px] text-slate-400">
                          {link.secret.keyName} · {link.viewCount}/{link.maxViews === 100 ? '∞' : link.maxViews} views · {formatExpiry(link.expiresAt)}
                        </span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleCopyUrl(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/s/${link.token}`)} className="text-slate-400 hover:text-white" aria-label="Copy link">
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleRevoke(link.id)} disabled={revokingId === link.id} className="text-rose-400 hover:text-rose-300" aria-label="Revoke link">
                          {revokingId === link.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </Button>
                      </div>
                    </li>
                  ))
                )}
              </ul>
            </section>

            {(revokedLinks.length > 0 || expiredLinks.length > 0) && (
              <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '200ms' }}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Inactive links</h2>
                  <span className="text-[11px] text-slate-400">{revokedLinks.length + expiredLinks.length} total</span>
                </div>
                <ul className="divide-y divide-white/[0.06]">
                  {...revokedLinks.map((link) => (
                    <li key={link.id} className="flex items-center justify-between gap-3 px-4 py-3 opacity-50">
                      <span className="min-w-0">
                        <span className="block font-mono text-xs text-slate-300 line-through">/s/{link.token.slice(0, 8)}</span>
                        <span className="block text-[11px] text-slate-500">{link.secret.keyName} · revoked {formatTimeAgo(link.revokedAt!)}</span>
                      </span>
                      <span className="rounded bg-rose-400/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-200">revoked</span>
                    </li>
                  ))}
                  {...expiredLinks.map((link) => (
                    <li key={link.id} className="flex items-center justify-between gap-3 px-4 py-3 opacity-50">
                      <span className="min-w-0">
                        <span className="block font-mono text-xs text-slate-300 line-through">/s/{link.token.slice(0, 8)}</span>
                        <span className="block text-[11px] text-slate-500">{link.secret.keyName} · expired</span>
                      </span>
                      <span className="rounded bg-white/5 text-slate-300 px-1.5 py-0.5 text-[10px] font-medium">expired</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside className="space-y-4">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Rules</h2>
              </div>
              <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">One view burns the link</span>The value is shown once, then the link dies.</li>
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">Sign-in required</span>You see who opened it in the audit log.</li>
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">Revocable anytime</span>Kill a link before it is opened.</li>
                <li className="px-4 py-3"><span className="block text-sm text-slate-200">Never indexed</span>Links carry a random token, not the key name.</li>
              </ul>
            </section>

            {selectedSecret && (
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Selected secret</h2>
                </div>
                <div className="px-4 py-4">
                  <p className="font-mono text-sm text-slate-200">{selectedSecret.keyName}</p>
                  <p className="mt-1 flex items-center gap-2">
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${ENV_PILL[selectedSecret.environment]}`}>
                      {ENV_LABELS[selectedSecret.environment]}
                    </span>
                    <span className="text-[11px] text-slate-400">Created {formatTimeAgo(selectedSecret.createdAt)}</span>
                  </p>
                </div>
              </section>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}