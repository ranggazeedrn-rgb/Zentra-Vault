import {
  hasPasscodeLock,
  loadPlainKeys,
  unlockEncryptedKeys,
  enablePasscodeLock,
} from './storage.js';
import { isWebCryptoSupported } from './crypto.js';

/* ============================================================
   Zentra Vault — Login / Unlock Page (login.html)
   ============================================================ */

const SESSION_UNLOCKED_KEY = 'zentra_session_unlocked';
const SESSION_PASSCODE_KEY = 'zentra_session_passcode';

const btnLoginBack = document.getElementById('btnLoginBack');
const loginTitle = document.getElementById('loginTitle');
const loginSub = document.getElementById('loginSub');
const loginForm = document.getElementById('loginForm');
const loginPasscode = document.getElementById('loginPasscode');
const btnToggleLoginPin = document.getElementById('btnToggleLoginPin');
const loginHint = document.getElementById('loginHint');
const loginError = document.getElementById('loginError');
const loginSubmitLabel = document.getElementById('loginSubmitLabel');

const isLocked = hasPasscodeLock();

function setupView() {
  if (isLocked) {
    loginTitle.textContent = 'Buka Brankas';
    loginSub.textContent = 'Brankas terenkripsi AES-256-GCM di perangkat ini';
    loginPasscode.placeholder = 'Masukkan Master Passcode';
    loginHint.textContent = 'Masukkan Master Passcode Anda untuk mendekripsi semua API key.';
    loginSubmitLabel.textContent = 'Buka Brankas';
  } else {
    loginTitle.textContent = 'Masuk ke Brankas';
    loginSub.textContent = 'Mode terbuka • Siap digunakan di perangkat ini';
    loginPasscode.placeholder = 'Opsional: buat passcode (min. 4 karakter)';
    loginHint.textContent =
      'Kosongkan untuk langsung masuk, atau isi min. 4 karakter untuk mengaktifkan enkripsi AES-256-GCM.';
    loginSubmitLabel.textContent = 'Masuk ke Dashboard';
  }

  setTimeout(() => loginPasscode.focus(), 180);
}

function showError(message) {
  loginError.textContent = message;
  loginError.classList.remove('is-visible');
  void loginError.offsetWidth;
  loginError.classList.add('is-visible');
}

btnLoginBack.addEventListener('click', () => {
  window.location.href = './index.html';
});

btnToggleLoginPin.addEventListener('click', () => {
  const show = loginPasscode.type === 'password';
  loginPasscode.type = show ? 'text' : 'password';
  btnToggleLoginPin.setAttribute(
    'aria-label',
    show ? 'Sembunyikan passcode' : 'Tampilkan passcode'
  );
});

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const value = loginPasscode.value;
  loginError.classList.remove('is-visible');

  if (isLocked) {
    if (!isWebCryptoSupported()) {
      showError('Dekripsi membutuhkan localhost atau HTTPS (Web Crypto API).');
      return;
    }
    if (!value) {
      showError('Masukkan Master Passcode terlebih dahulu.');
      loginPasscode.focus();
      return;
    }
    try {
      await unlockEncryptedKeys(value);
      sessionStorage.setItem(SESSION_PASSCODE_KEY, value);
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
      window.location.href = './dashboard.html';
    } catch {
      showError('Passcode salah. Silakan coba lagi.');
      loginPasscode.select();
    }
    return;
  }

  if (value.length > 0) {
    if (value.length < 4) {
      showError('Passcode minimal 4 karakter (atau kosongkan untuk mode terbuka).');
      loginPasscode.focus();
      return;
    }
    if (!isWebCryptoSupported()) {
      showError('Enkripsi membutuhkan localhost atau HTTPS (Web Crypto API).');
      return;
    }
    try {
      const keys = loadPlainKeys();
      await enablePasscodeLock(keys, value);
      sessionStorage.setItem(SESSION_PASSCODE_KEY, value);
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
      window.location.href = './dashboard.html';
    } catch (err) {
      showError(err?.message || 'Gagal mengaktifkan enkripsi.');
    }
    return;
  }

  sessionStorage.removeItem(SESSION_PASSCODE_KEY);
  sessionStorage.setItem(SESSION_UNLOCKED_KEY, '1');
  window.location.href = './dashboard.html';
});

setupView();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
