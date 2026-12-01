import {
  PROVIDER_PRESETS,
  detectProviderFromKey,
  maskApiKey,
  hasPasscodeLock,
  loadPlainKeys,
  savePlainKeys,
  saveEncryptedKeys,
  unlockEncryptedKeys,
  enablePasscodeLock,
  disablePasscodeLock,
  resetAllVaultData,
  generateKeyId,
  normalizeKeysArray,
  parseImportedJson,
  getPreferences,
  savePreferences,
} from './storage.js';
import { isWebCryptoSupported, encryptPayload, decryptPayload } from './crypto.js';

/* ============================================================
   State
   ============================================================ */

const state = {
  keys: [],
  lockedVault: false,
  unlocked: false,
  passcode: null,
  envFilter: 'production',
  providerFilter: null,
  projectFilter: '',
  sortBy: 'pinned',
  search: '',
  editingId: null,
  draftProvider: 'OpenRouter',
  draftEnv: 'production',
  draftStatus: 'active',
  pinStash: null,
  prefs: getPreferences(),
};

const REVEAL_MS = 10000;
const revealTimers = new Map();

const $ = (id) => document.getElementById(id);

const SESSION_UNLOCKED_KEY = 'zentra_session_unlocked';
const SESSION_PASSCODE_KEY = 'zentra_session_passcode';

const el = {
  screenDashboard: $('screenDashboard'),
  btnSettings: $('btnSettings'),
  btnLockSession: $('btnLockSession'),
  statCount: $('statCount'),
  segIndicator: $('segIndicator'),
  segProd: $('segProd'),
  segDev: $('segDev'),
  searchWrap: $('searchWrap'),
  searchInput: $('searchInput'),
  searchClear: $('searchClear'),
  chipRow: $('chipRow'),
  projectFilter: $('projectFilter'),
  sortSelect: $('sortSelect'),
  vaultCard: $('vaultCard'),
  btnAddKey: $('btnAddKey'),
  drawerOverlay: $('drawerOverlay'),
  drawer: $('drawer'),
  drawerTitle: $('drawerTitle'),
  drawerClose: $('drawerClose'),
  keyForm: $('keyForm'),
  providerChips: $('providerChips'),
  fApiKey: $('fApiKey'),
  detectHint: $('detectHint'),
  detectHintName: $('detectHintName'),
  dupHint: $('dupHint'),
  dupHintText: $('dupHintText'),
  fLabel: $('fLabel'),
  fProject: $('fProject'),
  envFormIndicator: $('envFormIndicator'),
  envFormProd: $('envFormProd'),
  envFormDev: $('envFormDev'),
  fDescription: $('fDescription'),
  fExpiresAt: $('fExpiresAt'),
  statusIndicator: $('statusIndicator'),
  statusActive: $('statusActive'),
  statusInactive: $('statusInactive'),
  btnDeleteKey: $('btnDeleteKey'),
  btnSaveKey: $('btnSaveKey'),
  menuOverlay: $('menuOverlay'),
  menuSheet: $('menuSheet'),
  menuClose: $('menuClose'),
  miExportEnv: $('miExportEnv'),
  miExport: $('miExport'),
  miExportEnc: $('miExportEnc'),
  miImport: $('miImport'),
  miPasscode: $('miPasscode'),
  miPasscodeLabel: $('miPasscodeLabel'),
  miPasscodeHint: $('miPasscodeHint'),
  miChangePasscode: $('miChangePasscode'),
  miAutoLock: $('miAutoLock'),
  miAutoLockLabel: $('miAutoLockLabel'),
  miAutoClearClip: $('miAutoClearClip'),
  miAutoClearLabel: $('miAutoClearLabel'),
  miReset: $('miReset'),
  storageModeLabel: $('storageModeLabel'),
  pinModal: $('pinModal'),
  pinTitle: $('pinTitle'),
  pinDesc: $('pinDesc'),
  pinInput: $('pinInput'),
  pinError: $('pinError'),
  pinOk: $('pinOk'),
  pinCancel: $('pinCancel'),
  confirmModal: $('confirmModal'),
  confirmTitle: $('confirmTitle'),
  confirmDesc: $('confirmDesc'),
  confirmOk: $('confirmOk'),
  confirmCancel: $('confirmCancel'),
  toast: $('toast'),
  toastMsg: $('toastMsg'),
  importFile: $('importFile'),
};

/* ============================================================
   Icons (inline SVG strings)
   ============================================================ */

const ICONS = {
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 7.9-.9"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  kebab: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5.5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="18.5" r="1.7"/></svg>',
  vault: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><circle cx="12" cy="12" r="4"/><path d="M12 8V6.2M12 17.8V16M8 12H6.2M17.8 12H16"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.7 12 17.6 6.2 20.7 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>',
  starFilled: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2.8 14.9 8.7 21.4 9.6 16.7 14.2 17.8 20.7 12 17.6 6.2 20.7 7.3 14.2 2.6 9.6 9.1 8.7 12 2.8"/></svg>',
};

/* ============================================================
   Helpers
   ============================================================ */

let toastTimer = null;
function showToast(message, isError = false) {
  el.toastMsg.textContent = message;
  el.toast.classList.toggle('toast--error', isError);
  el.toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('is-visible'), 2400);
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function downloadFile(filename, text, mime = 'application/json') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function timestampSlug() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through ke fallback */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

