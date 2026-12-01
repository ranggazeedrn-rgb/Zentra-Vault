import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import { decryptSecret, encryptSecret } from '../src/lib/encryption.ts';

process.env.MASTER_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

test('encryptSecret & decryptSecret roundtrip with envelope encryption', () => {
  const secret = 'sk-or-v1-super-secret-token-1234567890';
  const payload = encryptSecret(secret);

  assert.notEqual(payload.encryptedValue, secret);
  assert.ok(payload.iv);
  assert.ok(payload.authTag);
  assert.ok(payload.wrappedDek);
  assert.ok(payload.dekIv);
  assert.ok(payload.dekAuthTag);

  const decrypted = decryptSecret(payload);
  assert.equal(decrypted, secret);
});

test('decryptSecret fails if ciphertext or authTag is tampered', () => {
  const payload = encryptSecret('AIzaSyTestKey1234567890');
  const tampered = {
    ...payload,
    authTag: Buffer.alloc(16, 0).toString('base64'),
  };

  assert.throws(() => decryptSecret(tampered));
});
