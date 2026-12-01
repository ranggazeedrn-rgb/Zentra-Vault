import { encryptPayload, decryptPayload, isWebCryptoSupported } from './crypto.js';

const STORAGE_PLAIN_KEY = 'zentra_vault_keys_v1';
const STORAGE_ENC_KEY = 'zentra_vault_encrypted_v1';
const STORAGE_META_KEY = 'zentra_vault_meta_v1';
const STORAGE_PREFS_KEY = 'zentra_vault_prefs_v1';

export const PROVIDER_PRESETS = [
  'OpenRouter',
  'Google Gemini',
  'OpenAI',
  'Groq',
  'Firebase',
  'Anthropic',
  'Custom',
];

export const SAMPLE_KEYS = [
  {
    id: 'key_01',
    provider: 'OpenRouter',
    label: 'UKK 2026 Main Backend',
    project: 'UKK-2026-ENHANCE',
    environment: 'production',
    apiKey: 'sk-or-v1-94f82c10a7b3d5e6f123456789abcdef89a2',
    description: 'Model LLM routing & chat completion utama untuk produksi.',
    status: 'active',
    createdAt: '2026-11-28T03:30:00Z',
  },
  {
    id: 'key_02',
    provider: 'Google Gemini',
    label: 'Gemini 2.5 Flash Assistant',
    project: 'ZENTRA-AI-CORE',
    environment: 'production',
    apiKey: 'AIzaSyD9mK4xLp2Qw8Rt5Yv7Zn1Bc6Df3x9Q',
    description: 'Analisis dokumen multimodal & ringkasan otomatis.',
    status: 'active',
    createdAt: '2026-11-27T14:15:00Z',
  },
  {
    id: 'key_03',
    provider: 'OpenAI',
    label: 'Embeddings & Search Index',
    project: 'KNOWLEDGE-VAULT',
    environment: 'production',
    apiKey: 'sk-proj-7a9b2c4d6e8f0a1b3c5d7e9f1a2b3c4d5e6f4k9p',
    description: 'Vektorisasi semantik untuk pencarian basis pengetahuan.',
    status: 'active',
    createdAt: '2026-11-26T09:45:00Z',
  },
  {
    id: 'key_04',
    provider: 'Groq',
    label: 'Llama Ultra-Low Latency',
    project: 'REALTIME-VOICE-BOT',
    environment: 'development',
    apiKey: 'gsk_8f2a9c4b1d7e6f0a3c5b8d2e9f1a4c7b2m8x',
    description: 'Inferensi cepat untuk pengujian prototipe asisten suara.',
    status: 'active',
    createdAt: '2026-11-25T18:20:00Z',
  },
  {
    id: 'key_05',
    provider: 'Firebase',
    label: 'Auth & Client Web Config',
    project: 'UKK-2026-SANDBOX',
    environment: 'development',
    apiKey: 'AIzaSyB4nM8pQr2St6Uv9Wx1Yz3Ab5Cd7e2F',
    description: 'Kunci konfigurasi Firebase Authentication untuk staging.',
    status: 'active',
    createdAt: '2026-11-24T11:05:00Z',
  },
];

export function generateKeyId() {
  const rand = Math.random().toString(36).slice(2, 7);
  return `key_${Date.now().toString(36)}_${rand}`;
}

export function detectProviderFromKey(rawKey) {
  const value = (rawKey || '').trim();
  if (!value) return null;

  if (value.startsWith('sk-or-')) return 'OpenRouter';
  if (value.startsWith('AIza')) return 'Google Gemini';
  if (value.startsWith('sk-ant-')) return 'Anthropic';
  if (value.startsWith('sk-proj-') || value.startsWith('sk-')) return 'OpenAI';
  if (value.startsWith('gsk_')) return 'Groq';
  return null;
}

export function maskApiKey(apiKey) {
  const raw = String(apiKey || '').trim();
  if (!raw) return '••••••••••••';
  if (raw.length <= 10) {
    return `${raw.slice(0, 2)}••••••${raw.slice(-2)}`;
  }

  let prefixLen = 7;
  if (raw.startsWith('sk-or-v1-')) prefixLen = 9;
  else if (raw.startsWith('sk-proj-')) prefixLen = 8;
  else if (raw.startsWith('AIzaSy')) prefixLen = 7;
  else if (raw.startsWith('gsk_')) prefixLen = 6;

  const prefix = raw.slice(0, Math.min(prefixLen, raw.length - 5));
  const suffix = raw.slice(-4);
  return `${prefix}••••••••••••${suffix}`;
}

export function hasPasscodeLock() {
  return Boolean(localStorage.getItem(STORAGE_ENC_KEY));
}