async function persistKeys() {
  try {
    if (hasPasscodeLock() && state.passcode) {
      await saveEncryptedKeys(state.keys, state.passcode);
    } else {
      savePlainKeys(state.keys);
    }
  } catch (err) {
    showToast(err.message || 'Gagal menyimpan brankas.', true);
  }
}

/* ============================================================
   Overlays: sheet & modal lifecycle
   ============================================================ */

function openSheet(sheetEl, overlayEl) {
  sheetEl.hidden = false;
  overlayEl.hidden = false;
  requestAnimationFrame(() => {
    overlayEl.classList.add('is-open');
    sheetEl.classList.add('is-open');
  });
}

function closeSheet(sheetEl, overlayEl) {
  overlayEl.classList.remove('is-open');
  sheetEl.classList.remove('is-open');
  sheetEl.classList.add('is-closing');
  setTimeout(() => {
    sheetEl.hidden = true;
    sheetEl.classList.remove('is-closing');
    overlayEl.hidden = true;
  }, 400);
}

function openModal(modalEl) {
  modalEl.hidden = false;
  requestAnimationFrame(() => modalEl.classList.add('is-open'));
}

function closeModal(modalEl) {
  modalEl.classList.remove('is-open');
  setTimeout(() => {
    modalEl.hidden = true;
  }, 260);
}

/* ============================================================
   Rendering: chips + list + stats
   ============================================================ */

function providerChipsData() {
  const counts = new Map();
  for (const key of state.keys) {
    if (key.environment !== state.envFilter) continue;
    counts.set(key.provider, (counts.get(key.provider) || 0) + 1);
  }

  const ordered = [];
  for (const preset of PROVIDER_PRESETS) {
    if (counts.has(preset)) ordered.push(preset);
  }
  for (const name of counts.keys()) {
    if (!ordered.includes(name)) ordered.push(name);
  }
  return ordered.map((name) => ({ name, count: counts.get(name) }));
}

function renderChips() {
  const data = providerChipsData();
  const total = data.reduce((sum, item) => sum + item.count, 0);

  const chips = [{ name: 'Semua', count: total }, ...data];
  el.chipRow.innerHTML = chips
    .map(({ name, count }) => {
      const active =
        name === 'Semua' ? state.providerFilter === null : state.providerFilter === name;
      return `
        <button class="chip${active ? ' is-active' : ''}" data-provider="${escapeHtml(name)}" aria-pressed="${active}">
          ${escapeHtml(name)}
          <span class="chip__count">${count}</span>
        </button>`;
    })
    .join('');
}

function renderProjectOptions() {
  const projects = new Set();
  for (const key of state.keys) {
    if (key.environment !== state.envFilter) continue;
    if (key.project) projects.add(key.project);
  }
  const sorted = [...projects].sort((a, b) => a.localeCompare(b));
  if (state.projectFilter && !projects.has(state.projectFilter)) {
    state.projectFilter = '';
  }
  el.projectFilter.innerHTML = [
    '<option value="">Semua Proyek</option>',
    ...sorted.map(
      (p) =>
        `<option value="${escapeHtml(p)}"${state.projectFilter === p ? ' selected' : ''}>${escapeHtml(p)}</option>`
    ),
  ].join('');
}

function expiryStatus(expiresAt) {
  if (!expiresAt) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const exp = new Date(`${expiresAt}T00:00:00`);
  if (Number.isNaN(exp.getTime())) return null;
  const diffDays = Math.ceil((exp - today) / 86400000);
  if (diffDays < 0) return 'expired';
  if (diffDays <= 14) return 'soon';
  return null;
}

