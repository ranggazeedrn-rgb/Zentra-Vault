/* ============================================================
   Zentra Vault — Landing Page (index.html)
   ============================================================ */

const SLIDES = [
  {
    title: 'Own Your Keys,<br /><strong>Secure Your Stack.</strong>',
    sub: 'Simpan, kelompokkan, dan kelola seluruh API key proyek Anda dalam satu brankas terstruktur.',
  },
  {
    title: 'Rapi per <strong>Provider</strong><br />&amp; Environment.',
    sub: 'Pisahkan Production dan Development, lengkap dengan nama proyek dan deskripsi kegunaan.',
  },
  {
    title: 'Terenkripsi.<br /><strong>Sepenuhnya Milik Anda.</strong>',
    sub: 'AES-256-GCM langsung di perangkat, plus Ekspor/Impor JSON agar cadangan tetap portabel.',
  },
];

const welcomeTitle = document.getElementById('welcomeTitle');
const welcomeSub = document.getElementById('welcomeSub');
const welcomeDots = document.getElementById('welcomeDots');
const btnUnlock = document.getElementById('btnUnlock');

let slideIndex = 0;
let slideTimer = null;

function setSlide(index, manual = false) {
  slideIndex = index % SLIDES.length;
  const slide = SLIDES[slideIndex];

  welcomeTitle.innerHTML = slide.title;
  welcomeSub.textContent = slide.sub;
  [welcomeTitle, welcomeSub].forEach((node) => {
    node.classList.remove('anim-fade-up');
    void node.offsetWidth;
    node.classList.add('anim-fade-up');
  });

  welcomeDots.querySelectorAll('.dot').forEach((dot) => {
    dot.classList.toggle('dot--active', Number(dot.dataset.slide) === slideIndex);
  });

  if (manual) restartSlideTimer();
}

function restartSlideTimer() {
  clearInterval(slideTimer);
  slideTimer = setInterval(() => setSlide(slideIndex + 1), 5200);
}

welcomeDots.addEventListener('click', (event) => {
  const dot = event.target.closest('.dot');
  if (!dot) return;
  setSlide(Number(dot.dataset.slide), true);
});

btnUnlock.addEventListener('click', () => {
  window.location.href = './login.html';
});

setSlide(0);
restartSlideTimer();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
