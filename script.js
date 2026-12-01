(() => {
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

  // --- 3. GSAP Scroll Reveal ---
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = Boolean(window.gsap);
  const hasScrollTrigger = hasGSAP && Boolean(window.ScrollTrigger);
  if (hasScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  const revealEls = document.querySelectorAll('.reveal');

  if (reduceMotion) {
    revealEls.forEach((el) => el.classList.add('visible'));
  } else if (hasScrollTrigger) {
    revealEls.forEach((el) => {
      const alreadyInView = el.getBoundingClientRect().top < window.innerHeight * 0.95;
      const animation = {
        opacity: 1,
        y: 0,
        duration: 0.9,
        ease: 'power3.out',
      };

      if (alreadyInView) {
        gsap.fromTo(el, { opacity: 0, y: 30 }, { ...animation, delay: 0.15 });
      } else {
        gsap.fromTo(
          el,
          { opacity: 0, y: 30 },
          {
            ...animation,
            scrollTrigger: { trigger: el, start: 'top 85%', once: true },
          }
        );
      }
    });
  } else {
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
    revealEls.forEach((el) => observer.observe(el));
  }

  // --- 4. GSAP Floating Flowers in Every Section ---
  const FLOWER_COLORS = ['#f9a8d4', '#fbcfe8', '#fecdd3', '#fde68a', '#e9d5ff', '#fda4af'];

  function flowerMarkup(color) {
    return `<svg viewBox="0 0 40 40" aria-hidden="true">
      <g fill="${color}">
        <ellipse cx="20" cy="10" rx="6.2" ry="9.4" />
        <ellipse cx="20" cy="10" rx="6.2" ry="9.4" transform="rotate(72 20 20)" />
        <ellipse cx="20" cy="10" rx="6.2" ry="9.4" transform="rotate(144 20 20)" />
        <ellipse cx="20" cy="10" rx="6.2" ry="9.4" transform="rotate(216 20 20)" />
        <ellipse cx="20" cy="10" rx="6.2" ry="9.4" transform="rotate(288 20 20)" />
      </g>
      <circle cx="20" cy="20" r="3.6" fill="#fef3c7" />
    </svg>`;
  }

  function animatePetal(petal, section) {
    const fallDistance = (section.offsetHeight || window.innerHeight) + 120;
    const duration = gsap.utils.random(12, 24);

    const fallTween = gsap.fromTo(
      petal,
      {
        y: -80,
        scale: gsap.utils.random(0.65, 1.25),
        opacity: 0,
        rotation: gsap.utils.random(-40, 40),
      },
      {
        y: fallDistance,
        opacity: 0.85,
        rotation: () => gsap.utils.random(140, 420),
        duration,
        ease: 'none',
        repeat: -1,
      }
    );

    // Mulai dari posisi acak supaya bunga langsung bertebaran
    fallTween.progress(Math.random());

    gsap.to(petal, {
      xPercent: gsap.utils.random(-140, 140),
      duration: gsap.utils.random(2.5, 5),
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
    });
  }

  function createPetalField(section) {
    const field = document.createElement('div');
    field.className = 'petal-field';
    field.setAttribute('aria-hidden', 'true');
    section.prepend(field);

    const total = window.innerWidth < 760 ? 10 : 15 + Math.round(Math.random() * 4);

    for (let i = 0; i < total; i++) {
      const petal = document.createElement('span');
      petal.className = 'petal';
      petal.style.left = `${gsap.utils.random(0, 100)}%`;
      petal.style.setProperty('--size', `${gsap.utils.random(16, 38)}px`);
      petal.innerHTML = flowerMarkup(FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)]);
      field.appendChild(petal);
      animatePetal(petal, section);
    }
  }

  if (hasGSAP && !reduceMotion) {
    document.querySelectorAll('.slide').forEach(createPetalField);
  }

  window.addEventListener('load', () => {
    setTimeout(() => launchConfetti(70), 400);
  });
})();