function filteredKeys() {
  const q = state.search.trim().toLowerCase();
  const list = state.keys.filter((key) => {
    if (key.environment !== state.envFilter) return false;
    if (state.providerFilter && key.provider !== state.providerFilter) return false;
    if (state.projectFilter && key.project !== state.projectFilter) return false;
    if (!q) return true;
    return [key.provider, key.label, key.project, key.description]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const byDate = (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
  if (state.sortBy === 'newest') return list.sort(byDate);
  if (state.sortBy === 'name') {
    return list.sort((a, b) => a.provider.localeCompare(b.provider) || a.label.localeCompare(b.label));
  }
  if (state.sortBy === 'active') {
    return list.sort((a, b) => (a.status === b.status ? byDate(a, b) : a.status === 'active' ? -1 : 1));
  }
  // default: 'pinned'
  return list.sort((a, b) => (a.pinned === b.pinned ? byDate(a, b) : a.pinned ? -1 : 1));
}

function emptyStateHtml(filtered) {
  if (filtered) {
    return `
      <div class="empty">
        <span class="empty__icon">${ICONS.search}</span>
        <p class="empty__title">Tidak ada hasil</p>
        <p class="empty__desc">Coba kata kunci lain, ganti filter provider, atau periksa tab environment.</p>
      </div>`;
  }
  return `
    <div class="empty">
      <span class="empty__icon">${ICONS.vault}</span>
      <p class="empty__title">Brankas masih kosong</p>
      <p class="empty__desc">Simpan API key pertama Anda dengan tombol <strong>Simpan API Key Baru</strong> di bawah.</p>
    </div>`;
}

function keyRowHtml(key) {
  const badge =
    key.environment === 'production'
      ? '<span class="env-badge env-badge--prod">PROD</span>'
      : '<span class="env-badge env-badge--dev">DEV</span>';

  const exp = expiryStatus(key.expiresAt);
  const expBadge =
    exp === 'expired'
      ? '<span class="exp-badge exp-badge--danger">Kedaluwarsa</span>'
      : exp === 'soon'
        ? '<span class="exp-badge exp-badge--warn">Segera Rotasi</span>'
        : '';

  const titleLine = key.label
    ? `${escapeHtml(key.provider)} <span style="color:var(--text-muted)">—</span> ${escapeHtml(key.label)}`
    : escapeHtml(key.provider);

  const checkClass = key.status === 'inactive' ? 'status-check is-inactive' : 'status-check';
  const pinClass = key.pinned ? 'key-action key-action--pin is-pinned' : 'key-action key-action--pin';

  return `
    <article class="key-row" data-id="${escapeHtml(key.id)}" tabindex="0" role="button"
      aria-label="Salin API key ${escapeHtml(key.provider)}">
      <div class="key-row__main">
        <div class="key-row__titleline">
          <span class="key-row__title">${titleLine}</span>
          ${badge}
          ${expBadge}
        </div>
        ${key.description ? `<p class="key-row__desc">${escapeHtml(key.description)}</p>` : ''}
        <div class="key-pill-wrap">
          <div class="key-pill"><span>${escapeHtml(maskApiKey(key.apiKey))}</span></div>
        </div>
      </div>
      <div class="key-row__actions">
        <button class="${pinClass}" data-action="pin" aria-label="${key.pinned ? 'Lepas sematan' : 'Sematkan key'}" title="${key.pinned ? 'Lepas favorit' : 'Tandai favorit'}">${key.pinned ? ICONS.starFilled : ICONS.star}</button>
        <button class="key-action key-action--edit" data-action="edit" aria-label="Edit key" title="Edit key">${ICONS.kebab}</button>
        <button class="key-action key-action--lock" data-action="reveal" aria-label="Lihat API key" title="Lihat token asli (10 detik)">${ICONS.lock}</button>
        <span class="${checkClass}" data-action="copy" title="${key.status === 'inactive' ? 'Key nonaktif' : 'Key aktif — klik untuk salin'}">${ICONS.check}</span>
      </div>
    </article>`;
}

function renderList() {
  clearAllReveals();
  const items = filteredKeys();
  el.vaultCard.innerHTML = items.length
    ? items.map(keyRowHtml).join('')
    : emptyStateHtml(Boolean(state.search || state.providerFilter || state.projectFilter));
}

function renderStats() {
  el.statCount.textContent = `${state.keys.length} Keys Tersimpan`;
}

function updateMenuLabels() {
  const encrypted = hasPasscodeLock();
  el.miPasscodeLabel.textContent = encrypted
    ? 'Nonaktifkan Master Passcode'
    : 'Aktifkan Master Passcode';
  el.miPasscodeHint.textContent = encrypted
    ? 'Buka brankas & kembali menyimpan dalam mode terbuka'
    : 'Enkripsi brankas dengan PIN di perangkat ini';
  el.miChangePasscode.classList.toggle('hidden', !encrypted);
  el.storageModeLabel.textContent = encrypted
    ? 'terenkripsi AES-256-GCM'
    : 'mode terbuka (plain JSON)';

  const mins = state.prefs.autoLockMinutes;
  el.miAutoLockLabel.textContent = mins > 0 ? `Auto-Lock Inaktif: ${mins} Menit` : 'Auto-Lock Inaktif: Nonaktif';
  el.miAutoClearLabel.textContent = state.prefs.autoClearClipboard
    ? 'Auto-Clear Clipboard: Aktif'
    : 'Auto-Clear Clipboard: Nonaktif';
}

function renderAll() {
  renderChips();
  renderProjectOptions();
  renderList();
  renderStats();
  updateMenuLabels();
}

/* ============================================================
   Spotlight hover (desktop)
   ============================================================ */

const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (canHover) {
  el.vaultCard.addEventListener('mousemove', (event) => {
    const row = event.target.closest('.key-row');
    if (!row) return;
    const rect = row.getBoundingClientRect();
    row.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
    row.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
  });
}

/* ============================================================
   Mask / Unmask with auto-relock (10s)
   ============================================================ */

function clearAllReveals() {
  for (const timer of revealTimers.values()) clearTimeout(timer);
  revealTimers.clear();
}

function relockKey(keyId) {
  const timer = revealTimers.get(keyId);
  if (timer) clearTimeout(timer);
  revealTimers.delete(keyId);

  const row = el.vaultCard.querySelector(`.key-row[data-id="${CSS.escape(keyId)}"]`);
  if (!row) return;
  const key = state.keys.find((k) => k.id === keyId);
  if (!key) return;

  const pill = row.querySelector('.key-pill');
  row.classList.remove('is-revealed');
  row.querySelector('.key-action--lock')?.classList.remove('is-open');
  row.querySelector('.key-action--lock')?.setAttribute('aria-label', 'Lihat API key');
  row.querySelector('.key-timer')?.remove();

  pill.classList.add('key-pill--blur');
  pill.querySelector('span').textContent = maskApiKey(key.apiKey);
  setTimeout(() => pill.classList.remove('key-pill--blur'), 320);
}

function revealKey(keyId) {
  if (revealTimers.has(keyId)) {
    relockKey(keyId);
    return;
  }

  const row = el.vaultCard.querySelector(`.key-row[data-id="${CSS.escape(keyId)}"]`);
  const key = state.keys.find((k) => k.id === keyId);
  if (!row || !key) return;

  const pill = row.querySelector('.key-pill');
  pill.classList.add('key-pill--blur');
  pill.querySelector('span').textContent = key.apiKey;
  requestAnimationFrame(() => pill.classList.remove('key-pill--blur'));

  row.classList.add('is-revealed');
  const lockBtn = row.querySelector('.key-action--lock');
  lockBtn.classList.add('is-open');
  lockBtn.setAttribute('aria-label', 'Sembunyikan API key');

  const timerBar = document.createElement('div');
  timerBar.className = 'key-timer';
  timerBar.innerHTML = '<div class="key-timer__fill"></div>';
  row.querySelector('.key-pill-wrap').appendChild(timerBar);

  revealTimers.set(
    keyId,
    setTimeout(() => relockKey(keyId), REVEAL_MS)
  );
}

/* ============================================================
   Copy interaction
   ============================================================ */

let clipboardClearTimer = null;
function scheduleClipboardClear() {
  clearTimeout(clipboardClearTimer);
  if (!state.prefs.autoClearClipboard) return;
  clipboardClearTimer = setTimeout(() => {
    if (navigator.clipboard && window.isSecureContext && document.hasFocus()) {
      navigator.clipboard.writeText('').catch(() => {});
    }
  }, 30000);
}

async function copyKeyFromRow(row) {
  const key = state.keys.find((k) => k.id === row.dataset.id);
  if (!key) return;

  const ok = await copyText(key.apiKey);
  if (!ok) {
    showToast('Gagal menyalin — coba lagi.', true);
    return;
  }

  scheduleClipboardClear();

  const check = row.querySelector('[data-action="copy"]');
  check.classList.remove('pop');
  void check.offsetWidth;
  check.classList.add('pop');

  showToast(`API Key ${key.provider} berhasil disalin`);
}

async function togglePinKey(keyId) {
  const key = state.keys.find((k) => k.id === keyId);
  if (!key) return;
  key.pinned = !key.pinned;
  await persistKeys();
  renderList();
  showToast(key.pinned ? `${key.provider} ditandai favorit` : `${key.provider} dilepas dari favorit`);
}

/* ============================================================
   Navigation: session lock
   ============================================================ */

function lockSession(redirectTo = './index.html') {
  clearAllReveals();
  clearTimeout(autoLockTimer);
  state.unlocked = false;
  state.passcode = null;
  sessionStorage.removeItem(SESSION_PASSCODE_KEY);
  sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
  window.location.href = redirectTo;
}

let autoLockTimer = null;
function resetAutoLockTimer() {
  clearTimeout(autoLockTimer);
  const mins = state.prefs.autoLockMinutes;
  if (!state.lockedVault || !state.unlocked || !mins || mins <= 0) return;
  autoLockTimer = setTimeout(() => {
    lockSession('./login.html');
  }, mins * 60 * 1000);
}

/* ============================================================
   Segmented controls
   ============================================================ */

function bindSegmented(btnA, btnB, indicator, onChange) {
  const apply = (isB) => {
    indicator.style.transform = isB ? 'translateX(100%)' : 'translateX(0)';
    btnA.classList.toggle('is-active', !isB);
    btnB.classList.toggle('is-active', isB);
    btnA.setAttribute('aria-selected', String(!isB));
    btnB.setAttribute('aria-selected', String(isB));
    if (onChange) onChange(isB);
  };
  btnA.addEventListener('click', () => apply(false));
  btnB.addEventListener('click', () => apply(true));
  return { apply };
}

const envSegmented = bindSegmented(
  el.segProd,
  el.segDev,
  el.segIndicator,
  (isDev) => {
    state.envFilter = isDev ? 'development' : 'production';
    state.providerFilter = null;
    state.projectFilter = '';
    renderChips();
    renderProjectOptions();
    renderList();
  }
);

const envFormSegmented = bindSegmented(
  el.envFormProd,
  el.envFormDev,
  el.envFormIndicator,
  (isDev) => {
    state.draftEnv = isDev ? 'development' : 'production';
  }
);

const statusSegmented = bindSegmented(
  el.statusActive,
  el.statusInactive,
  el.statusIndicator,
  (isInactive) => {
    state.draftStatus = isInactive ? 'inactive' : 'active';
  }
);

/* ============================================================
   Add / Edit drawer
   ============================================================ */

function renderProviderChips() {
  const names = [...PROVIDER_PRESETS];
  if (state.draftProvider && !names.includes(state.draftProvider)) {
    names.unshift(state.draftProvider);
  }
  el.providerChips.innerHTML = names.map(
    (name) => `
      <button type="button" class="chip${state.draftProvider === name ? ' is-active' : ''}"
        data-preset="${escapeHtml(name)}" aria-pressed="${state.draftProvider === name}">
        ${escapeHtml(name)}
      </button>`
  ).join('');
}

function openDrawer(keyId = null) {
  state.editingId = keyId;
  const key = keyId ? state.keys.find((k) => k.id === keyId) : null;

  el.drawerTitle.textContent = key ? 'Edit API Key' : 'Simpan API Key Baru';
  el.btnSaveKey.textContent = key ? 'Perbarui Key' : 'Simpan Key';
  el.btnDeleteKey.classList.toggle('hidden', !key);

  state.draftProvider = key ? key.provider : detectProviderFromKey('') || 'OpenRouter';
  state.draftEnv = key ? key.environment : 'production';
  state.draftStatus = key ? key.status : 'active';

  renderProviderChips();
  envFormSegmented.apply(state.draftEnv === 'development');
  statusSegmented.apply(state.draftStatus === 'inactive');

  el.fApiKey.value = key ? key.apiKey : '';
  el.fLabel.value = key ? key.label : '';
  el.fProject.value = key ? key.project : '';
  el.fDescription.value = key ? key.description : '';
  el.fExpiresAt.value = key ? key.expiresAt || '' : '';
  updateDetectHint(el.fApiKey.value);
  updateDupHint(el.fApiKey.value);

  clearAllReveals();
  openSheet(el.drawer, el.drawerOverlay);
  setTimeout(() => (key ? el.fLabel.focus() : el.fApiKey.focus()), 420);
}

function closeDrawer() {
  closeSheet(el.drawer, el.drawerOverlay);
}

function updateDetectHint(value) {
  const detected = detectProviderFromKey(value);
  const isVisible = Boolean(detected);
  el.detectHint.classList.toggle('is-visible', isVisible);
  if (detected) {
    el.detectHintName.textContent = detected;
    // Visual feedback: highlight the matching preset chip
    el.providerChips.querySelectorAll('.chip').forEach((chip) => {
      const preset = chip.dataset.preset;
      const match = preset === detected;
      chip.classList.toggle('is-active', match);
      chip.setAttribute('aria-pressed', String(match));
      // Dim non-matching chips slightly
      chip.style.opacity = match ? '1' : '0.5';
    });
    // Set the draft provider so the form reflects the detection
    state.draftProvider = detected;
  } else {
    // When no detection, reset chip states to user selection
    el.providerChips.querySelectorAll('.chip').forEach((chip) => {
      const preset = chip.dataset.preset;
      const wasActive = state.draftProvider === preset;
      chip.classList.toggle('is-active', wasActive);
      chip.setAttribute('aria-pressed', String(wasActive));
      chip.style.opacity = '1';
    });
  }
}

function updateDupHint(value) {
  const clean = (value || '').trim().replace(/\s+/g, '');
  if (!clean) {
    el.dupHint.classList.remove('is-visible');
    return;
  }
  const dup = state.keys.find((k) => k.id !== state.editingId && k.apiKey === clean);
  if (dup) {
    el.dupHintText.textContent = `Token ini sudah tersimpan di: ${dup.provider} — ${dup.label}`;
    el.dupHint.classList.add('is-visible');
  } else {
    el.dupHint.classList.remove('is-visible');
  }
}

async function submitKeyForm(event) {
  event.preventDefault();

  const apiKey = el.fApiKey.value.trim().replace(/\s+/g, '');
  if (!apiKey) {
    showToast('API Key tidak boleh kosong.', true);
    el.fApiKey.focus();
    return;
  }

  const payload = {
    provider: state.draftProvider || detectProviderFromKey(apiKey) || 'Custom',
    label: el.fLabel.value.trim() || 'API Key',
    project: el.fProject.value.trim() || 'DEFAULT',
    environment: state.draftEnv,
    apiKey,
    description: el.fDescription.value.trim(),
    expiresAt: el.fExpiresAt.value || '',
    status: state.draftStatus,
  };

  if (state.editingId) {
    const index = state.keys.findIndex((k) => k.id === state.editingId);
    if (index !== -1) state.keys[index] = { ...state.keys[index], ...payload };
    showToast(`API Key ${payload.provider} diperbarui`);
  } else {
    state.keys.unshift({
      id: generateKeyId(),
      createdAt: new Date().toISOString(),
      ...payload,
    });
    showToast(`API Key ${payload.provider} tersimpan`);
  }

  await persistKeys();
  closeDrawer();
  renderAll();

  // Auto-focus back to add button for continued workflow
  setTimeout(() => el.btnAddKey.focus(), 300);
}

/* ============================================================
   Vault menu: export / import / passcode / reset
   ============================================================ */

async function exportEnvToClipboard() {
  const activeKeys = state.keys.filter(
    (k) =>
      k.environment === state.envFilter &&
      k.status === 'active' &&
      (!state.projectFilter || k.project === state.projectFilter)
  );
  if (!activeKeys.length) {
    showToast('Tidak ada key aktif di filter saat ini.', true);
    return;
  }

  const usedNames = new Set();
  const lines = [
    `# Zentra Vault .env (${state.envFilter}${state.projectFilter ? ` • ${state.projectFilter}` : ''})`,
  ];

  for (const key of activeKeys) {
    const base = `${key.provider}_${key.label || 'API'}`
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
    let varName = `${base}_KEY`;
    let suffix = 2;
    while (usedNames.has(varName)) {
      varName = `${base}_KEY_${suffix}`;
      suffix += 1;
    }
    usedNames.add(varName);
    lines.push(`${varName}=${key.apiKey}`);
  }

  const ok = await copyText(lines.join('\n'));
  if (!ok) {
    showToast('Gagal menyalin format .env.', true);
    return;
  }
  scheduleClipboardClear();
  showToast(`Format .env (${activeKeys.length} key) disalin`);
}

function exportPlain() {
  const payload = {
    app: 'zentra-vault',
    version: 1,
    exportedAt: new Date().toISOString(),
    keys: state.keys,
  };
  downloadFile(`zentra-vault-backup-${timestampSlug()}.json`, JSON.stringify(payload, null, 2));
  showToast(`${state.keys.length} key diekspor ke JSON`);
}

async function importJsonText(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    showToast('File JSON tidak valid.', true);
    return;
  }

  if (parsed && typeof parsed === 'object' && parsed.ciphertext) {
    if (!isWebCryptoSupported()) {
      showToast('Browser tidak mendukung dekripsi ini.', true);
      return;
    }
    openPin('import-enc', { envelope: parsed });
    return;
  }

  try {
    const list = parseImportedJson(text);
    await finishImport(list);
  } catch (err) {
    showToast(err.message || 'Impor gagal.', true);
  }
}

async function finishImport(list) {
  let added = 0;
  let skipped = 0;
  const existingIds = new Set(state.keys.map((k) => k.id));
  const existingValues = new Set(state.keys.map((k) => k.apiKey));

  for (const item of list) {
    if (existingIds.has(item.id) || existingValues.has(item.apiKey)) {
      skipped += 1;
      continue;
    }
    state.keys.push(item);
    added += 1;
  }

  await persistKeys();
  renderAll();
  showToast(
    skipped
      ? `${added} key diimpor, ${skipped} duplikat dilewati`
      : `${added} key berhasil diimpor`
  );
}

/* ============================================================
   PIN modal (modes: unlock / set / set-confirm / export / import-enc / disable)
   ============================================================ */

let pinCtx = null;

function openPin(mode, extras = {}) {
  const configs = {
    unlock: {
      title: 'Buka Brankas',
      desc: 'Masukkan Master Passcode untuk mendekripsi brankas di perangkat ini.',
      cta: 'Buka Brankas',
    },
    set: {
      title: 'Buat Master Passcode',
      desc: 'Minimal 4 karakter. Brankas akan dienkripsi AES-256-GCM di perangkat ini.',
      cta: 'Lanjut',
    },
    'set-confirm': {
      title: 'Konfirmasi Passcode',
      desc: 'Ketik ulang passcode yang sama untuk memastikan.',
      cta: 'Aktifkan Enkripsi',
    },
    export: {
      title: 'Ekspor Terenkripsi',
      desc: 'Cadangan akan dienkripsi dengan passcode ini. Jangan sampai lupa!',
      cta: 'Enkripsi & Unduh',
    },
    'import-enc': {
      title: 'Impor Terenkripsi',
      desc: 'Masukkan passcode dari file cadangan terenkripsi untuk membukanya.',
      cta: 'Dekripsi & Impor',
    },
    disable: {
      title: 'Nonaktifkan Passcode',
      desc: 'Masukkan passcode saat ini. Brankas akan kembali disimpan tanpa enkripsi.',
      cta: 'Nonaktifkan',
    },
    'change-old': {
      title: 'Ubah Master Passcode',
      desc: 'Masukkan Master Passcode saat ini untuk verifikasi.',
      cta: 'Verifikasi',
    },
    'change-new': {
      title: 'Passcode Baru',
      desc: 'Masukkan Master Passcode baru (minimal 4 karakter).',
      cta: 'Lanjut',
    },
    'change-confirm': {
      title: 'Konfirmasi Passcode Baru',
      desc: 'Ketik ulang passcode baru yang sama untuk memastikan.',
      cta: 'Simpan Passcode',
    },
  };

  const config = configs[mode] || configs.unlock;
  pinCtx = { mode, ...extras };

  el.pinTitle.textContent = config.title;
  el.pinDesc.textContent = config.desc;
  el.pinOk.textContent = config.cta;
  el.pinInput.value = '';
  el.pinError.classList.remove('is-visible');
  openModal(el.pinModal);
  setTimeout(() => el.pinInput.focus(), 280);
}

function closePin() {
  pinCtx = null;
  closeModal(el.pinModal);
}

function pinError(message) {
  el.pinError.textContent = message;
  el.pinError.classList.remove('is-visible');
  void el.pinError.offsetWidth;
  el.pinError.classList.add('is-visible');
  el.pinInput.select();
}

async function handlePinSubmit() {
  if (!pinCtx) return;
  const value = el.pinInput.value;
  const ctx = pinCtx;

  try {
    if (ctx.mode === 'unlock') {
      const keys = await unlockEncryptedKeys(value);
      state.keys = keys;
      state.passcode = value;
      state.unlocked = true;
      sessionStorage.setItem(SESSION_PASSCODE_KEY, value);
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
      closePin();
      renderProviderChips();
      renderAll();
      if (ctx.afterUnlock) ctx.afterUnlock();
      showToast('Brankas terbuka. Selamat datang kembali!');
      return;
    }

    if (ctx.mode === 'set') {
      if (value.length < 4) {
        pinError('Passcode minimal 4 karakter.');
        return;
      }
      state.pinStash = value;
      closePin();
      openPin('set-confirm');
      return;
    }

    if (ctx.mode === 'set-confirm') {
      if (value !== state.pinStash) {
        pinError('Passcode tidak sama. Coba lagi.');
        return;
      }
      await enablePasscodeLock(state.keys, value);
      state.passcode = value;
      state.lockedVault = true;
      sessionStorage.setItem(SESSION_PASSCODE_KEY, value);
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
      resetAutoLockTimer();
      closePin();
      updateMenuLabels();
      showToast('Master Passcode aktif — brankas terenkripsi');
      return;
    }

    if (ctx.mode === 'export') {
      const envelope = await encryptPayload(state.keys, value);
      const payload = {
        app: 'zentra-vault',
        version: 1,
        encrypted: true,
        exportedAt: new Date().toISOString(),
        ...envelope,
      };
      downloadFile(
        `zentra-vault-encrypted-${timestampSlug()}.vault.json`,
        JSON.stringify(payload, null, 2)
      );
      closePin();
      showToast('Cadangan terenkripsi diunduh');
      return;
    }

    if (ctx.mode === 'import-enc') {
      const decrypted = await decryptPayload(ctx.envelope, value);
      const list = normalizeKeysArray(decrypted);
      if (!list.length) {
        pinError('Tidak ada key valid di dalam file ini.');
        return;
      }
      closePin();
      await finishImport(list);
      return;
    }

    if (ctx.mode === 'disable') {
      const keys = await unlockEncryptedKeys(value);
      state.keys = keys;
      state.passcode = null;
      disablePasscodeLock(keys);
      state.lockedVault = false;
      sessionStorage.removeItem(SESSION_PASSCODE_KEY);
      clearTimeout(autoLockTimer);
      closePin();
      updateMenuLabels();
      showToast('Enkripsi dinonaktifkan — brankas mode terbuka');
      return;
    }

    if (ctx.mode === 'change-old') {
      const keys = await unlockEncryptedKeys(value);
      state.keys = keys;
      closePin();
      openPin('change-new');
      return;
    }

    if (ctx.mode === 'change-new') {
      if (value.length < 4) {
        pinError('Passcode baru minimal 4 karakter.');
        return;
      }
      state.pinStash = value;
      closePin();
      openPin('change-confirm');
      return;
    }

    if (ctx.mode === 'change-confirm') {
      if (value !== state.pinStash) {
        pinError('Passcode tidak sama. Coba lagi.');
        return;
      }
      await enablePasscodeLock(state.keys, value);
      state.passcode = value;
      state.pinStash = null;
      sessionStorage.setItem(SESSION_PASSCODE_KEY, value);
      closePin();
      showToast('Master Passcode berhasil diperbarui');
      return;
    }
  } catch (err) {
    pinError(
      ctx.mode === 'unlock' || ctx.mode === 'disable' || ctx.mode === 'import-enc' || ctx.mode === 'change-old'
        ? 'Passcode salah atau file tidak valid.'
        : err.message || 'Terjadi kesalahan.'
    );
  }
}

/* ============================================================
   Confirm modal
   ============================================================ */

let confirmResolver = null;

function confirmDialog({ title, desc, cta = 'Ya, Lanjutkan' }) {
  el.confirmTitle.textContent = title;
  el.confirmDesc.textContent = desc;
  el.confirmOk.textContent = cta;
  openModal(el.confirmModal);
  return new Promise((resolve) => {
    confirmResolver = resolve;
  });
}

function settleConfirm(result) {
  if (confirmResolver) {
    confirmResolver(result);
    confirmResolver = null;
  }
  closeModal(el.confirmModal);
}

/* ============================================================
   Event wiring
   ============================================================ */

/* Dashboard top bar */
el.btnLockSession.addEventListener('click', () => lockSession('./index.html'));

el.btnSettings.addEventListener('click', () => {
  clearAllReveals();
  openSheet(el.menuSheet, el.menuOverlay);
});

/* Segmented & search & chips */
el.searchInput.addEventListener('input', () => {
  state.search = el.searchInput.value;
  el.searchWrap.classList.toggle('has-value', Boolean(state.search));
  renderList();
});

el.searchClear.addEventListener('click', () => {
  el.searchInput.value = '';
  state.search = '';
  el.searchWrap.classList.remove('has-value');
  renderList();
  el.searchInput.focus();
});

el.chipRow.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  const name = chip.dataset.provider;
  state.providerFilter =
    name === 'Semua' ? null : state.providerFilter === name ? null : name;
  renderChips();
  renderList();
});

