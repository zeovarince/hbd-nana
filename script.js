(() => {
  const STORAGE_KEY = 'hbd_nana_21_slots_v1';

  // --- 1. Confetti Engine ---
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  const colors = ['#ffffff', '#f5f3ee', '#b91c1c', '#d4a373', '#93c5fd', '#fde047'];
  let particles = [];
  let animId = null;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  function launchConfetti(count = 110) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * 120,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 4,
        vy: 2.5 + Math.random() * 4.2,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.16,
        alpha: 1,
      });
    }
    if (!animId) animateConfetti();
  }

  function animateConfetti() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter((p) => p.y < canvas.height + 40 && p.alpha > 0.05);

    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      if (p.y > canvas.height * 0.82) p.alpha -= 0.02;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (particles.length > 0) {
      animId = requestAnimationFrame(animateConfetti);
    } else {
      animId = null;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  document.getElementById('confetti-btn')?.addEventListener('click', () => launchConfetti(140));

  // --- 2. Audio Music Player (loops 1:13 - 1:47 when full track) ---
  const START_SEC = 73; // 1:13
  const END_SEC = 107;  // 1:47

  const audioEl = document.getElementById('bg-music');
  const audioInput = document.getElementById('audio-upload-input');
  const musicBtn = document.getElementById('music-toggle');
  const musicPickBtn = document.getElementById('music-pick-btn');
  const musicLabel = musicBtn?.querySelector('.music-label');
  let isPlaying = false;

  function setMusicUI(playing) {
    isPlaying = playing;
    musicBtn?.classList.toggle('playing', playing);
    if (musicLabel) {
      musicLabel.textContent = playing ? 'Stop Musik' : 'Putar Musik';
    }
  }

  function startAudioSegment() {
    if (!audioEl) return;
    const playFromSegment = () => {
      if (audioEl.duration && audioEl.duration > END_SEC) {
        if (audioEl.currentTime < START_SEC || audioEl.currentTime >= END_SEC) {
          audioEl.currentTime = START_SEC;
        }
      }
      audioEl
        .play()
        .then(() => setMusicUI(true))
        .catch(() => {
          audioInput?.click();
        });
    };

    if (audioEl.readyState >= 1) {
      playFromSegment();
    } else {
      audioEl.addEventListener('loadedmetadata', playFromSegment, { once: true });
      audioEl.load();
    }
  }

  audioEl?.addEventListener('timeupdate', () => {
    if (!isPlaying || !audioEl.duration) return;
    if (audioEl.duration > END_SEC && audioEl.currentTime >= END_SEC) {
      audioEl.currentTime = START_SEC;
      audioEl.play();
    }
  });

  audioEl?.addEventListener('ended', () => {
    if (!isPlaying) return;
    audioEl.currentTime = audioEl.duration > END_SEC ? START_SEC : 0;
    audioEl.play();
  });

  musicBtn?.addEventListener('click', () => {
    if (!audioEl) return;
    if (isPlaying) {
      audioEl.pause();
      setMusicUI(false);
    } else {
      startAudioSegment();
    }
  });

  musicPickBtn?.addEventListener('click', () => {
    audioInput?.click();
  });

  audioInput?.addEventListener('change', () => {
    const file = audioInput.files?.[0];
    if (!file || !audioEl) return;
    const url = URL.createObjectURL(file);
    audioEl.src = url;
    audioEl.load();
    audioEl.addEventListener(
      'loadedmetadata',
      () => {
        if (audioEl.duration > END_SEC) {
          audioEl.currentTime = START_SEC;
        }
        audioEl.play().then(() => setMusicUI(true)).catch(() => {});
      },
      { once: true }
    );
  });

  // --- 2.5 Duplicate Marquee Rows for Seamless Infinite Scroll ---
  document.querySelectorAll('.wall-track').forEach((track) => {
    const originals = Array.from(track.children);
    // Repeat twice so half-track exceeds wide viewports, then double for -50% loop
    for (let i = 0; i < 3; i++) {
      originals.forEach((node) => track.appendChild(node.cloneNode(true)));
    }
  });

  // --- 3. Photo Slot Upload (localStorage) ---
  const fileInput = document.getElementById('photo-upload-input');
  let activeSlotName = null;

  const DEFAULT_SLOT_IMAGES = {
    'sky-portrait': 'assets/sections/sec3-1.jpg',
    'locker-1': 'assets/sections/sec4-1.jpg',
    'locker-2': 'assets/sections/sec4-2.jpg',
    'locker-3': 'assets/sections/sec4-3.jpg',
    'col-1': 'assets/sections/sec5-1.jpg',
    'col-2': 'assets/sections/sec5-2.jpg',
    'col-3': 'assets/sections/sec5-3.jpg',
    'col-4': 'assets/sections/sec5-4.jpg',
    'col-5': 'assets/sections/sec5-5.jpg',
    'split-bg': 'assets/sections/sec6-1.jpg',
    'closing-bg': 'assets/sections/sec7-1.jpg',
  };

  function applyPhotoToSlot(slotEl, dataUrl) {
    const img = slotEl.querySelector(
      ':scope > .slot-bg-img, :scope > .cluster-inner > .slot-bg-img, :scope > .wall-photo-box > .slot-bg-img'
    );
    if (!img) return;
    const slotName = slotEl.dataset.slot;
    if (dataUrl) {
      img.src = dataUrl;
      img.hidden = false;
    } else if (slotName?.startsWith('wall-')) {
      img.src = `assets/wall/${slotName}.jpg`;
      img.hidden = false;
    } else if (slotName && DEFAULT_SLOT_IMAGES[slotName]) {
      img.src = DEFAULT_SLOT_IMAGES[slotName];
      img.hidden = false;
    } else {
      img.src = '';
      img.hidden = true;
    }
  }

  function loadSavedPhotos() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      document.querySelectorAll('.photo-slot').forEach((slotEl) => {
        const name = slotEl.dataset.slot;
        if (name && saved[name]) {
          applyPhotoToSlot(slotEl, saved[name]);
        }
      });
    } catch {
      // Ignore storage errors
    }
  }

  document.querySelectorAll('.slot-upload-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const slotEl = btn.closest('.photo-slot');
      activeSlotName = slotEl?.dataset.slot ?? null;
      fileInput?.click();
    });
  });

  fileInput?.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file || !activeSlotName) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result);
      document
        .querySelectorAll(`.photo-slot[data-slot="${activeSlotName}"]`)
        .forEach((slotEl) => applyPhotoToSlot(slotEl, dataUrl));

      try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        saved[activeSlotName] = dataUrl;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // Ignore quota errors
      }
      fileInput.value = '';
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('reset-photos-btn')?.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    document.querySelectorAll('.photo-slot').forEach((slotEl) => applyPhotoToSlot(slotEl, ''));
  });

  loadSavedPhotos();

  // --- 4. Scroll Reveal ---
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  window.addEventListener('load', () => {
    setTimeout(() => launchConfetti(70), 400);
  });
})();
