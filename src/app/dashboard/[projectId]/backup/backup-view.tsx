'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  X,
  Download,
  Upload,
  Shield,
  Loader2,
  AlertTriangle,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { createBackup, restoreBackup } from '@/actions/backup';
import type { Environment } from '@/db/schema';

const ENV_LABELS: Record<Environment, string> = {
  development: 'Development',
  staging: 'Staging',
  production: 'Production',
};

function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

interface BackupViewProps {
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

export default function BackupView({ project, initialLogs }: BackupViewProps) {
  const [activeTab, setActiveTab] = useState<'export' | 'import'>('export');
  const [visible, setVisible] = useState(false);

  // Export state
  const [exportPassphrase, setExportPassphrase] = useState('');
  const [exportPassphraseConfirm, setExportPassphraseConfirm] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ label: string; percent: number } | null>(null);
  const [exportResult, setExportResult] = useState<{ filename: string; content: string } | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Import state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importPassphrase, setImportPassphrase] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ secretsRestored: number } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Stats
  const [stats, setStats] = useState({ lastBackup: null as Date | null, size: 0, secretsCount: 0 });

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, []);

  // Simulate stats - in real app would come from server
  useEffect(() => {
    setStats({
      lastBackup: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      size: 18 * 1024,
      secretsCount: 12,
    });
  }, []);

  async function handleExport(e: React.FormEvent) {
    e.preventDefault();
    if (exportPassphrase !== exportPassphraseConfirm) {
      setExportError('Passphrase tidak cocok.');
      return;
    }
    if (exportPassphrase.length < 12) {
      setExportError('Passphrase minimal 12 karakter.');
      return;
    }

    setExporting(true);
    setExportError(null);
    setExportProgress({ label: 'Preparing backup...', percent: 0 });

    try {
      // Simulate progress
      const progressSteps = [
        { label: 'Fetching secrets...', percent: 20 },
        { label: 'Encrypting data...', percent: 50 },
        { label: 'Finalizing...', percent: 80 },
      ];

      for (const step of progressSteps) {
        setExportProgress(step);
        await new Promise(r => setTimeout(r, 300));
      }

      const res = await createBackup({
        projectId: project.id,
        passphrase: exportPassphrase,
      });

      setExportProgress({ label: 'Complete', percent: 100 });

      if (res.error) {
        setExportError(res.error);
      } else if (res.data) {
        setExportResult(res.data);
        setExportPassphrase('');
        setExportPassphraseConfirm('');
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to create backup.');
    } finally {
      setExporting(false);
      setTimeout(() => setExportProgress(null), 1000);
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importFile) {
      setImportError('Pilih file backup terlebih dahulu.');
      return;
    }
    if (importPassphrase.length < 12) {
      setImportError('Passphrase minimal 12 karakter.');
      return;
    }

    setImporting(true);
    setImportError(null);

    try {
      const fileContent = await importFile.text();
      const res = await restoreBackup({
        projectId: project.id,
        passphrase: importPassphrase,
        backupData: fileContent,
      });

      if (res.error) {
        setImportError(res.error);
      } else if (res.data) {
        setImportResult(res.data);
        setImportFile(null);
        setImportPassphrase('');
      }
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to restore backup.');
    } finally {
      setImporting(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files[0]) {
      setImportFile(e.target.files[0]);
      setImportError(null);
    }
  }

  function downloadBackup() {
    if (!exportResult) return;
    const blob = new Blob([exportResult.content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportResult.filename;
    a.click();
    URL.revokeObjectURL(url);
    setExportResult(null);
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
            <p className="text-[11px] uppercase tracking-wider text-slate-400">vault-web / Backup</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">Encrypted backup</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-400">Export everything as one encrypted file, or restore it into a fresh vault.</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-1" role="tablist" aria-label="Backup sections">
          <Button
            variant={activeTab === 'export' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('export')}
            role="tab"
            aria-selected={activeTab === 'export'}
          >
            <Download className="h-4 w-4" /> Create backup
          </Button>
          <Button
            variant={activeTab === 'import' ? 'default' : 'ghost'}
            className="tab"
            onClick={() => setActiveTab('import')}
            role="tab"
            aria-selected={activeTab === 'import'}
          >
            <Upload className="h-4 w-4" /> Restore
          </Button>
        </div>

        {activeTab === 'export' && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Create backup</h2>
                </div>
                <form onSubmit={handleExport} className="px-4 py-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="backup-pass" className="label">Passphrase</label>
                      <Input
                        id="backup-pass"
                        type="password"
                        className="field"
                        placeholder="At least 12 characters"
                        value={exportPassphrase}
                        onChange={(e) => setExportPassphrase(e.target.value)}
                        required
                        disabled={exporting}
                        autoComplete="new-password"
                      />
                    </div>
                    <div>
                      <label htmlFor="backup-pass2" className="label">Confirm passphrase</label>
                      <Input
                        id="backup-pass2"
                        type="password"
                        className="field"
                        placeholder="Repeat it"
                        value={exportPassphraseConfirm}
                        onChange={(e) => setExportPassphraseConfirm(e.target.value)}
                        required
                        disabled={exporting}
                        autoComplete="new-password"
                      />
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-400">AES-256-GCM. We cannot recover this file for you.</p>
                    <Button type="submit" disabled={exporting} className="btn-primary btn-sheen gap-1.5">
                      {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Download className="h-4 w-4" /> Export vault</>}
                    </Button>
                  </div>

                  {exportError && (
                    <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
                      {exportError}
                    </div>
                  )}

                  {exportProgress && (
                    <div id="backup-progress" className="mt-4 animate-slide-up">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span>{exportProgress.label}</span>
                        <span className="font-mono text-slate-300">{exportProgress.percent}%</span>
                      </div>
                      <div className="meter mt-2">
                        <div className="meter-fill" style={{ width: `${exportProgress.percent}%` }}></div>
                      </div>
                    </div>
                  )}

                  {exportResult && (
                    <p id="backup-done" className="banner banner-ok mt-4 animate-slide-up">
                      Backup ready: <span className="font-mono">{exportResult.filename}</span>
                      <Button variant="ghost" size="sm" onClick={downloadBackup} className="ml-3 gap-1.5">
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </Button>
                    </p>
                  )}
                </form>
              </section>
            </div>

            <aside className="space-y-4">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">This vault</h2>
                </div>
                <dl className="divide-y divide-white/[0.06] text-sm">
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-slate-400">Last backup</dt>
                    <dd className="text-slate-200">{stats.lastBackup ? formatDate(stats.lastBackup) : 'Never'}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-slate-400">Size</dt>
                    <dd className="font-mono text-slate-200">{(stats.size / 1024).toFixed(0)} KB</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-slate-400">Secrets</dt>
                    <dd className="text-slate-200">{stats.secretsCount}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-slate-400">Includes</dt>
                    <dd className="text-slate-200">projects, secrets, audit, tokens</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <dt className="text-slate-400">Stored</dt>
                    <dd className="text-slate-200">on your device only</dd>
                  </div>
                </dl>
              </section>

              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Notes</h2>
                </div>
                <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Passphrase is everything</span>Lose it, and the backup is useless. We cannot help recover it.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Includes audit history</span>Full trail restored with the data.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Tokens regenerated</span>API tokens get new secrets on restore for security.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-slate-200">Empty project only</span>Restore refuses to overwrite existing secrets.</li>
                </ul>
              </section>
            </aside>
          </div>
        )}

        {activeTab === 'import' && (
          <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="min-w-0">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Restore from backup</h2>
                </div>
                <form onSubmit={handleImport} className="px-4 py-4">
                  <div className="border-y border-dashed border-white/15 px-4 py-6 text-center">
                    <input
                      type="file"
                      accept=".enc"
                      onChange={handleFileChange}
                      className="hidden"
                      id="backup-file"
                      disabled={importing}
                    />
                    <label htmlFor="backup-file" className="cursor-pointer">
                      <Upload className="mx-auto h-5 w-5 text-[#8CB5F8]" />
                      <p className="mt-2 text-sm text-slate-200">Drop a .enc backup</p>
                      <p className="mt-1 text-[11px] text-slate-400">Restores into an empty project only.</p>
                    </label>
                    {importFile && (
                      <p className="mt-2 font-mono text-xs text-slate-300">{importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)</p>
                    )}
                  </div>

                  <div className="mt-3">
                    <label htmlFor="restore-pass" className="label">Passphrase</label>
                    <Input
                      id="restore-pass"
                      type="password"
                      className="field"
                      placeholder="The passphrase used at export"
                      value={importPassphrase}
                      onChange={(e) => setImportPassphrase(e.target.value)}
                      required
                      disabled={importing}
                      autoComplete="current-password"
                    />
                  </div>

                  {importError && (
                    <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300 animate-slide-up" role="alert">
                      {importError}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-end">
                    <Button type="submit" disabled={importing || !importFile} className="btn-primary btn-sheen gap-1.5">
                      {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Upload className="h-4 w-4" /> Restore</>}
                    </Button>
                  </div>

                  {importResult && (
                    <div className="banner banner-ok mt-4 animate-slide-up">
                      <CheckCircle className="h-5 w-5 text-emerald-400" />
                      <span className="text-sm text-emerald-300">
                        Restored {importResult.secretsRestored} secrets into project.
                      </span>
                    </div>
                  )}
                </form>
              </section>
            </div>

            <aside className="space-y-4">
              <section className="panel overflow-hidden animate-slide-up">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3">
                  <h2 className="text-sm font-semibold">Warnings</h2>
                </div>
                <ul className="divide-y divide-white/[0.06] text-[11px] leading-relaxed text-slate-400">
                  <li className="px-4 py-3"><span className="block text-sm text-rose-200">Destructive</span>Only works on empty projects. Existing data is not merged.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-rose-200">Tokens reset</span>API tokens in backup are regenerated with new secrets.</li>
                  <li className="px-4 py-3"><span className="block text-sm text-rose-200">Members not restored</span>Team membership must be re-invited after restore.</li>
                </ul>
              </section>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}