import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit NIST-recommended IV for GCM
const AUTH_TAG_LENGTH = 16; // 128-bit authentication tag
const KEY_LENGTH = 32; // 256-bit key

export interface EncryptedSecretPayload {
  encryptedValue: string;
  iv: string;
  authTag: string;
  wrappedDek: string;
  dekIv: string;
  dekAuthTag: string;
}

/**
 * Loads and validates the 32-byte MASTER_ENCRYPTION_KEY from env.
 * Accepts 64-char hex or 44-char base64 encoding.
 */
function getMasterKey(): Buffer {
  const raw = process.env.MASTER_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error('MASTER_ENCRYPTION_KEY is not configured.');
  }

  let key: Buffer;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    key = Buffer.from(raw, 'hex');
  } else {
    key = Buffer.from(raw, 'base64');
  }

  if (key.length !== KEY_LENGTH) {
    throw new Error('MASTER_ENCRYPTION_KEY must decode to exactly 32 bytes (256 bits).');
  }

  return key;
}

function encryptWithKey(
  plaintext: Buffer,
  key: Buffer
): { ciphertext: string; iv: string; authTag: string } {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

function decryptWithKey(
  ciphertextB64: string,
  ivB64: string,
  authTagB64: string,
  key: Buffer
): Buffer {
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(authTagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');

  if (iv.length !== IV_LENGTH) {
    throw new Error('Invalid IV length.');
  }
  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error('Invalid authentication tag length.');
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

/**
 * Envelope Encryption (AES-256-GCM):
 * 1. Generates a unique 256-bit Data Encryption Key (DEK) per secret.
 * 2. Encrypts the secret value with the DEK.
 * 3. Wraps (encrypts) the DEK using MASTER_ENCRYPTION_KEY (KEK).
 */
export function encryptSecret(plaintext: string): EncryptedSecretPayload {
  const masterKey = getMasterKey();
  const dek = crypto.randomBytes(KEY_LENGTH);

  try {
    const secretEnc = encryptWithKey(Buffer.from(plaintext, 'utf8'), dek);
    const dekWrap = encryptWithKey(dek, masterKey);

    return {
      encryptedValue: secretEnc.ciphertext,
      iv: secretEnc.iv,
      authTag: secretEnc.authTag,
      wrappedDek: dekWrap.ciphertext,
      dekIv: dekWrap.iv,
      dekAuthTag: dekWrap.authTag,
    };
  } finally {
    dek.fill(0);
    masterKey.fill(0);
  }
}

/**
 * Envelope Decryption (AES-256-GCM):
 * 1. Unwraps the per-secret DEK using MASTER_ENCRYPTION_KEY.
 * 2. Decrypts and authenticates the secret value using the DEK.
 */
export function decryptSecret(payload: EncryptedSecretPayload): string {
  const masterKey = getMasterKey();
  let dek: Buffer | null = null;

  try {
    dek = decryptWithKey(
      payload.wrappedDek,
      payload.dekIv,
      payload.dekAuthTag,
      masterKey
    );

    if (dek.length !== KEY_LENGTH) {
      throw new Error('Unwrapped DEK has invalid length.');
    }

    const plaintext = decryptWithKey(
      payload.encryptedValue,
      payload.iv,
      payload.authTag,
      dek
    );
    return plaintext.toString('utf8');
  } finally {
    if (dek) dek.fill(0);
    masterKey.fill(0);
  }
}
