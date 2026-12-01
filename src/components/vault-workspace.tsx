'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FolderPlus, History, LogOut, Plus, Smartphone } from 'lucide-react';
import { createProject } from '@/actions/projects';
import { createSecret, getSecrets, type SecretListItem } from '@/actions/secrets';
import { getAuditLogs } from '@/actions/audit';
import type { Environment } from '@/db/schema';
import { authClient, signOut } from '@/lib/auth-client';
import { formatErrorMessage, formatKeyNameInput } from '@/lib/utils';
import { SecretList } from '@/components/secret-list';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
}

interface AuditLogItem {
  id: string;
  action: string;
  secretKeyName: string | null;
  environment: Environment | null;
  metadata: string | null;
  createdAt: Date;
  projectName: string | null;
}

interface VaultWorkspaceProps {
  userEmail: string;
  initialTwoFactorEnabled: boolean;
  initialProjects: ProjectItem[];
  initialSecrets: SecretListItem[];
  initialLogs: AuditLogItem[];
}

const ENVIRONMENTS: Environment[] = ['development', 'staging', 'production'];

export function VaultWorkspace({
  userEmail,
  initialTwoFactorEnabled,
  initialProjects,
  initialSecrets,
  initialLogs,
}: VaultWorkspaceProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<ProjectItem[]>(initialProjects);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    initialProjects[0]?.id ?? ''
  );
  const [environment, setEnvironment] = useState<Environment>('development');
  const [secrets, setSecrets] = useState<SecretListItem[]>(initialSecrets);
  const [logs, setLogs] = useState<AuditLogItem[]>(initialLogs);
  const [tab, setTab] = useState<'secrets' | 'audit'>('secrets');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(initialTwoFactorEnabled);
  const [show2faModal, setShow2faModal] = useState(false);
  const [twoFaPassword, setTwoFaPassword] = useState('');
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  const [newProjectName, setNewProjectName] = useState('');
  const [keyName, setKeyName] = useState('');
  const [keyValue, setKeyValue] = useState('');
  const [keyDesc, setKeyDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refreshCurrent(projectId = selectedProjectId, env = environment) {
    if (!projectId) {
      setSecrets([]);
      return;
    }
    const [nextSecrets, nextLogs] = await Promise.all([
      getSecrets(projectId, env),
      getAuditLogs(50),
    ]);
    setSecrets(nextSecrets);
    setLogs(nextLogs);
  }

  async function handleSelectProject(projectId: string) {
    setError(null);
    setSelectedProjectId(projectId);
    try {
      await refreshCurrent(projectId, environment);
    } catch (err) {
      setError(formatErrorMessage(err, 'Gagal memuat secrets project.'));
    }
  }

  async function handleSelectEnv(env: Environment) {
    setError(null);
    setEnvironment(env);
    try {
      await refreshCurrent(selectedProjectId, env);
    } catch (err) {
      setError(formatErrorMessage(err, 'Gagal memuat secrets environment.'));
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const created = await createProject({ name: newProjectName.trim(), description: "" });
      setProjects((prev) => [created, ...prev]);
      setSelectedProjectId(created.id);
      setNewProjectName('');
      await refreshCurrent(created.id, environment);
    } catch (err) {
      setError(formatErrorMessage(err, 'Gagal membuat project.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSecret(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setError(null);
    setSubmitting(true);
    try {
      await createSecret({
        projectId: selectedProjectId,
        environment,
        keyName: keyName.trim().toUpperCase(),
        value: keyValue,
        description: keyDesc.trim(),
      });
      setKeyName('');
      setKeyValue('');
      setKeyDesc('');
      await refreshCurrent(selectedProjectId, environment);
    } catch (err) {
      setError(formatErrorMessage(err, 'Gagal menyimpan secret.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    router.push('/login');
  }

  async function handleToggle2FA(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (twoFactorEnabled) {
        const res = await authClient.twoFactor.disable({ password: twoFaPassword });
        if (res.error) {
          setError(formatErrorMessage(res.error, 'Gagal menonaktifkan 2FA.'));
          return;
        }
        setTwoFactorEnabled(false);
        setTotpUri(null);
        setBackupCodes([]);
        setShow2faModal(false);
      } else {
        const res = await authClient.twoFactor.enable({ password: twoFaPassword });
        if (res.error) {
          setError(formatErrorMessage(res.error, 'Gagal mengaktifkan 2FA.'));
          return;
        }
        const data = res.data as { totpURI?: string; backupCodes?: string[] } | null;
        setTotpUri(data?.totpURI ?? null);
        setBackupCodes(data?.backupCodes ?? []);
        setTwoFactorEnabled(true);
      }
      setTwoFaPassword('');
    } catch (err) {
      setError(formatErrorMessage(err, 'Gagal memperbarui 2FA.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#0D1017] p-5">
        <div className="flex items-center gap-3">
          <img
            src="/logo/symbol.svg"
            alt="Zentra Vault"
            width="40"
            height="40"
            className="flex-shrink-0"
          />
          <div>
            <h1 className="text-lg font-bold tracking-tight">Zentra Vault</h1>
            <p className="text-xs text-slate-400">
              Envelope AES-256-GCM • {userEmail}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={tab === 'secrets' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => setTab('secrets')}
          >
            Secrets
          </Button>
          <Button
            variant={tab === 'audit' ? 'default' : 'secondary'}
            size="sm"
            onClick={() => {
              setTab('audit');
              setError(null);
              getAuditLogs(50)
                .then(setLogs)
                .catch((err) =>
                  setError(formatErrorMessage(err, 'Gagal memuat audit logs.'))
                );
            }}
          >
            <History className="h-3.5 w-3.5" />
            Audit Logs
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShow2faModal((v) => !v)}
          >
            <Smartphone className="h-3.5 w-3.5" />
            {twoFactorEnabled ? '2FA Aktif' : 'Aktifkan 2FA'}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleSignOut}>
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </Button>
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {show2faModal && (
        <section className="space-y-3 rounded-2xl border border-blue-500/30 bg-[#0D1017] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              {twoFactorEnabled ? 'Kelola Two-Factor Authentication (2FA)' : 'Aktifkan 2FA TOTP'}
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setShow2faModal(false)}>
              Tutup
            </Button>
          </div>
          {totpUri && (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#111520] p-3 text-xs">
              <p className="text-slate-300">
                Salin URI TOTP ini ke aplikasi authenticator Anda (Google Authenticator / Authy):
              </p>
              <code className="block break-all font-mono text-[11px] text-blue-300">
                {totpUri}
              </code>
              {backupCodes.length > 0 && (
                <p className="text-slate-400">
                  Backup codes: <span className="font-mono text-slate-200">{backupCodes.join(', ')}</span>
                </p>
              )}
            </div>
          )}
          <form onSubmit={handleToggle2FA} className="flex flex-wrap gap-2">
            <Input
              type="password"
              placeholder="Konfirmasi password akun Anda"
              value={twoFaPassword}
              onChange={(e) => setTwoFaPassword(e.target.value)}
              className="max-w-xs"
              required
            />
            <Button
              type="submit"
              variant={twoFactorEnabled ? 'destructive' : 'default'}
              size="sm"
              disabled={submitting}
            >
              {twoFactorEnabled ? 'Nonaktifkan 2FA' : 'Aktifkan 2FA'}
            </Button>
          </form>
        </section>
      )}

      {tab === 'secrets' ? (
        <div className="space-y-6">
          {/* Project Switcher & Create Project */}
          <section className="grid gap-4 rounded-2xl border border-white/10 bg-[#0D1017] p-5 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Project Aktif
              </label>
              <select
                className="h-10 w-full rounded-xl border border-white/10 bg-[#111520] px-3 text-sm text-white focus:border-[#4C87FF] focus:outline-none"
                value={selectedProjectId}
                onChange={(e) => handleSelectProject(e.target.value)}
              >
                {projects.length === 0 ? (
                  <option value="">Belum ada project</option>
                ) : (
                  projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <form onSubmit={handleCreateProject} className="space-y-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Buat Project Baru
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="Misal: Web App A"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
                <Button type="submit" variant="secondary" disabled={submitting}>
                  <FolderPlus className="h-4 w-4" />
                  Buat
                </Button>
              </div>
            </form>
          </section>

          {/* Environment Tabs */}
          <div className="flex gap-2 rounded-2xl border border-white/10 bg-[#0D1017] p-1.5">
            {ENVIRONMENTS.map((env) => (
              <button
                key={env}
                type="button"
                onClick={() => handleSelectEnv(env)}
                className={`flex-1 rounded-xl py-2 text-xs font-semibold capitalize transition cursor-pointer ${
                  environment === env
                    ? 'bg-gradient-to-r from-[#4374E0] to-[#8CB5F8] text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {env}
              </button>
            ))}
          </div>

          {/* Add Secret Form */}
          {selectedProjectId && (
            <form
              onSubmit={handleAddSecret}
              className="grid gap-3 rounded-2xl border border-white/10 bg-[#0D1017] p-5 sm:grid-cols-12"
            >
              <div className="sm:col-span-3">
                <Input
                  placeholder="KEY_NAME (e.g. OPENAI_API_KEY)"
                  value={keyName}
                  onChange={(e) => setKeyName(formatKeyNameInput(e.target.value))}
                  required
                />
              </div>
              <div className="sm:col-span-4">
                <Input
                  type="password"
                  placeholder="Nilai secret / API key"
                  value={keyValue}
                  onChange={(e) => setKeyValue(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-3">
                <Input
                  placeholder="Deskripsi (opsional)"
                  value={keyDesc}
                  onChange={(e) => setKeyDesc(e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" className="w-full" disabled={submitting}>
                  <Plus className="h-4 w-4" />
                  Simpan
                </Button>
              </div>
            </form>
          )}

          {/* Secret List */}
          {selectedProjectId && (
            <SecretList
              projectId={selectedProjectId}
              environment={environment}
              secrets={secrets}
              onRefresh={() => refreshCurrent(selectedProjectId, environment)}
            />
          )}
        </div>
      ) : (
        /* Audit Logs */
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0D1017]">
          <div className="border-b border-white/8 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-white">
              Audit Logs Aktivitas Sensitif
            </h2>
          </div>
          {logs.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-500">
              Belum ada aktivitas tercatat.
            </p>
          ) : (
            <ul className="divide-y divide-white/6">
              {logs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <Badge variant={log.action === 'DELETE_SECRET' ? 'danger' : 'default'}>
                      {log.action}
                    </Badge>
                    <span className="font-mono text-slate-200">
                      {log.secretKeyName || log.projectName || '—'}
                    </span>
                    {log.environment && (
                      <span className="text-slate-500">({log.environment})</span>
                    )}
                  </div>
                  <span className="text-slate-500">
                    {new Date(log.createdAt).toLocaleString('id-ID')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
