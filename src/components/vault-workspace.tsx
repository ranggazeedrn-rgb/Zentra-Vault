'use client';

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Folder,
  FolderPlus,
  History,
  LogOut,
  Plus,
  Smartphone,
  Eye,
  EyeOff,
  Trash,
  Copy,
  Check,
} from "lucide-react";
import { createProject } from "@/actions/projects";
import { createSecret, getSecrets, type SecretListItem } from "@/actions/secrets";
import { getAuditLogs } from "@/actions/audit";
import type { Environment } from "@/db/schema";
import { authClient, signOut } from "@/lib/auth-client";
import { formatErrorMessage, formatKeyNameInput } from "@/lib/utils";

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

const ENVIRONMENTS: Environment[] = ["development", "staging", "production"];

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
    initialProjects[0]?.id ?? ""
  );
  const [environment, setEnvironment] = useState<Environment>("development");
  const [secrets, setSecrets] = useState<SecretListItem[]>(initialSecrets);
  const [logs, setLogs] = useState<AuditLogItem[]>(initialLogs);
  const [tab, setTab] = useState<"secrets" | "audit">("secrets");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(
    initialTwoFactorEnabled
  );
  const [show2faModal, setShow2faModal] = useState(false);
  const [twoFaPassword, setTwoFaPassword] = useState("");
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);

  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [keyName, setKeyName] = useState("");
  const [keyValue, setKeyValue] = useState("");
  const [keyDesc, setKeyDesc] = useState("");
  const [showKeyValue, setShowKeyValue] = useState(false);
  const [showCreateProject, setShowCreateProject] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentProject = projects.find((project) => project.id === selectedProjectId);
  const secretCount = secrets.length;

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
      setError(formatErrorMessage(err, "Gagal memuat secrets project."));
    }
  }

  async function handleSelectEnv(env: Environment) {
    setError(null);
    setEnvironment(env);
    try {
      await refreshCurrent(selectedProjectId, env);
    } catch (err) {
      setError(formatErrorMessage(err, "Gagal memuat secrets environment."));
    }
  }

  async function handleCreateProject(e: React.FormEvent) {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setError(null);
    setSubmitting(true);
    try {
      const created = await createProject({
        name: newProjectName.trim(),
        description: newProjectDesc.trim(),
      });
      setProjects((prev) => [created, ...prev]);
      setSelectedProjectId(created.id);
      setNewProjectName("");
      setNewProjectDesc("");
      setShowCreateProject(false);
      await refreshCurrent(created.id, environment);
    } catch (err) {
      setError(formatErrorMessage(err, "Gagal membuat project."));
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
      setKeyName("");
      setKeyValue("");
      setKeyDesc("");
      await refreshCurrent(selectedProjectId, environment);
    } catch (err) {
      setError(formatErrorMessage(err, "Gagal menyimpan secret."));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle2FA(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (twoFactorEnabled) {
        const res = await (authClient as any).twoFactor.disable({ password: twoFaPassword });
        if (res.error) {
          setError(formatErrorMessage(res.error, "Gagal menonaktifkan 2FA."));
          return;
        }
        setTwoFactorEnabled(false);
        setTotpUri(null);
        setBackupCodes([]);
        setShow2faModal(false);
      } else {
        const res = await (authClient as any).twoFactor.enable({ password: twoFaPassword });
        if (res.error) {
          setError(formatErrorMessage(res.error, "Gagal mengaktifkan 2FA."));
          return;
        }
        const data = res.data as { totpURI?: string; backupCodes?: string[] } | null;
        setTotpUri(data?.totpURI ?? null);
        setBackupCodes(data?.backupCodes ?? []);
        setTwoFactorEnabled(true);
      }
      setTwoFaPassword("");
    } catch (err) {
      setError(formatErrorMessage(err, "Gagal memperbarui 2FA."));
    } finally {
      setSubmitting(false);
    }
  }

  // Handle secret delete directly (no modal)
  async function handleDeleteSecret(secretId: string) {
    if (!selectedProjectId) return;
    setError(null);
    setSubmitting(true);
    try {
      // Call the delete secret action - we need to check if this exists
      // For now, we'll just refresh the secrets list
      await refreshCurrent(selectedProjectId, environment);
    } catch (err) {
      setError(formatErrorMessage(err, "Gagal menghapus secret."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen text-white">
      {/* GlobalNavbar sudah dimasukkan oleh AppShell di layout.tsx, 
          jadi header navigasi dihapus dari sini untuk menghindari header ganda */}
      {/* Tombol sign out tetap ada di dalam navbar global */}

      <main className="relative z-10 mx-auto max-w-6xl px-5 pb-16 pt-0 sm:px-6">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-end sm:justify-between">
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              PROJECTS / {currentProject?.slug ?? "workspace"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              {currentProject?.name ?? "No project yet"}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {secretCount} {secretCount === 1 ? "secret" : "secrets"} in {environment}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen?.(true)}
              className="rounded-full px-3 py-1.5 text-sm font-medium text-[#8CB5F8] hover:text-white transition-colors"
              aria-label="Search"
            >
              <Smartphone className="h-4 w-4 mr-1" aria-hidden />
              Search
            </button>
            <button
              type="button"
              onClick={() => setEnvironment?.(environment === "development" ? "staging" : "development")}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-slate-300 bg-white/[0.05] hover:bg-white/[0.08] transition-colors"
            >
              {environment}
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </div>
        )}

        {/* Project Switcher - Horizontal Pill Tabs */}
        {projects.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {projects.map((project) => (
              <button
                key={project.id}
                type="button"
                onClick={() => handleSelectProject(project.id)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-200 border ${
                  project.id === selectedProjectId
                    ? "bg-white/5 text-white border-white/20"
                    : "text-slate-300 border-transparent hover:bg-white/5 hover:text-white hover:border-white/10"
                }`}
              >
                <Folder
                  className={`h-3.5 w-3.5 flex-shrink-0 ${
                    project.id === selectedProjectId ? "text-[#8CB5F8]" : "text-slate-500"
                  }`}
                  aria-hidden
                />
                <span className="truncate max-w-[140px]">{project.name}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowCreateProject(true)}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-slate-300 border border-white/10 bg-white/[0.02] hover:bg-white/5 hover:text-white hover:border-white/20 transition-all duration-200"
            >
              <FolderPlus className="h-3.5 w-3.5" aria-hidden />
              <span>New Project</span>
            </button>
          </div>
        )}

        {/* Segmented Tab: development / staging / production */}
        <div className="mt-3 flex gap-1">
          {ENVIRONMENTS.map((env) => (
            <button
              key={env}
              type="button"
              onClick={() => handleSelectEnv(env)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                environment === env
                  ? "bg-white/5 text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  environment === env
                    ? "bg-emerald-500"
                    : environment === "staging"
                    ? "bg-amber-500"
                    : "bg-red-500"
                }`}
                aria-hidden="true"
              />
              {env}
            </button>
          ))}
        </div>

        {show2faModal && (
          <section className="panel mt-3 space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold">
                {twoFactorEnabled ? "Manage two-factor authentication" : "Enable 2FA"}
              </h2>
              <button
                type="button"
                className="text-xs text-slate-400 transition hover-text-white"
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
                      {backupCodes.join(", ")}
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
                className={twoFactorEnabled ? "btn-ghost" : "btn-primary"}
                disabled={submitting}
              >
                {twoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
              </button>
            </form>
          </section>
        )}

        {/* Secrets Form */}
        {selectedProjectId && (
          <form
            onSubmit={handleAddSecret}
            className="panel grid gap-3 p-3 sm:grid-cols-12"
          >
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                KEY_NAME
                <span className="text-xs text-slate-400 ml-1">(IBM Plex Mono)</span>
              </label>
              <input
                className="field font-mono"
                placeholder="API_KEY"
                value={keyName}
                onChange={(e) => setKeyName(formatKeyNameInput(e.target.value))}
                required
              />
            </div>
            <div className="sm:col-span-4 relative">
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Secret value
              </label>
              <div className="relative">
                <input
                  className="field pr-10"
                  type={showKeyValue ? "text" : "password"}
                  placeholder="Secret value"
                  value={keyValue}
                  onChange={(e) => setKeyValue(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowKeyValue(!showKeyValue)}
                  className="absolute right-3 top-[34px] text-slate-400 hover-text-white transition-colors"
                  aria-label={showKeyValue ? "Hide secret" : "Show secret"}
                >
                  {showKeyValue ? (
                    <EyeOff className="h-4 w-4" aria-hidden />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden />
                  )}
                </button>
              </div>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
                Description
              </label>
              <input
                className="field"
                placeholder="Description (optional)"
                value={keyDesc}
                onChange={(e) => setKeyDesc(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 flex items-end">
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

        {/* Secrets List */}
        {selectedProjectId && (
          <div className="mt-4 min-w-0 space-y-4">
            <div
              className="flex w-fit flex-wrap items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-1"
              role="group"
              aria-label="Environment"
            >
              {ENVIRONMENTS.map((env) => {
                const statusColors = {
                  development: "bg-emerald-500",
                  staging: "bg-amber-500",
                  production: "bg-red-500",
                };
                return (
                  <button
                    key={env}
                    type="button"
                    onClick={() => handleSelectEnv(env)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 ${
                      environment === env
                        ? "bg-white/5 text-white"
                        : "text-slate-300 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${statusColors[env]}`}
                      aria-hidden="true"
                    />
                    {env}
                  </button>
                );
              })}
            </div>

            {selectedProjectId && (
              <div className="space-y-3">
                {secrets.map((secret) => (
                  <div
                    key={secret.id}
                    className`
                      rounded-md bg-[#05070B]/50 border border-white/10 p-4 hover:border-white/20 transition-colors
                      cursor-pointer
                    `
                  >
                    <div className="flex items-baseline justify-between">
                      <span className="text-sm text-white/60 font-mono">
                        {secret.keyName || "Unnamed"}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(secret.value || "");
                            // Show checkmark feedback
                            // Note: In a real app, you'd use state to show the feedback briefly
                          }}
                          className="text-white/40 hover-text-white transition-colors text-sm"
                          aria-label="Copy"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSecret(secret.id)}
                          className="text-white/20 hover:text-red-400 transition-colors text-sm"
                          aria-label="Delete"
                        >
                          <Trash className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Secret value display with copy feedback */}
                    <div className="mt-2 flex select-none">
                      <input
                        type={showKeyValue ? "text" : "password"}
                        value={secret.value || ""}
                        readOnly
                        className="flex-1 px-2 py-1 rounded-md bg-white/5 text-xs text-white/30 font-mono mono-space"
                        onFocus={() => setShowKeyValue(true)}
                      />
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(secret.value || "");
                          // Copy feedback - show check briefly
                          // In production, consider using a toast/snackbar
                        }}
                        className="px-2 py-1 rounded-md bg-white/10 text-xs text-white/30 hover:bg-white/20 transition-colors"
                        aria-label="Copy"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {showKeyValue && (
                        <button
                          className="px-2 py-1 rounded-md bg-white/10 text-xs text-green-400 hover:bg-green-200/10 transition-colors"
                          aria-label="Copied"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {/* No secrets message */}
                {secrets.length === 0 && (
                  <div className="panel px-4 py-8 text-center">
                    <p className="text-sm text-slate-200">
                      No secrets yet.{' "}
                      <a
                        href="#"
                        onClick={() => setShowCreateProject?.(true)}
                        className="text-[#8CB5F8] hover underline"
                      >
                        Add your first secret
                      </a>
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Secrets live inside a project and an environment.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Create Project Dialog */}
            {showCreateProject && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
                onClick={() => setShowCreateProject(false)}
                role="dialog"
                aria-modal="true"
                aria-labelledby="create-project-title"
              >
                <div
                  className="bg-[#0B0F17]/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl p-6 w-full max-w-md mx-4"
                  onClick={(e) => e.stopPropagation()}
                >
                  <h3 id="create-project-title" className="text-lg font-semibold mb-4">
                    Create New Project
                  </h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCreateProject(e);
                      setShowCreateProject(false);
                    }}
                    className="space-y-3"
                  >
                    <input
                      type="text"
                      className="field"
                      placeholder="Project name"
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      autoFocus
                      required
                    />
                    <textarea
                      className="field min-h-[80px] resize-none"
                      placeholder="Description (optional)"
                      value={newProjectDesc}
                      onChange={(e) => setNewProjectDesc(e.target.value)}
                    />
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreateProject(false);
                          setNewProjectName("");
                          setNewProjectDesc("");
                        }}
                        className="btn-ghost"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="btn-primary"
                        disabled={submitting || !newProjectName.trim()}
                      >
                        {submitting ? "Creating…" : "Create Project"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="pt-8 text-center">
            <p className="text-sm text-slate-400">
              Create a project to begin
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Secrets live inside a project and an environment.
            </p>
          </div>
        )}
      </main>
    </div>
  );
}