'use client';

import { useState } from 'react';
import { Check, Copy, Download, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import {
  deleteSecret,
  exportEnv,
  revealSecret,
  updateSecret,
  type SecretListItem,
} from '@/actions/secrets';
import type { Environment } from '@/db/schema';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SecretListProps {
  projectId: string;
  environment: Environment;
  secrets: SecretListItem[];
  onRefresh: () => Promise<void>;
}

const ENV_BADGE_VARIANT: Record<Environment, 'dev' | 'staging' | 'prod'> = {
  development: 'dev',
  staging: 'staging',
  production: 'prod',
};

export function SecretList({
  projectId,
  environment,
  secrets,
  onRefresh,
}: SecretListProps) {
  const [revealedMap, setRevealedMap] = useState<Record<string, string>>({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-semibold text-slate-200">
            Secrets ({secrets.length})
          </h3>
          <Badge variant={ENV_BADGE_VARIANT[environment]}>{environment}</Badge>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleExportEnv}
          disabled={exporting || secrets.length === 0}
        >
          <Download className="h-3.5 w-3.5" />
          {exporting ? 'Mengekspor...' : 'Export .env'}
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D1017]">
        {secrets.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <img
              src="/logo/symbol.svg"
              alt="Zentra Vault"
              width="32"
              height="32"
              className="text-slate-500 flex-shrink-0"
            />
            <p className="text-sm font-medium text-slate-300">
              Belum ada secret di environment {environment}
            </p>
            <p className="text-xs text-slate-500">
              Tambahkan API key pertama Anda menggunakan form di atas.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/6">
            {secrets.map((secret) => {
              const revealed = revealedMap[secret.id];
              const isBusy = loadingId === secret.id;
              const isEditing = editingId === secret.id;

              return (
                <li
                  key={secret.id}
                  className="flex flex-col gap-3 px-4 py-3.5 transition hover:bg-[#131824] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-white">
                        {secret.keyName}
                      </span>
                      {secret.description && (
                        <span className="text-xs text-slate-400">
                          — {secret.description}
                        </span>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="mt-2 grid gap-2 sm:grid-cols-2">
                        <Input
                          type="password"
                          placeholder="Nilai secret baru (kosongkan jika tidak diubah)"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                        />
                        <Input
                          type="text"
                          placeholder="Deskripsi"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                        />
                        <div className="flex gap-2 sm:col-span-2">
                          <Button
                            size="sm"
                            onClick={() => handleSaveEdit(secret.id)}
                            disabled={isBusy}
                          >
                            Simpan Perubahan
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setEditingId(null);
                              setEditValue('');
                            }}
                          >
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="inline-flex max-w-full items-center rounded-lg border border-white/8 bg-[#111520] px-2.5 py-1 font-mono text-xs text-slate-300">
                        <span className="truncate">
                          {revealed ? revealed : '••••••••••••'}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => handleToggleReveal(secret.id)}
                        title={revealed ? 'Sembunyikan' : 'Reveal secret'}
                        aria-label={revealed ? 'Sembunyikan secret' : 'Reveal secret'}
                      >
                        {revealed ? (
                          <EyeOff className="h-4 w-4 text-blue-400" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => handleCopy(secret.id)}
                        title="Salin ke clipboard"
                        aria-label="Salin secret"
                      >
                        {copiedId === secret.id ? (
                          <Check className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingId(secret.id);
                          setEditDesc(secret.description || '');
                          setEditValue('');
                        }}
                        title="Edit secret"
                        aria-label="Edit secret"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={isBusy}
                        onClick={() => handleDelete(secret.id, secret.keyName)}
                        title="Hapus secret"
                        aria-label="Hapus secret"
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