el.projectFilter.addEventListener('change', () => {
  state.projectFilter = el.projectFilter.value;
  renderList();
});

el.sortSelect.addEventListener('change', () => {
  state.sortBy = el.sortSelect.value;
  renderList();
});

/* Key list interactions */
el.vaultCard.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  const row = event.target.closest('.key-row');
  if (!row) return;

  if (actionEl) {
    const action = actionEl.dataset.action;
    if (action === 'pin') togglePinKey(row.dataset.id);
    else if (action === 'reveal') revealKey(row.dataset.id);
    else if (action === 'edit') openDrawer(row.dataset.id);
    else if (action === 'copy') copyKeyFromRow(row);
    return;
  }

  copyKeyFromRow(row);
});

el.vaultCard.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  const row = event.target.closest('.key-row');
  if (row && event.target === row) {
    event.preventDefault();
    copyKeyFromRow(row);
  }
});

/* Sticky bar */
el.btnAddKey.addEventListener('click', () => openDrawer(null));

/* Drawer */
el.drawerClose.addEventListener('click', closeDrawer);
el.drawerOverlay.addEventListener('click', closeDrawer);
el.keyForm.addEventListener('submit', submitKeyForm);

el.providerChips.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  state.draftProvider = chip.dataset.preset;
  el.detectHint.classList.remove('is-visible');
  el.providerChips.querySelectorAll('.chip').forEach((node) => {
    const active = node === chip;
    node.classList.toggle('is-active', active);
    node.setAttribute('aria-pressed', String(active));
  });
});

