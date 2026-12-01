/**
 * Zentra Vault — Web Crypto API Helper (PBKDF2 + AES-GCM 256-bit)
 * Digunakan untuk enkripsi opsional berbasis Master Passcode di sisi klien.
 */

const ITERATIONS = 250000;

export function isWebCryptoSupported() {
  return Boolean(
    typeof window !== 'undefined' &&
      window.crypto &&
      window.crypto.subtle &&
      typeof TextEncoder !== 'undefined'
  );
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function deriveAesKey(passcode, saltBytes) {
  const encoder = new TextEncoder();
  const keyMaterial = await window.crypto.subtle.importKey(
    'raw',
    encoder.encode(passcode),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return window.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptPayload(dataObject, passcode) {
  if (!isWebCryptoSupported()) {
    throw new Error('Web Crypto API tidak tersedia di konteks browser ini.');
  }

  const salt = window.crypto.getRandomValues(new Uint8Array(16));
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passcode, salt);

  const encoded = new TextEncoder().encode(JSON.stringify(dataObject));
  const cipherBuffer = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: ITERATIONS,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
  };
}

export async function decryptPayload(envelope, passcode) {
  if (!isWebCryptoSupported()) {
    throw new Error('Web Crypto API tidak tersedia di konteks browser ini.');
  }

  if (!envelope || !envelope.salt || !envelope.iv || !envelope.ciphertext) {
    throw new Error('Format brankas terenkripsi tidak valid.');
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const key = await deriveAesKey(passcode, salt);

  const plainBuffer = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  const decoded = new TextDecoder().decode(plainBuffer);
  return JSON.parse(decoded);
}
