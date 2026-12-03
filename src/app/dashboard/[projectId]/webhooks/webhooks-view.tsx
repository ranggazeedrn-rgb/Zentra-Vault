'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Link2,
  Trash2,
  Plus,
  ShieldCheck,
  AlertCircle,
  Clock,
  Loader2,
  Copy,
  Check,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createWebhook, updateWebhook, deleteWebhook, getWebhookDeliveries } from '@/actions/webhooks';

const EVENT_OPTIONS = [
  { value: 'secret.created', label: 'secret.created' },
  { value: 'secret.updated', label: 'secret.updated' },
  { value: 'secret.deleted', label: 'secret.deleted' },
  { value: 'secret.revealed', label: 'secret.revealed' },
  { value: 'project.created', label: 'project.created' },
  { value: 'project.deleted', label: 'project.deleted' },
];

const STATUS_COLORS = {
  active: 'bg-emerald-400/10 text-emerald-200',
  disabled: 'bg-white/5 text-slate-400',
  failing: 'bg-rose-400/10 text-rose-200',
};

const DELIVERY_STATUS_COLORS = {
  success: 'bg-emerald-400/10 text-emerald-200',
  failed: 'bg-rose-400/10 text-rose-200',
  retrying: 'bg-amber-400/10 text-amber-200',
  pending: 'bg-white/5 text-slate-400',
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

interface WebhooksViewProps {
  project: { id: string; name: string; slug: string };
  webhooks: Array<{
    id: string;
    url: string;
    secret: string;
    events: string[];
    status: 'active' | 'disabled' | 'failing';
    failureCount: number;
    lastDeliveryAt: Date | null;
    lastDeliveryStatus: number | null;
    createdAt: Date;
  }>;
}

export default function WebhooksView({ project, webhooks: initialWebhooks }: WebhooksViewProps) {
  const [webhooks, setWebhooks] = useState(initialWebhooks);
  const [visible, setVisible] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [viewingDeliveriesId, setViewingDeliveriesId] = useState<string | null>(null);
  const [deliveries, setDeliveries] = useState<Array<{
    id: string;
    event: string;
    secretKeyName: string | null;
    environment: string | null;
    url: string;
    payload: unknown;
    responseStatus: number | null;
    responseBody: string | null;
    durationMs: number | null;
    status: 'pending' | 'success' | 'failed' | 'retrying';
    error: string | null;
    attempt: number;
    createdAt: Date;
  }>>([]);
  const [loadingDeliveries, setLoadingDeliveries] = useState(false);

  // Form state
  const [formUrl, setFormUrl] = useState('');
  const [formEvents, setFormEvents] = useState<string[]>(['secret.created', 'secret.updated']);
  const [formStatus, setFormStatus] = useState<'active' | 'disabled' | 'failing'>('active');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setWebhooks(initialWebhooks);
  }, [initialWebhooks]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormSubmitting(true);
    setFormError(null);

    try {
      if (editingId) {
        const res = await updateWebhook({
          webhookId: editingId,
          url: formUrl,
          events: formEvents,
          status: formStatus,
        });
        if (res.error) {
          setFormError(res.error);
        } else if (res.data) {
          setWebhooks((prev) => prev.map((w) => (w.id === editingId ? res.data! : w)));
          closeForm();
        }
      } else {
        const res = await createWebhook({
          projectId: project.id,
          url: formUrl,
          events: formEvents,
        });
        if (res.error) {
          setFormError(res.error);
        } else if (res.data) {
          setWebhooks((prev) => [res.data!, ...prev]);
          closeForm();
        }
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan webhook.');
    } finally {
      setFormSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Hapus webhook ini? Tindakan ini tidak bisa dibatalkan.')) return;
    setDeletingId(id);
    try {
      const res = await deleteWebhook({ webhookId: id });
      if (res.error) {
        alert(res.error);
      } else {
        setWebhooks((prev) => prev.filter((w) => w.id !== id));
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus webhook.');
    } finally {
      setDeletingId(null);
    }
  }

  async function handleViewDeliveries(id: string) {
    setViewingDeliveriesId(id);
    setLoadingDeliveries(true);
    try {
      const res = await getWebhookDeliveries(id, 20);
      if (res.data) {
        setDeliveries(res.data);
      }
    } catch (err) {
      console.error('Failed to load deliveries:', err);
    } finally {
      setLoadingDeliveries(false);
    }
  }

  function closeDeliveries() {
    setViewingDeliveriesId(null);
    setDeliveries([]);
  }

  function openForm(webhook?: typeof webhooks[0]) {
    if (webhook) {
      setEditingId(webhook.id);
      setFormUrl(webhook.url);
      setFormEvents(webhook.events);
      setFormStatus(webhook.status);
    } else {
      setEditingId(null);
      setFormUrl('');
      setFormEvents(['secret.created', 'secret.updated']);
      setFormStatus('active');
    }
    setFormError(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setFormUrl('');
    setFormEvents(['secret.created', 'secret.updated']);
    setFormStatus('active');
    setFormError(null);
  }

  function toggleEvent(event: string) {
    setFormEvents((prev) =>
      prev.includes(event) ? prev.filter((e) => e !== event) : [...prev, event]
    );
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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Integrations</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Webhooks</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Tell CI and hosting platforms when a secret changes, so they redeploy.</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Endpoints</h2>
                <span className="text-[11px] text-slate-400">{webhooks.filter(w => w.status === 'active').length} active</span>
              </div>

              {webhooks.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <Link2 className="h-12 w-12 mx-auto text-slate-400/50" />
                  <p className="mt-3 text-sm text-slate-400">No webhooks configured.</p>
                  <p className="mt-1 text-xs text-slate-500">Add an endpoint to get started.</p>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {webhooks.map((webhook) => (
                    <li key={webhook.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <span className="min-w-0">
                        <span className="block truncate font-mono text-xs text-slate-200">{webhook.url}</span>
                        <span className="block text-[11px] text-slate-400">
                          {webhook.events.join(' · ')} · {webhook.events.length} event{webhook.events.length > 1 ? 's' : ''}
                        </span>
                      </span>
                      <span className="flex flex-shrink-0 items-center gap-3">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${STATUS_COLORS[webhook.status]}`}>
                          {webhook.status}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewDeliveries(webhook.id)}
                          className="icon-btn"
                          aria-label="View deliveries"
                        >
                          <Clock className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openForm(webhook)}
                          className="icon-btn"
                          aria-label="Edit webhook"
                        >
                          <Link2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(webhook.id)}
                          disabled={deletingId === webhook.id}
                          className="icon-btn text-rose-400 hover:text-rose-300"
                          aria-label="Delete webhook"
                        >
                          {deletingId === webhook.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">New endpoint</h2>
              </div>
              <div className="px-4 py-4">
                <Button variant="ghost" onClick={() => openForm()} className="btn-primary btn-sheen gap-1.5 w-full sm:w-auto">
                  <Plus className="h-4 w-4" />
                  Add endpoint
                </Button>
              </div>
            </section>

            {viewingDeliveriesId && (
              <section className="panel overflow-hidden mt-4 animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Recent deliveries</h2>
                  <Button variant="ghost" size="sm" onClick={closeDeliveries} className="icon-btn">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
                <ul className="divide-y divide-white/[0.06]">
                  {loadingDeliveries ? (
                    <li className="px-4 py-8 text-center">
                      <Loader2 className="h-6 w-6 mx-auto animate-spin text-[#8CB5F8]" />
                    </li>
                  ) : deliveries.length === 0 ? (
                    <li className="px-4 py-8 text-center">
                      <Clock className="h-12 w-12 mx-auto text-slate-400/50" />
                      <p className="mt-3 text-sm text-slate-400">No deliveries yet.</p>
                    </li>
                  ) : (
                    deliveries.map((delivery) => (
                      <li key={delivery.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <span className="min-w-0">
                          <span className="block font-mono text-[11px] text-slate-300">
                            {delivery.event} · {delivery.secretKeyName || 'N/A'}
                          </span>
                          <span className="block text-[11px] text-slate-400">
                            {delivery.url.replace(/^https?:\/\//, '')} · {formatTimeAgo(delivery.createdAt)} · {delivery.durationMs}ms
                          </span>
                        </span>
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${DELIVERY_STATUS_COLORS[delivery.status]}`}>
                          {delivery.responseStatus || delivery.status}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </section>
            )}
          </div>

          <div className="grid content-start gap-4">
            {showForm && (
              <section className="panel overflow-hidden animate-slide-up fixed inset-0 z-50 flex items-center justify-center p-4" onClick={closeForm}>
                <form onSubmit={handleSubmit} className="panel w-full max-w-md mx-auto overflow-hidden" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                    <h2 className="text-sm font-semibold">{editingId ? 'Edit endpoint' : 'New endpoint'}</h2>
                    <Button type="button" variant="ghost" size="sm" onClick={closeForm} className="icon-btn">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="px-4 py-4">
                    {formError && (
                      <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
                        {formError}
                      </div>
                    )}
                    <label htmlFor="hook-url" className="label">Endpoint URL</label>
                    <Input
                      id="hook-url"
                      type="url"
                      className="field"
                      placeholder="https://example.com/hooks/zentra"
                      value={formUrl}
                      onChange={(e) => setFormUrl(e.target.value)}
                      required
                      disabled={formSubmitting}
                    />
                    <p className="label mt-4">Events</p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {EVENT_OPTIONS.map((event) => (
                        <label key={event.value} className="flex items-center gap-2 text-[11px] text-slate-300">
                          <input
                            type="checkbox"
                            checked={formEvents.includes(event.value)}
                            onChange={() => toggleEvent(event.value)}
                            className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-[#8CB5F8]"
                          />
                          {event.label}
                        </label>
                      ))}
                    </div>
                    <div className="mt-4 flex items-center justify-end gap-2">
                      <Button type="button" variant="ghost" onClick={closeForm} disabled={formSubmitting}>
                        Cancel
                      </Button>
                      <Button type="submit" disabled={formSubmitting} className="btn-primary btn-sheen gap-1.5">
                        {formSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : editingId ? 'Save' : 'Add endpoint'}
                      </Button>
                    </div>
                  </div>
                </form>
              </section>
            )}

            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Signing</h2>
              </div>
              <div className="px-4 py-4">
                <p className="text-[11px] leading-relaxed text-slate-400">
                  Every request carries an HMAC-SHA256 signature so your endpoint can prove it came from us.
                </p>
                <div className="code mt-3">
                  <span className="code-line">X-Zentra-Signature:</span>
                  <span className="code-line">t=1733,v1=8f2c…</span>
                </div>
                <p className="mt-3 text-[11px] text-slate-400">Reject anything older than 5 minutes.</p>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}