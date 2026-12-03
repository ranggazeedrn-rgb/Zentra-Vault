'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  X,
  Copy,
  AlertTriangle,
  Loader2,
  GitBranch,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cloneEnvironment, getSecrets, type SecretListItem } from '@/actions/secrets';
import { getAuditLogs } from '@/actions/audit';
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

interface CloneViewProps {
  project: { id: string; name: string; slug: string };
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

export default function CloneView({ project, initialLogs }: CloneViewProps) {
  const router = useRouter();
  const [sourceEnv, setSourceEnv] = useState<Environment>('staging');
  const [targetEnv, setTargetEnv] = useState<Environment>('production');
  const [copyValues, setCopyValues] = useState(false);
  const [sourceSecrets, setSourceSecrets] = useState<SecretListItem[]>([]);
  const [targetSecrets, setTargetSecrets] = useState<SecretListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloneResult, setCloneResult] = useState<{ created: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [logs, setLogs] = useState(initialLogs);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  async function loadSecrets() {
    setLoading(true);
    try {
      const [source, target] = await Promise.all([
        getSecrets(project.id, sourceEnv),
        getSecrets(project.id, targetEnv),
      ]);
      setSourceSecrets(source);
      setTargetSecrets(target);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load secrets.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (sourceEnv !== targetEnv) {
      loadSecrets();
    }
  }, [sourceEnv, targetEnv, project.id]);

  const existingKeysSet = new Set(targetSecrets.map((s) => s.keyName));
  const toCreate = sourceSecrets.filter((s) => !existingKeysSet.has(s.keyName));
  const skipped = sourceSecrets.length - toCreate.length;

  async function handleClone() {
    if (sourceEnv === targetEnv) return;
    setCloning(true);
    setError(null);
    try {
      const result = await cloneEnvironment({
        projectId: project.id,
        sourceEnv,
        targetEnv,
        copyValues,
      });
      setCloneResult(result);
      await loadSecrets();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to clone environment.');
    } finally {
      setCloning(false);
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
              <ChevronRight className="h-3.5 w-3.5" aria-hidden /> Dashboard
            </Link>
          </div>
        </nav>
      </header>

      <main className={`relative z-10 mx-auto max-w-4xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Environments</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Clone environment</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Copy the shape of one environment into another, with or without values.</p>
          </div>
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
                <h2 className="text-sm font-semibold">Source and target</h2>
              </div>
              <div className="px-4 py-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="clone-from" className="label">From</label>
                    <select
                      id="clone-from"
                      value={sourceEnv}
                      onChange={(e) => setSourceEnv(e.target.value as Environment)}
                      className="field"
                      disabled={loading}
                    >
                      <option value="development">Development</option>
                      <option value="staging">Staging</option>
                      <option value="production">Production</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="clone-to" className="label">To</label>
                    <select
                      id="clone-to"
                      value={targetEnv}
                      onChange={(e) => setTargetEnv(e.target.value as Environment)}
                      className="field"
                      disabled={loading}
                    >
                      <option value="development">Development</option>
                      <option value="staging">Staging</option>
                      <option value="production">Production</option>
                    </select>
                  </div>
                </div>

                {sourceEnv === targetEnv && (
                  <p className="mt-3 text-sm text-amber-400">Select different environments to continue.</p>
                )}

                <div className="mt-4 space-y-2">
                  <label className="flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="clone-mode"
                      checked={!copyValues}
                      onChange={() => setCopyValues(false)}
                      className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30"
                    />
                    <span>
                      <span className="block text-sm text-slate-200">Structure only</span>
                      Create missing keys with empty values. Safer default.
                    </span>
                  </label>
                  <label className="flex items-start gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="radio"
                      name="clone-mode"
                      checked={copyValues}
                      onChange={() => setCopyValues(true)}
                      className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8] focus:ring-2 focus:ring-[#8CB5F8]/30"
                    />
                    <span>
                      <span className="block text-sm text-slate-200">Structure and values</span>
                      Copies every value. Not recommended for production.
                    </span>
                  </label>
                </div>
              </div>
            </section>

            <section className="panel overflow-hidden mt-4 animate-slide-up" style={{ animationDelay: '100ms' }}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Preview</h2>
                <span className="text-[11px] text-slate-400">{sourceSecrets.length} keys in source</span>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-[#8CB5F8]" />
                </div>
              ) : sourceSecrets.length === 0 ? (
                <div className="px-4 py-8 text-center text-slate-400">
                  No secrets in {ENV_LABELS[sourceEnv]}.
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-white/[0.06]">
                    {toCreate.map((secret) => (
                      <li key={secret.keyName} className="flex items-center justify-between gap-3 px-4 py-3">
                        <span className="font-mono text-xs text-slate-200">{secret.keyName}</span>
                        <span className="rounded bg-emerald-400/10 text-emerald-200 px-1.5 py-0.5 text-[10px] font-medium">will create</span>
                      </li>
                    ))}
                    {sourceSecrets.filter((s) => existingKeysSet.has(s.keyName)).map((secret) => (
                      <li key={secret.keyName} className="flex items-center justify-between gap-3 px-4 py-3">
                        <span className="font-mono text-xs text-slate-200">{secret.keyName}</span>
                        <span className="rounded bg-white/5 text-slate-300 px-1.5 py-0.5 text-[10px] font-medium">exists · skip</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-4 py-3">
                    <p className="text-[11px] text-slate-400">
                      {toCreate.length} keys will be created, {skipped} skipped.
                    </p>
                    <Button
                      onClick={handleClone}
                      disabled={cloning || toCreate.length === 0 || sourceEnv === targetEnv}
                      className="btn-primary btn-sheen"
                    >
                      {cloning ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Cloning...
                        </>
                      ) : (
                        <>
                          <GitBranch className="h-4 w-4" />
                          Clone into {ENV_LABELS[targetEnv]}
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <section className="panel overflow-hidden animate-slide-up">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                <h2 className="text-sm font-semibold">Notes</h2>
              </div>
              <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                <li className="px-4 py-3">
                  <span className="block text-sm text-slate-200">Nothing is overwritten</span>
                  Existing keys keep their values.
                </li>
                <li className="px-4 py-3">
                  <span className="block text-sm text-slate-200">Audit entry per key</span>
                  Each created secret is logged.
                </li>
                <li className="px-4 py-3">
                  <span className="block text-sm text-slate-200">Values stay masked</span>
                  Even in the preview.
                </li>
              </ul>
            </section>
          </aside>
        </div>

        {cloneResult && (
          <div id="clone-result" className="banner banner-ok mt-4 animate-slide-up">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-400" />
              <span className="text-sm text-emerald-300">
                Cloned {cloneResult.created} keys into {ENV_LABELS[targetEnv]}. {cloneResult.skipped} existing keys were left untouched.
              </span>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}