['input', 'paste'].forEach((type) =>
  el.fApiKey.addEventListener(type, () => {
    updateDetectHint(el.fApiKey.value);
    updateDupHint(el.fApiKey.value);
  })
);

el.btnDeleteKey.addEventListener('click', async () => {
  const key = state.keys.find((k) => k.id === state.editingId);
  if (!key) return;
  closeDrawer();
  const ok = await confirmDialog({
    title: 'Hapus API Key?',
    desc: `Key ${key.provider} — ${key.label} akan dihapus permanen dari brankas.`,
    cta: 'Ya, Hapus',
  });
  if (!ok) return;
  state.keys = state.keys.filter((k) => k.id !== key.id);
  await persistKeys();
  renderAll();
  showToast('API Key dihapus');
});

/* Menu sheet */
el.menuClose.addEventListener('click', () => closeSheet(el.menuSheet, el.menuOverlay));
el.menuOverlay.addEventListener('click', () => closeSheet(el.menuSheet, el.menuOverlay));

el.miExportEnv.addEventListener('click', () => {
  closeSheet(el.menuSheet, el.menuOverlay);
  exportEnvToClipboard();
});

el.miExport.addEventListener('click', () => {
  closeSheet(el.menuSheet, el.menuOverlay);
  exportPlain();
});

