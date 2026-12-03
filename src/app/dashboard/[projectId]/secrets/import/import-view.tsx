'use client';

import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronRight,
  X,
  Upload,
  FileText,
  Check,
  AlertTriangle,
  Loader2,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { importSecrets, type ImportResult } from '@/actions/secrets';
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

interface ParsedSecret {
  keyName: string;
  value: string;
  description?: string;
  status: 'new' | 'changed' | 'unchanged' | 'invalid';
  existingValue?: string;
  error?: string;
}

interface ImportViewProps {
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

export default function ImportView({ project, initialLogs }: ImportViewProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<'file' | 'review' | 'result'>('file');
  const [fileName, setFileName] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [parsedSecrets, setParsedSecrets] = useState<ParsedSecret[]>([]);
  const [selectedEnv, setSelectedEnv] = useState<Environment>('production');
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<{
    new: boolean;
    changed: boolean;
    unchanged: boolean;
    invalid: boolean;
  }>({ new: true, changed: true, unchanged: false, invalid: true });
  const [visible, setVisible] = useState(false);
  const [logs, setLogs] = useState(initialLogs);
  const newSectionRef = useRef<HTMLInputElement>(null);
  const changedSectionRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setLogs(initialLogs);
  }, [initialLogs]);

  function parseEnvFile(content: string): ParsedSecret[] {
    const lines = content.split('\n');
    const secrets: ParsedSecret[] = [];
    const keyNameRegex = /^[A-Z0-9_]+$/;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;

      const match = trimmed.match(/^([A-Z0-9_]+)\s*=\s*(.*)$/);
      if (!match) continue;

      let [, keyName, value] = match;
      value = value.trim();

      // Remove surrounding quotes
      if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
        value = value.slice(1, -1);
      }

      // Unescape
      value = value.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\'/g, "'").replace(/\\\\/g, '\\');

      const isValidKeyName = keyNameRegex.test(keyName);
      if (!isValidKeyName) {
        secrets.push({
          keyName,
          value,
          status: 'invalid',
          error: 'Key names allow A–Z, 0–9 and underscore only.',
        });
        continue;
      }

      secrets.push({
        keyName,
        value,
        status: 'new',
      });
    }

    return secrets;
  }

  async function loadExistingSecrets(env: Environment) {
    try {
      const response = await fetch(`/api/projects/${project.id}/secrets?environment=${env}`, {
        headers: { 'Content-Type': 'application/json' },
      });
      if (response.ok) {
        const data = await response.json();
        return data.secrets || [];
      }
    } catch {
      // Ignore errors, will just treat all as new
    }
    return [];
  }

  async function handleFileSelect(file: File) {
    setFileName(file.name);
    const content = await file.text();
    setFileContent(content);

    const existingSecrets = await loadExistingSecrets(selectedEnv);
    const existingMap = new Map(existingSecrets.map((s: any) => [s.keyName, s.encryptedValue]));

    const parsed = parseEnvFile(content);
    const withStatus = parsed.map((secret) => {
      if (secret.status === 'invalid') return secret;
      if (existingMap.has(secret.keyName)) {
        return { ...secret, status: 'changed' as const, existingValue: '••••••••' };
      }
      return { ...secret, status: 'new' as const };
    });

    setParsedSecrets(withStatus);
    setStep('review');

    // Auto-select valid keys
    const validKeys = new Set(withStatus.filter(s => s.status !== 'invalid').map(s => s.keyName));
    setSelectedKeys(validKeys);
  }

  function handleBrowse() {
    fileInputRef.current?.click();
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    // Reset input so same file can be selected again
    if (e.target) e.target.value = '';
  }

  function loadSampleEnv() {
    const sample = `# Zentra Vault Sample .env
# Generated for import preview

RESEND_API_KEY=re_YOUR_API_KEY_HERE
UPSTASH_REDIS_URL=rediss://default:YOUR_REDIS_PASSWORD@prod-us1.upstash.io:6379
CRON_SECRET=crn_YOUR_CRON_SECRET_HERE
S3_BUCKET=vault-prod-assets
OPENAI_API_KEY=sk-proj-YOUR_OPENAI_KEY_HERE
STRIPE_SECRET=YOUR_SECRET_KEY_EXAMPLE
DATABASE_URL=postgres://user:pass@db.supabase.co:5432/postgres
SENTRY_DSN=https://YOUR_DSN@sentry.io/PROJECT_ID
FEATURE_FLAGS_KEY=ff_dev_YOUR_FLAG_KEY
INVALID-KEY=invalid-key-name
`;
    handleFileSelect(new File([sample], '.env.sample', { type: 'text/plain' }));
  }

  function toggleKey(keyName: string) {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(keyName)) {
        next.delete(keyName);
      } else {
        next.add(keyName);
      }
      return next;
    });
  }

  function toggleAllInSection(status: ParsedSecret['status']) {
    const keysInSection = parsedSecrets
      .filter((s) => s.status === status)
      .map((s) => s.keyName);

    setSelectedKeys((prev) => {
      const next = new Set(prev);
      const allSelected = keysInSection.every((k) => next.has(k));
      if (allSelected) {
        keysInSection.forEach((k) => next.delete(k));
      } else {
        keysInSection.forEach((k) => next.add(k));
      }
      return next;
    });
  }

  function toggleSection(section: keyof typeof expandedSections) {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  }

  async function handleImport() {
    const toImport = parsedSecrets.filter((s) => selectedKeys.has(s.keyName) && s.status !== 'invalid');
    if (toImport.length === 0) return;

    setImporting(true);
    setError(null);

    try {
      const result = await importSecrets({
        projectId: project.id,
        environment: selectedEnv,
        secrets: toImport.map((s) => ({
          keyName: s.keyName,
          value: s.value,
          description: s.description || '',
        })),
        skipExisting: false,
      });
      setImportResult(result);
      setStep('result');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  }

  function getSecretsByStatus(status: ParsedSecret['status']) {
    return parsedSecrets.filter((s) => s.status === status);
  }

  function getSelectedCountByStatus(status: ParsedSecret['status']) {
    return getSecretsByStatus(status).filter((s) => selectedKeys.has(s.keyName)).length;
  }

  function getTotalCountByStatus(status: ParsedSecret['status']) {
    return getSecretsByStatus(status).length;
  }

  const newSecrets = getSecretsByStatus('new');
  const changedSecrets = getSecretsByStatus('changed');
  const unchangedSecrets = getSecretsByStatus('unchanged');
  const invalidSecrets = getSecretsByStatus('invalid');

  useLayoutEffect(() => {
    if (newSectionRef.current) {
      newSectionRef.current.indeterminate = getSelectedCountByStatus('new') > 0 && getSelectedCountByStatus('new') < getTotalCountByStatus('new');
    }
  }, [selectedKeys, newSecrets.length]);

  useLayoutEffect(() => {
    if (changedSectionRef.current) {
      changedSectionRef.current.indeterminate = getSelectedCountByStatus('changed') > 0 && getSelectedCountByStatus('changed') < getTotalCountByStatus('changed');
    }
  }, [selectedKeys, changedSecrets.length]);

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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Import</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Import .env</h1>
            <p className="mt-1 text-sm text-slate-400">Bring an existing file in, review the diff, then apply.</p>
          </div>
          <Link href={`/dashboard/${project.id}/secrets`} className="btn-ghost self-start sm:self-auto gap-1.5">
            <X className="h-4 w-4" />
            Close
          </Link>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
            {error}
          </div>
        )}

        {step === 'file' && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
            <div className="min-w-0">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">1 · Choose a file</h2>
                  <span className="text-[11px] text-slate-400">.env format</span>
                </div>
                <div className="px-4 py-4">
                  <div
                    className="border-y border-dashed border-white/15 px-4 py-12 text-center transition-colors hover:border-[#8CB5F8]/50 hover:bg-[#8CB5F8]/5"
                    onClick={handleBrowse}
                    onKeyDown={(e) => e.key === 'Enter' && handleBrowse()}
                    role="button"
                    tabIndex={0}
                  >
                    <Upload className="mx-auto h-8 w-8 text-[#8CB5F8]" aria-hidden />
                    <p className="mt-3 text-sm text-slate-200">Drop your .env file here</p>
                    <p className="mt-1 text-xs text-slate-400">Or click to browse. Parsed locally in your browser.</p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      <Button type="button" variant="ghost" onClick={handleBrowse} className="gap-1.5">
                        <Upload className="h-4 w-4" /> Browse files
                      </Button>
                      <Button type="button" onClick={loadSampleEnv} className="btn-primary btn-sheen gap-1.5">
                        <FileText className="h-4 w-4" /> Use sample .env
                      </Button>
                    </div>
                    <input ref={fileInputRef} id="env-file" type="file" accept=".env,text/plain" className="hidden" onChange={handleFileChange} />
                  </div>
                </div>
              </section>
            </div>
            <aside className="space-y-4">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-400" />
                    Requirements
                  </h2>
                </div>
                <ul className="px-4 py-4 space-y-2 text-sm text-slate-300">
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" /> Keys: <code className="font-mono">A-Z</code>, <code className="font-mono">0-9</code>, underscore only</li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" /> Format: <code className="font-mono">KEY=value</code> (quotes optional)</li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" /> Comments: <code className="font-mono"># comment</code> lines ignored</li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" /> Multiline: escape newlines as <code className="font-mono">\\n</code></li>
                  <li className="flex items-start gap-2"><Check className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" /> Max 8KB per secret value</li>
                </ul>
              </section>
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    Target Project
                  </h2>
                </div>
                <div className="px-4 py-4 space-y-2">
                  <p className="font-mono text-sm text-slate-200">{project.name}</p>
                  <p className="text-xs text-slate-400">Secrets will be encrypted with AES-256-GCM envelope encryption.</p>
                </div>
              </section>
            </aside>
          </div>
        )}

        {step === 'review' && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
            <div className="min-w-0">
              <section id="import-diff" className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">2 · Review changes</h2>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-medium">
                    <span className={`rounded px-1.5 py-0.5 ${newSecrets.length > 0 ? 'bg-emerald-400/10 text-emerald-200' : 'bg-white/5 text-slate-400'}`}>
                      {newSecrets.length} new
                    </span>
                    <span className={`rounded px-1.5 py-0.5 ${changedSecrets.length > 0 ? 'bg-amber-400/10 text-amber-200' : 'bg-white/5 text-slate-400'}`}>
                      {changedSecrets.length} changed
                    </span>
                    <span className={`rounded px-1.5 py-0.5 ${unchangedSecrets.length > 0 ? 'bg-white/5 text-slate-300' : 'bg-white/5 text-slate-500'}`}>
                      {unchangedSecrets.length} unchanged
                    </span>
                    <span className={`rounded px-1.5 py-0.5 ${invalidSecrets.length > 0 ? 'bg-rose-400/10 text-rose-200' : 'bg-white/5 text-slate-500'}`}>
                      {invalidSecrets.length} invalid
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-2 text-[11px] text-slate-400">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" className="h-4 w-4 rounded border-white/20 bg-white/5 text-[#8CB5F8]" />
                    Select all valid
                  </label>
                  <select
                    value={selectedEnv}
                    onChange={(e) => setSelectedEnv(e.target.value as Environment)}
                    className="field w-auto py-1.5 text-xs"
                  >
                    <option value="production">production</option>
                    <option value="staging">staging</option>
                    <option value="development">development</option>
                  </select>
                </div>

                <ul className="divide-y divide-white/[0.06]">
                  {newSecrets.length > 0 && (
                    <>
                      <li
                        className="flex items-center justify-between px-4 py-2 bg-emerald-400/5 border-b border-white/[0.07]"
                        onClick={() => toggleSection('new')}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            ref={newSectionRef}
                            type="checkbox"
                            checked={getSelectedCountByStatus('new') === getTotalCountByStatus('new') && getTotalCountByStatus('new') > 0}
                            onChange={() => toggleAllInSection('new')}
                            onClick={(e) => e.stopPropagation()}
                            className="h-4 w-4 rounded border-white/20 bg-white/5 text-emerald-400"
                          />
                          <span className="text-sm font-semibold flex items-center gap-1.5">
                            <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.new ? 'rotate-180' : ''}`} />
                            New secrets
                          </span>
                          <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">
                            {getSelectedCountByStatus('new')}/{getTotalCountByStatus('new')} selected
                          </span>
                        </div>
                      </li>
                      {expandedSections.new && (
                        <>
                          {newSecrets.map((secret) => (
                            <li key={secret.keyName} className="flex items-start gap-3 px-4 py-3 hover:bg-white/[0.02]">
                              <input
                                type="checkbox"
                                checked={selectedKeys.has(secret.keyName)}
                                onChange={() => toggleKey(secret.keyName)}
                                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 text-emerald-400"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-slate-200">{secret.keyName}</span>
                                  <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">new</span>
                                </div>
                                <p className="mt-1 truncate font-mono text-[11px] text-slate-400">{secret.value.slice(0, 50)}{secret.value.length > 50 ? '…' : ''}</p>
                              </div>
                            </li>
                          ))}
                        </>
                      )}
                    </>
                  )}

                  {changedSecrets.length > 0 && (
                    <>
                      <li
                        className="flex items-center justify-between px-4 py-2 bg-amber-400/5 border-b border-white/[0.07]"
                        onClick={() => toggleSection('changed')}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            ref={changedSectionRef}
                            type="checkbox"
                            checked={getSelectedCountByStatus('changed') === getTotalCountByStatus('changed') && getTotalCountByStatus('changed') > 0}
                            onChange={() => toggleAllInSection('changed')}
                            onClick={(e) => e.stopPropagation()}
                            className="h-4 w-4 rounded border-white/20 bg-white/5 text-amber-400"
                          />
                          <span className="text-sm font-semibold flex items-center gap-1.5">
                            <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.changed ? 'rotate-180' : ''}`} />
                            Changed secrets
                          </span>
                          <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                            {getSelectedCountByStatus('changed')}/{getTotalCountByStatus('changed')} selected
                          </span>
                        </div>
                      </li>
                      {expandedSections.changed && (
                        <>
                          {changedSecrets.map((secret) => (
                            <li key={secret.keyName} className="flex items-start gap-3 px-4 py-3 hover:bg-white/[0.02]">
                              <input
                                type="checkbox"
                                checked={selectedKeys.has(secret.keyName)}
                                onChange={() => toggleKey(secret.keyName)}
                                className="mt-0.5 h-4 w-4 rounded border-white/20 bg-white/5 text-amber-400"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-slate-200">{secret.keyName}</span>
                                  <span className="rounded bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">changed</span>
                                </div>
                                <p className="mt-1 truncate font-mono text-[11px]">
                                  <span className="text-slate-500 line-through">{secret.existingValue}</span>
                                  <span className="mx-1 text-slate-400">→</span>
                                  <span className="text-emerald-300">{secret.value.slice(0, 30)}…</span>
                                </p>
                              </div>
                            </li>
                          ))}
                        </>
                      )}
                    </>
                  )}

                  {unchangedSecrets.length > 0 && (
                    <>
                      <li
                        className="flex items-center justify-between px-4 py-2 border-b border-white/[0.07]"
                        onClick={() => toggleSection('unchanged')}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold flex items-center gap-1.5">
                            <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.unchanged ? 'rotate-180' : ''}`} />
                            Unchanged
                          </span>
                          <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                            {getTotalCountByStatus('unchanged')} items
                          </span>
                        </div>
                      </li>
                      {expandedSections.unchanged && (
                        <>
                          {unchangedSecrets.map((secret) => (
                            <li key={secret.keyName} className="flex items-start gap-3 px-4 py-3 opacity-50">
                              <input type="checkbox" disabled className="mt-0.5 h-4 w-4" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-slate-300">{secret.keyName}</span>
                                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">unchanged</span>
                                </div>
                              </div>
                            </li>
                          ))}
                        </>
                      )}
                    </>
                  )}

                  {invalidSecrets.length > 0 && (
                    <>
                      <li
                        className="flex items-center justify-between px-4 py-2 bg-rose-400/5 border-b border-white/[0.07]"
                        onClick={() => toggleSection('invalid')}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold flex items-center gap-1.5">
                            <ChevronDown className={`h-4 w-4 transition-transform ${expandedSections.invalid ? 'rotate-180' : ''}`} />
                            Invalid (skipped)
                          </span>
                          <span className="rounded bg-rose-400/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-200">
                            {getTotalCountByStatus('invalid')} items
                          </span>
                        </div>
                      </li>
                      {expandedSections.invalid && (
                        <>
                          {invalidSecrets.map((secret) => (
                            <li key={secret.keyName} className="flex items-start gap-3 px-4 py-3 opacity-50">
                              <input type="checkbox" disabled className="mt-0.5 h-4 w-4" />
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-slate-300">{secret.keyName}</span>
                                  <span className="rounded bg-rose-400/10 px-1.5 py-0.5 text-[10px] font-medium text-rose-200">invalid</span>
                                </div>
                                <p className="mt-1 text-[11px] text-rose-300">{secret.error}</p>
                              </div>
                            </li>
                          ))}
                        </>
                      )}
                    </>
                  )}
                </ul>

                <div className="flex flex-col gap-3 border-t border-white/[0.07] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <Link href={`/dashboard/${project.id}/secrets`} className="btn-ghost self-start">
                    Cancel
                  </Link>
                  <Button
                    onClick={handleImport}
                    disabled={importing || selectedKeys.size === 0}
                    className="btn-primary btn-sheen ml-auto sm:ml-0"
                  >
                    {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : `Apply ${selectedKeys.size} changes`}
                  </Button>
                </div>
              </section>
            </div>

            <aside className="space-y-4">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Shield className="h-4 w-4 text-slate-400" />
                    Encryption
                  </h2>
                </div>
                <dl className="px-4 py-4 space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-slate-400">Algorithm</dt><dd className="font-mono text-slate-200">AES-256-GCM</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-400">Mode</dt><dd className="font-mono text-slate-200">Envelope Encryption</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-400">Per-secret DEK</dt><dd className="font-mono text-slate-200">Random 256-bit</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-400">Master Key</dt><dd className="font-mono text-slate-200">Env variable</dd></div>
                </dl>
              </section>

              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    File info
                  </h2>
                </div>
                <dl className="px-4 py-4 space-y-2 text-sm">
                  <div className="flex justify-between"><dt className="text-slate-400">File</dt><dd className="font-mono text-slate-200 truncate max-w-[160px]">{fileName}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-400">Lines parsed</dt><dd className="font-mono text-slate-200">{parsedSecrets.length}</dd></div>
                  <div className="flex justify-between"><dt className="text-slate-400">Target env</dt><dd className={`font-mono text-slate-200 px-1.5 py-0.5 rounded ${ENV_PILL[selectedEnv]}`}>{ENV_LABELS[selectedEnv]}</dd></div>
                </dl>
              </section>
            </aside>
          </div>
        )}

        {step === 'result' && importResult && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_290px]">
            <div className="min-w-0">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Check className="h-4 w-4 text-emerald-400" />
                    Import complete
                  </h2>
                </div>
                <div className="px-4 py-6 space-y-4 text-center">
                  <div className="flex items-center justify-center gap-3 text-3xl font-mono">
                    <span className="text-emerald-400">{importResult.imported}</span>
                    <span className="text-slate-400">imported</span>
                    {importResult.skipped > 0 && (
                      <>
                        <span className="text-amber-400">{importResult.skipped}</span>
                        <span className="text-slate-400">skipped</span>
                      </>
                    )}
                    {importResult.failed.length > 0 && (
                      <>
                        <span className="text-rose-400">{importResult.failed.length}</span>
                        <span className="text-slate-400">failed</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm text-slate-400">Secrets are now encrypted and stored in {ENV_LABELS[selectedEnv]}.</p>
                  {importResult.failed.length > 0 && (
                    <div className="text-left space-y-2 text-sm">
                      <p className="font-medium text-rose-300">Failed imports:</p>
                      <ul className="space-y-1">
                        {importResult.failed.map((f, i) => (
                          <li key={i} className="flex gap-2 text-rose-200">
                            <span className="font-mono">{f.keyName}</span>
                            <span className="text-[11px] text-slate-400">{f.error}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <div className="flex gap-2 justify-center pt-2">
                    <Link href={`/dashboard/${project.id}/secrets`} className="btn-primary btn-sheen gap-1.5">
                      <ChevronRight className="h-4 w-4" />
                      View Secrets
                    </Link>
                    <Button variant="ghost" onClick={() => { setStep('file'); setFileName(''); setFileContent(''); setParsedSecrets([]); setSelectedKeys(new Set()); setImportResult(null); }}>
                      Import Another
                    </Button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

// Import Shield icon
import { Shield } from 'lucide-react';