export function getVaultMeta() {
  try {
    const raw = localStorage.getItem(STORAGE_META_KEY);
    if (!raw) return { seeded: false, encrypted: hasPasscodeLock() };
    const parsed = JSON.parse(raw);
    return {
      seeded: Boolean(parsed.seeded),
      encrypted: hasPasscodeLock(),
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return { seeded: false, encrypted: hasPasscodeLock() };
  }
}

function saveMeta(patch) {
  const current = getVaultMeta();
  const next = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_META_KEY, JSON.stringify(next));
}

export function loadPlainKeys() {
  const raw = localStorage.getItem(STORAGE_PLAIN_KEY);
  if (!raw) {
    const meta = getVaultMeta();
    if (!meta.seeded) {
      savePlainKeys(SAMPLE_KEYS);
      saveMeta({ seeded: true });
      return [...SAMPLE_KEYS];
    }
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? normalizeKeysArray(parsed) : [];
  } catch {
    return [];
  }
}

export function savePlainKeys(keys) {
  const clean = normalizeKeysArray(keys);
  localStorage.setItem(STORAGE_PLAIN_KEY, JSON.stringify(clean));
  saveMeta({ seeded: true, encrypted: false });
}

export async function unlockEncryptedKeys(passcode) {
  const raw = localStorage.getItem(STORAGE_ENC_KEY);
  if (!raw) {
    throw new Error('Brankas belum memiliki Master Passcode.');
  }
  const envelope = JSON.parse(raw);
  const decrypted = await decryptPayload(envelope, passcode);
  if (!Array.isArray(decrypted)) {
    throw new Error('Data brankas tidak valid.');
  }
  return normalizeKeysArray(decrypted);
}

export async function saveEncryptedKeys(keys, passcode) {
  if (!passcode) {
    throw new Error('Master Passcode wajib diisi untuk menyimpan brankas terenkripsi.');
  }
  const clean = normalizeKeysArray(keys);
  const envelope = await encryptPayload(clean, passcode);
  localStorage.setItem(STORAGE_ENC_KEY, JSON.stringify(envelope));
  localStorage.removeItem(STORAGE_PLAIN_KEY);
  saveMeta({ seeded: true, encrypted: true });
}

export async function enablePasscodeLock(keys, passcode) {
  if (!isWebCryptoSupported()) {
    throw new Error('Enkripsi lokal memerlukan konteks aman (localhost atau HTTPS).');
  }
  await saveEncryptedKeys(keys, passcode);
}

export function disablePasscodeLock(keys) {
  localStorage.removeItem(STORAGE_ENC_KEY);
  savePlainKeys(keys);
}

export function getPreferences() {
  const defaults = { autoLockMinutes: 5, autoClearClipboard: true };
  try {
    const raw = localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      autoLockMinutes: [0, 1, 5, 15].includes(Number(parsed.autoLockMinutes))
        ? Number(parsed.autoLockMinutes)
        : 5,
      autoClearClipboard:
        typeof parsed.autoClearClipboard === 'boolean' ? parsed.autoClearClipboard : true,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(patch) {
  const next = { ...getPreferences(), ...patch };
  localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(next));
  return next;
}

export function resetAllVaultData() {
  localStorage.removeItem(STORAGE_ENC_KEY);
  localStorage.removeItem(STORAGE_PLAIN_KEY);
  localStorage.removeItem(STORAGE_META_KEY);
}

export function normalizeKeysArray(items) {
  if (!Array.isArray(items)) return [];
  return items
    .filter((item) => item && typeof item === 'object' && typeof item.apiKey === 'string' && item.apiKey.trim())
    .map((item) => ({
      id: String(item.id || generateKeyId()),
      provider: String(item.provider || detectProviderFromKey(item.apiKey) || 'Custom').trim(),
      label: String(item.label || 'API Key').trim(),
      project: String(item.project || 'DEFAULT').trim(),
      environment: item.environment === 'development' ? 'development' : 'production',
      apiKey: String(item.apiKey).trim(),
      description: String(item.description || '').trim(),
      status: item.status === 'inactive' ? 'inactive' : 'active',
      pinned: Boolean(item.pinned),
      expiresAt: typeof item.expiresAt === 'string' ? item.expiresAt.trim() : '',
      createdAt: item.createdAt || new Date().toISOString(),
    }));
}

export function parseImportedJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const list = Array.isArray(parsed)
    ? parsed
    : parsed && Array.isArray(parsed.keys)
      ? parsed.keys
      : null;

  if (!list) {
    throw new Error('Format JSON harus berupa array objek key atau { "keys": [...] }.');
  }

  const normalized = normalizeKeysArray(list);
  if (normalized.length === 0) {
    throw new Error('Tidak ditemukan item API key yang valid di file JSON.');
  }
  return normalized;
}