el.miExportEnc.addEventListener('click', () => {
  if (!isWebCryptoSupported()) {
    showToast('Browser ini tidak mendukung enkripsi Web Crypto.', true);
    return;
  }
  if (!state.keys.length) {
    showToast('Brankas masih kosong.', true);
    return;
  }
  closeSheet(el.menuSheet, el.menuOverlay);
  openPin('export');
});

el.miImport.addEventListener('click', () => {
  closeSheet(el.menuSheet, el.menuOverlay);
  el.importFile.click();
});

el.importFile.addEventListener('change', async () => {
  const file = el.importFile.files && el.importFile.files[0];
  el.importFile.value = '';
  if (!file) return;
  importJsonText(await file.text());
});

el.miPasscode.addEventListener('click', () => {
  if (!isWebCryptoSupported()) {
    showToast('Aktif via localhost/HTTPS — Web Crypto dibutuhkan.', true);
    return;
  }
  closeSheet(el.menuSheet, el.menuOverlay);
  openPin(hasPasscodeLock() ? 'disable' : 'set');
});

el.miChangePasscode.addEventListener('click', () => {
  if (!hasPasscodeLock()) return;
  closeSheet(el.menuSheet, el.menuOverlay);
  openPin('change-old');
});

el.miAutoLock.addEventListener('click', () => {
  const options = [5, 15, 1, 0];
  const nextIdx = (options.indexOf(state.prefs.autoLockMinutes) + 1) % options.length;
  state.prefs = savePreferences({ autoLockMinutes: options[nextIdx] });
  updateMenuLabels();
  resetAutoLockTimer();
  const mins = state.prefs.autoLockMinutes;
  showToast(mins > 0 ? `Auto-lock diatur ke ${mins} menit` : 'Auto-lock dinonaktifkan');
});

