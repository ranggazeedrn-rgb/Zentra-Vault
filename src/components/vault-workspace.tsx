'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Folder, FolderPlus, History, LogOut, Plus, Smartphone } from 'lucide-react';
import { createProject } from '@/actions/projects';
import { createSecret, getSecrets, type SecretListItem } from '@/actions/secrets';
import { getAuditLogs } from '@/actions/audit';
import type { Environment } from '@/db/schema';
import { authClient, signOut } from '@/lib/auth-client';
import { formatErrorMessage, formatKeyNameInput } from '@/lib/utils';
import { SecretList } from '@/components/secret-list';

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

  const currentProject = projects.find((project) => project.id === selectedProjectId);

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
        const res = await (authClient as any).twoFactor.disable({ password: twoFaPassword });
        if (res.error) {
          setError(formatErrorMessage(res.error, 'Gagal menonaktifkan 2FA.'));
          return;
        }
        setTwoFactorEnabled(false);
        setTotpUri(null);
        setBackupCodes([]);
        setShow2faModal(false);
      } else {
        const res = await (authClient as any).twoFactor.enable({ password: twoFaPassword });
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
    <div className="min-h-screen text-white">
      <header className="fixed inset-x-0 top-4 z-40 flex justify-center px-4">
        <nav className="nav-pill flex h-12 w-full max-w-6xl items-center justify-between gap-3 rounded-full pl-4 pr-1.5">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo/symbol.svg"
              alt=""
              width="24"
              height="24"
              className="flex-shrink-0"
            />
            <span className="text-sm font-semibold tracking-tight">Zentra Vault</span>
          </Link>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTab('secrets')}
              className={`tab ${tab === 'secrets' ? 'is-active' : ''}`}
            >
              Secrets
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('audit');
                setError(null);
                getAuditLogs(50)
                  .then(setLogs)
                  .catch((err) =>
                    setError(formatErrorMessage(err, 'Gagal memuat audit logs.'))
                  );
              }}
              className={`tab ${tab === 'audit' ? 'is-active' : ''}`}
            >
              Audit
            </button>
            <button
              type="button"
              onClick={() => setShow2faModal((value) => !value)}
              className="ml-1 hidden items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-white/5 sm:inline-flex"
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden />
              {twoFactorEnabled ? '2FA on' : '2FA off'}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="icon-btn"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[11px] font-semibold text-slate-200"
              title={userEmail}
            >
              {userEmail.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </nav>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-28 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              Projects / {currentProject?.slug ?? 'workspace'}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {currentProject?.name ?? 'No project yet'}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {secrets.length} {secrets.length === 1 ? 'secret' : 'secrets'} in{' '}
              {environment}.
            </p>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {show2faModal && (
          <section className="panel mt-4 space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">
                {twoFactorEnabled ? 'Manage two-factor authentication' : 'Enable 2FA'}
              </h2>
              <button
                type="button"
                className="text-xs text-slate-400 transition hover:text-white"
                onClick={() => setShow2faModal(false)}
              >
                Close
              </button>
            </div>

            {totpUri && (
              <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                <p className="text-slate-300">
                  Add this TOTP URI to your authenticator app (Google
                  Authenticator / Authy):
                </p>
                <code className="block break-all font-mono text-[11px] text-[#8CB5F8]">
                  {totpUri}
                </code>
                {backupCodes.length > 0 && (
                  <p className="text-slate-400">
                    Backup codes:{' '}
                    <span className="font-mono text-slate-200">
                      {backupCodes.join(', ')}
                    </span>
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleToggle2FA} className="flex flex-wrap gap-2">
              <input
                type="password"
                placeholder="Confirm your account password"
                value={twoFaPassword}
                onChange={(e) => setTwoFaPassword(e.target.value)}
                className="field max-w-xs"
                required
              />
              <button
                type="submit"
                className={twoFactorEnabled ? 'btn-ghost' : 'btn-primary'}
                disabled={submitting}
              >
                {twoFactorEnabled ? 'Disable 2FA' : 'Enable 2FA'}
              </button>
            </form>
          </section>
        )}

        {tab === 'secrets' ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="panel h-fit p-2">
              <p className="px-2 pt-1 text-[11px] uppercase tracking-wider text-slate-400">
                Projects
              </p>
              <nav className="mt-2 space-y-0.5">
                {projects.length === 0 && (
                  <p className="px-2.5 py-2 text-sm text-slate-400">No projects yet</p>
                )}
                {projects.map((project) => {
                  const active = project.id === selectedProjectId;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => handleSelectProject(project.id)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                        active
                          ? 'bg-white/[0.06] text-white'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      <Folder
                        className={`h-4 w-4 flex-shrink-0 ${
                          active ? 'text-[#8CB5F8]' : 'text-slate-500'
                        }`}
                        aria-hidden
                      />
                      <span className="truncate">{project.name}</span>
                    </button>
                  );
                })}
              </nav>

              <form
                onSubmit={handleCreateProject}
                className="mt-3 space-y-2 border-t border-white/[0.07] pt-3"
              >
                <input
                  className="field"
                  placeholder="New project name"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn-ghost w-full"
                  disabled={submitting}
                >
                  <FolderPlus className="h-4 w-4" aria-hidden />
                  Create project
                </button>
              </form>
            </aside>

            <div className="min-w-0 space-y-4">
              <div
                className="flex w-fit flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1"
                role="group"
                aria-label="Environment"
              >
                {ENVIRONMENTS.map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => handleSelectEnv(env)}
                    className={`env-tab ${environment === env ? 'is-active' : ''}`}
                  >
                    {env}
                  </button>
                ))}
              </div>

              {selectedProjectId && (
                <form
                  onSubmit={handleAddSecret}
                  className="panel grid gap-3 p-3 sm:grid-cols-12"
                >
                  <div className="sm:col-span-3">
                    <input
                      className="field font-mono"
                      placeholder="KEY_NAME"
                      value={keyName}
                      onChange={(e) => setKeyName(formatKeyNameInput(e.target.value))}
                      required
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <input
                      className="field"
                      type="password"
                      placeholder="Secret value"
                      value={keyValue}
                      onChange={(e) => setKeyValue(e.target.value)}
                      required
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <input
                      className="field"
                      placeholder="Description (optional)"
                      value={keyDesc}
                      onChange={(e) => setKeyDesc(e.target.value)}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="btn-primary w-full"
                      disabled={submitting}
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                      Save
                    </button>
                  </div>
                </form>
              )}

              {selectedProjectId ? (
                <SecretList
                  projectId={selectedProjectId}
                  environment={environment}
                  secrets={secrets}
                  onRefresh={() => refreshCurrent(selectedProjectId, environment)}
                />
              ) : (
                <div className="panel px-4 py-10 text-center">
                  <p className="text-sm text-slate-200">Create a project to begin</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Secrets live inside a project and an environment.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <section className="panel mt-6 overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <History className="h-4 w-4 text-slate-400" aria-hidden />
                Audit log
              </h2>
              <span className="text-xs text-slate-400">{logs.length} entries</span>
            </div>

            {logs.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate-400">
                No activity recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {logs.map((log) => (
                  <li
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          log.action === 'DELETE_SECRET'
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-[#8CB5F8]/15 text-[#8CB5F8]'
                        }`}
                      >
                        {log.action}
                      </span>
                      <span className="truncate font-mono text-[11px] text-slate-300">
                        {log.secretKeyName || log.projectName || '—'}
                      </span>
                      {log.environment && (
                        <span className="text-[11px] text-slate-400">
                          ({log.environment})
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">
                      {new Date(log.createdAt).toLocaleString('id-ID')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
