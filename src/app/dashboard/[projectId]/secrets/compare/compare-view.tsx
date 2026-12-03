'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  X,
  Copy,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Check,
  AlertTriangle,
  Loader2,
  GitCompare,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { compareEnvironments, copySecretToEnvironment, type CompareResult } from '@/actions/secrets';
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

const STATE_PILL: Record<CompareResult['state'], string> = {
  'source-only': 'bg-[#8CB5F8]/15 text-[#8CB5F8]',
  'target-only': 'bg-white/5 text-slate-300',
  differs: 'bg-amber-400/10 text-amber-200',
  synced: 'bg-white/5 text-slate-300',
};

const STATE_LABEL: Record<CompareResult['state'], string> = {
  'source-only': 'source only',
  'target-only': 'target only',
  differs: 'value differs',
  synced: 'in sync',
};

interface CompareViewProps {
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

export default function CompareView({ project, initialLogs }: CompareViewProps) {
  const router = useRouter();
  const [sourceEnv, setSourceEnv] = useState<Environment>('staging');
  const [targetEnv, setTargetEnv] = useState<Environment>('production');
  const [results, setResults] = useState<CompareResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'diff'>('diff');
  const [copying, setCopying] = useState<string | null>(null);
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

  async function loadComparison() {
    if (sourceEnv === targetEnv) {
      setResults([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await compareEnvironments(project.id, sourceEnv, targetEnv);
      setResults(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compare environments.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadComparison();
  }, [sourceEnv, targetEnv, project.id]);

  async function handleCopy(keyName: string) {
    setCopying(keyName);
    setError(null);
    try {
      const res = await copySecretToEnvironment(project.id, keyName, sourceEnv, targetEnv);
      if (!res.success) throw new Error(res.error);
      await loadComparison();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to copy secret.');
    } finally {
      setCopying(null);
    }
  }

  const filteredResults = results.filter((r) => {
    if (filter === 'all') return true;
    return r.state !== 'synced';
  });

  const stats = {
    sourceOnly: results.filter((r) => r.state === 'source-only').length,
    targetOnly: results.filter((r) => r.state === 'target-only').length,
    differs: results.filter((r) => r.state === 'differs').length,
    synced: results.filter((r) => r.state === 'synced').length,
  };

  return (
    <div className="min-h-screen text-white antialiased">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav id="nav" className="nav-pill flex h-12 w-full max-w-5xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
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

      <main className={`relative z-10 mx-auto max-w-5xl px-5 pb-16 pt-28 sm:px-6 ${visible ? 'animate-fade-in' : 'opacity-0'}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Compare</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {ENV_LABELS[sourceEnv]} → {ENV_LABELS[targetEnv]}
            </h1>
            <p className="mt-1 text-sm text-slate-400">What differs between the two environments right now.</p>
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

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">{ENV_LABELS[targetEnv]} only</p>
            <p className="mt-1 text-xl font-semibold text-[#8CB5F8]">{stats.sourceOnly}</p>
          </div>
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">{ENV_LABELS[sourceEnv]} only</p>
            <p className="mt-1 text-xl font-semibold text-slate-300">{stats.targetOnly}</p>
          </div>
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Value differs</p>
            <p className="mt-1 text-xl font-semibold text-amber-400">{stats.differs}</p>
          </div>
          <div className="panel px-4 py-3">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">In sync</p>
            <p className="mt-1 text-xl font-semibold text-emerald-400">{stats.synced}</p>
          </div>
        </div>

        <section className="panel mt-4 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-slate-400" />
              Keys
            </h2>
            <div className="flex items-center gap-1" role="group" aria-label="Filter keys">
              <Button
                variant={filter === 'diff' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilter('diff')}
                className="env-tab"
              >
                Differences ({stats.sourceOnly + stats.targetOnly + stats.differs})
              </Button>
              <Button
                variant={filter === 'all' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setFilter('all')}
                className="env-tab"
              >
                All keys ({results.length})
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] px-4 py-2 text-[11px] text-slate-400">
            <label className="flex items-center gap-1.5">Source
              <select value={sourceEnv} onChange={(e) => setSourceEnv(e.target.value as Environment)} className="field w-auto py-1.5 text-xs">
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </label>
            <ArrowRight className="h-3.5 w-3.5 mx-1" />
            <label className="flex items-center gap-1.5">Target
              <select value={targetEnv} onChange={(e) => setTargetEnv(e.target.value as Environment)} className="field w-auto py-1.5 text-xs">
                <option value="development">Development</option>
                <option value="staging">Staging</option>
                <option value="production">Production</option>
              </select>
            </label>
            {sourceEnv === targetEnv && (
              <span className="text-amber-400 ml-2">Select different environments to compare</span>
            )}
          </div>

          <ul className="divide-y divide-white/[0.06]">
            {loading ? (
              <li className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-[#8CB5F8]" />
              </li>
            ) : filteredResults.length === 0 ? (
              <li className="flex flex-col items-center justify-center py-12 text-center">
                <Check className="h-10 w-10 text-emerald-400/50" />
                <p className="mt-3 text-sm text-slate-400">
                  {filter === 'diff' ? 'No differences found. Environments are in sync.' : 'No secrets in this project yet.'}
                </p>
              </li>
            ) : (
              filteredResults.map((item, index) => (
                <li
                  key={`${item.keyName}-${item.state}`}
                  className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start animate-slide-up"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-slate-200">{item.keyName}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${STATE_PILL[item.state]}`}>
                        {STATE_LABEL[item.state]}
                      </span>
                    </div>
                    {item.state === 'differs' && (
                      <>
                        <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                          <span className="mr-2 text-slate-300">{ENV_LABELS[sourceEnv]}</span>{item.sourceValue?.slice(0, 50) || '••••••••'}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                          <span className="mr-2 text-slate-300">{ENV_LABELS[targetEnv]}</span>{item.targetValue?.slice(0, 50) || '••••••••'}
                        </p>
                      </>
                    )}
                    {item.state !== 'differs' && (
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-400">
                        {item.state === 'source-only' ? (
                          <>
                            <span className="mr-2 text-slate-300">{ENV_LABELS[sourceEnv]}</span>
                            {item.sourceValue?.slice(0, 50) || '••••••••'}
                          </>
                        ) : item.state === 'target-only' ? (
                          <>
                            <span className="mr-2 text-slate-300">{ENV_LABELS[targetEnv]}</span>
                            {item.targetValue?.slice(0, 50) || '••••••••'}
                          </>
                        ) : (
                          <>
                            <span className="mr-2 text-slate-300">{ENV_LABELS[sourceEnv]}</span>
                            {item.sourceValue?.slice(0, 50) || '••••••••'}
                          </>
                        )}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:self-auto">
                    {item.state === 'source-only' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(item.keyName)}
                        disabled={copying === item.keyName}
                        className="gap-1.5"
                      >
                        {copying === item.keyName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Copy className="h-3.5 w-3.5" />}
                        Copy to {ENV_LABELS[targetEnv]}
                      </Button>
                    )}
                    {item.state === 'target-only' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCopy(item.keyName)}
                        disabled={copying === item.keyName}
                        className="gap-1.5"
                      >
                        {copying === item.keyName ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                        Promote to {ENV_LABELS[sourceEnv]}
                      </Button>
                    )}
                    {item.state === 'differs' && (
                      <Button variant="ghost" size="sm" className="gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Review
                      </Button>
                    )}
                    {item.state === 'synced' && (
                      <Check className="h-4 w-4 flex-shrink-0 text-emerald-300/80" />
                    )}
                  </div>
                </li>
              ))
            )}
          </ul>

          <div className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-slate-400">
            Values are compared after decryption on the server. Nothing leaves the vault.
          </div>
        </section>
      </main>
    </div>
  );
}