el.miAutoClearClip.addEventListener('click', () => {
  state.prefs = savePreferences({ autoClearClipboard: !state.prefs.autoClearClipboard });
  updateMenuLabels();
  showToast(
    state.prefs.autoClearClipboard
      ? 'Auto-clear clipboard aktif (30 detik)'
      : 'Auto-clear clipboard nonaktif'
  );
});

el.miReset.addEventListener('click', async () => {
  closeSheet(el.menuSheet, el.menuOverlay);
  const ok = await confirmDialog({
    title: 'Reset Brankas?',
    desc: 'Semua API key dan pengaturan passcode akan dihapus, lalu diganti data contoh.',
    cta: 'Ya, Reset',
  });
  if (!ok) return;
  resetAllVaultData();
  state.keys = loadPlainKeys();
  state.passcode = null;
  state.lockedVault = false;
  sessionStorage.removeItem(SESSION_PASSCODE_KEY);
  state.providerFilter = null;
  state.search = '';
  el.searchInput.value = '';
  envSegmented.apply(false);
  renderAll();
  showToast('Brankas direset ke data contoh');
});

/* PIN modal */
el.pinOk.addEventListener('click', handlePinSubmit);
el.pinCancel.addEventListener('click', closePin);
el.pinModal.querySelector('[data-close-pin]').addEventListener('click', closePin);
el.pinInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') handlePinSubmit();
});

