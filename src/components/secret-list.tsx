'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, Download, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import {
  deleteSecret,
  exportEnv,
  revealSecret,
  updateSecret,
  type SecretListItem,
} from '@/actions/secrets';
import type { Environment } from '@/db/schema';

interface SecretListProps {
  projectId: string;
  environment: Environment;
  secrets: SecretListItem[];
  onRefresh: () => Promise<void>;
}

const ENV_PILL: Record<Environment, string> = {
  development: 'bg-white/5 text-slate-400',
  staging: 'bg-white/5 text-slate-300',
  production: 'bg-[#8CB5F8]/15 text-[#8CB5F8]',
};

export function SecretList({
  projectId,
  environment,
  secrets,
  onRefresh,
}: SecretListProps) {
  const router = useRouter();
  const [revealedMap, setRevealedMap] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleViewSecret(secretId: string) {
    router.push(`/dashboard/${projectId}/secrets/${secretId}`);
  }

  async function handleToggleReveal(secretId: string) {
    if (revealedMap[secretId]) {
      setRevealedMap((prev) => {
        const next = { ...prev };
        delete next[secretId];
        return next;
      });
      return;
    }

    setError(null);
    setLoadingId(secretId);
    try {
      const { value } = await revealSecret({ secretId });
      setRevealedMap((prev) => ({ ...prev, [secretId]: value }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mendekripsi secret.');
    } finally {
      setLoadingId(null);
    }
  }

  async function handleCopy(secretId: string) {
    setError(null);
    let value = revealedMap[secretId];
    if (!value) {
      setLoadingId(secretId);
      try {
        const res = await revealSecret({ secretId });
        value = res.value;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal menyalin secret.');
        setLoadingId(null);
        return;
      } finally {
        setLoadingId(null);
      }
    }

    try {
      if (!navigator.clipboard) {
        throw new Error('Clipboard API tidak tersedia di konteks browser ini.');
      }
      await navigator.clipboard.writeText(value);
      setCopiedId(secretId);
      setTimeout(() => setCopiedId((curr) => (curr === secretId ? null : curr)), 1800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyalin ke clipboard.');
    }
  }

  async function handleSaveEdit(secretId: string) {
    setError(null);
    setLoadingId(secretId);
    try {
      await updateSecret({
        secretId,
        ...(editValue.trim() ? { value: editValue.trim() } : {}),
        description: editDesc,
      });
      setEditingId(null);
      setEditValue('');
      setRevealedMap((prev) => {
        const next = { ...prev };
        delete next[secretId];
        return next;
      });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui secret.');
    } finally {
      setLoadingId(null);
    }
  }

  async function handleDelete(secretId: string, keyName: string) {
    if (!window.confirm(`Hapus secret ${keyName}? Tindakan ini tidak dapat dibatalkan.`)) {
      return;
    }
    setError(null);
    setLoadingId(secretId);
    try {
      await deleteSecret({ secretId });
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus secret.');
    } finally {
      setLoadingId(null);
    }
  }

  async function handleExportEnv() {
    setError(null);
    setExporting(true);
    try {
      const { filename, content } = await exportEnv({ projectId, environment });
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengekspor .env.');
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-semibold">Secrets</h3>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${ENV_PILL[environment]}`}
          >
            {environment}
          </span>
          <span className="text-xs text-slate-400">{secrets.length} total</span>
        </div>

        <button
          type="button"
          className="btn-ghost"
          onClick={handleExportEnv}
          disabled={exporting || secrets.length === 0}
        >
          <Download className="h-4 w-4" aria-hidden />
          {exporting ? 'Exporting…' : 'Export .env'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="panel overflow-hidden">
        {secrets.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <img
              src="/logo/symbol.svg"
              alt=""
              width="32"
              height="32"
              className="mx-auto h-8 w-8 opacity-70"
            />
            <p className="mt-3 text-sm text-slate-200">
              No secrets in {environment}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Add your first key with the form above.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden items-center gap-4 border-b border-white/[0.07] px-4 py-2 text-[11px] uppercase tracking-wider text-slate-400 sm:flex">
              <span className="flex-1">Secret</span>
              <span className="w-32 text-right">Actions</span>
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {secrets.map((secret) => {
                const revealed = revealedMap[secret.id];
                const isBusy = loadingId === secret.id;
                const isEditing = editingId === secret.id;

                return (
                  <li
                    key={secret.id}
                    className="row-hover flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="font-mono text-xs font-semibold text-slate-200 cursor-pointer hover:text-white transition-colors"
                          onClick={() => handleViewSecret(secret.id)}
                        >
                          {secret.keyName}
                        </span>
                        {secret.description && (
                          <span className="text-[11px] text-slate-400">
                            — {secret.description}
                          </span>
                        )}
                      </div>

                      {isEditing ? (
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <input
                            type="password"
                            className="field"
                            placeholder="New value (leave blank to keep)"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                          />
                          <input
                            type="text"
                            className="field"
                            placeholder="Description"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                          />
                          <div className="flex gap-2 sm:col-span-2">
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => handleSaveEdit(secret.id)}
                              disabled={isBusy}
                            >
                              Save changes
                            </button>
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => {
                                setEditingId(null);
                                setEditValue('');
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="inline-flex max-w-full items-center rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-[11px] text-slate-300">
                          <span className="truncate">
                            {revealed ? revealed : '••••••••••••'}
                          </span>
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 self-end sm:self-center">
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={isBusy}
                          onClick={() => handleToggleReveal(secret.id)}
                          title={revealed ? 'Hide' : 'Reveal secret'}
                          aria-label={revealed ? 'Hide secret' : 'Reveal secret'}
                        >
                          {revealed ? (
                            <EyeOff className="h-4 w-4 text-[#8CB5F8]" aria-hidden />
                          ) : (
                            <Eye className="h-4 w-4" aria-hidden />
                          )}
                        </button>

                        <button
                          type="button"
                          className={`icon-btn ${copiedId === secret.id ? 'is-copied' : ''}`}
                          disabled={isBusy}
                          onClick={() => handleCopy(secret.id)}
                          title="Copy to clipboard"
                          aria-label="Copy secret"
                        >
                          {copiedId === secret.id ? (
                            <Check className="h-4 w-4 text-emerald-400" aria-hidden />
                          ) : (
                            <Copy className="h-4 w-4" aria-hidden />
                          )}
                        </button>

                        <button
                          type="button"
                          className="icon-btn"
                          disabled={isBusy}
                          onClick={() => {
                            setEditingId(secret.id);
                            setEditDesc(secret.description || '');
                            setEditValue('');
                          }}
                          title="Edit secret"
                          aria-label="Edit secret"
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </button>

                        <button
                          type="button"
                          className="icon-btn"
                          disabled={isBusy}
                          onClick={() => handleDelete(secret.id, secret.keyName)}
                          title="Delete secret"
                          aria-label="Delete secret"
                        >
                          <Trash2 className="h-4 w-4 text-red-400" aria-hidden />
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}