/* Confirm modal */
el.confirmOk.addEventListener('click', () => settleConfirm(true));
el.confirmCancel.addEventListener('click', () => settleConfirm(false));
el.confirmModal.querySelector('[data-close-confirm]').addEventListener('click', () => settleConfirm(false));

/* Global escape */
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (!el.confirmModal.hidden) settleConfirm(false);
  else if (!el.pinModal.hidden) closePin();
  else if (!el.drawer.hidden) closeDrawer();
  else if (!el.menuSheet.hidden) closeSheet(el.menuSheet, el.menuOverlay);
});

/* ============================================================
   Init
   ============================================================ */

async function init() {
  state.lockedVault = hasPasscodeLock();
  if (state.lockedVault) {
    const sessionPasscode = sessionStorage.getItem(SESSION_PASSCODE_KEY);
    if (!sessionPasscode) {
      window.location.replace('./login.html');
      return;
    }
    try {
      state.keys = await unlockEncryptedKeys(sessionPasscode);
      state.passcode = sessionPasscode;
      state.unlocked = true;
    } catch {
      sessionStorage.removeItem(SESSION_PASSCODE_KEY);
      sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
      window.location.replace('./login.html');
      return;
    }
  } else {
    state.keys = loadPlainKeys();
    state.unlocked = true;
  }

  renderProviderChips();
  renderAll();
  resetAutoLockTimer();

  let lastActivityTick = 0;
  const onActivity = () => {
    const now = Date.now();
    if (now - lastActivityTick < 3000) return;
    lastActivityTick = now;
    resetAutoLockTimer();
  };
  ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((evt) =>
    window.addEventListener(evt, onActivity, { passive: true })
  );

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

init();
