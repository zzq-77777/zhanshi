const canvas = document.getElementById('starfield');
const ctx = canvas ? canvas.getContext('2d') : null;
const photoGrid = document.getElementById('photoGrid');
const videoGrid = document.getElementById('videoGrid');

const stars = [];
const heartColors = ['#ffd7ee', '#ffe3a3', '#ff9dd9', '#c8b7ff'];
const LOVE_AUDIO_URL = 'https://music.163.com/song/media/outer/url?id=1493976789.mp3';
const loveAudio = document.getElementById('loveAudio');

function resizeCanvas() {
  if (!canvas || !ctx) return;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  stars.length = 0;
  for (let i = 0; i < 120; i += 1) {
    stars.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 2.2 + 0.8,
      alpha: Math.random() * 0.8 + 0.2,
      speed: Math.random() * 0.4 + 0.1,
    });
  }
}

function drawStars() {
  if (!canvas || !ctx) return;
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  for (const star of stars) {
    star.y += star.speed;
    if (star.y > window.innerHeight) {
      star.y = -4;
      star.x = Math.random() * window.innerWidth;
    }

    ctx.beginPath();
    ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }

  requestAnimationFrame(drawStars);
}

function addHeartBurst(x, y) {
  for (let i = 0; i < 14; i += 1) {
    const particle = document.createElement('span');
    particle.className = 'particle';
    particle.textContent = '❤';
    particle.style.left = `${x}px`;
    particle.style.top = `${y}px`;
    particle.style.color = heartColors[Math.floor(Math.random() * heartColors.length)];
    particle.style.setProperty('--dx', `${(Math.random() - 0.5) * 80}px`);
    particle.style.setProperty('--dy', `${-40 - Math.random() * 80}px`);
    document.body.appendChild(particle);

    setTimeout(() => particle.remove(), 1200);
  }
}

function pickMode(fileName) {
  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith('.mp4') || lowerName.endsWith('.mov') || lowerName.endsWith('.m4v') || lowerName.endsWith('.webm') || lowerName.endsWith('.avi')) {
    return 'video';
  }
  return 'image';
}

function getAspectRatioClass(media) {
  const ratio = media.ratio || 1;
  if (ratio > 1.45) return 'landscape';
  if (ratio < 0.8) return 'portrait';
  return 'square';
}

function applyMediaCrop(mediaElement, media) {
  const setPosition = (img) => {
    const ratio = media.ratio || (img.naturalWidth / img.naturalHeight);
    if (ratio > 1.35) {
      img.style.objectPosition = 'center center';
    } else if (ratio < 0.8) {
      img.style.objectPosition = 'center 20%';
    } else {
      img.style.objectPosition = 'center center';
    }
  };

  if (mediaElement.tagName === 'IMG') {
    if (mediaElement.complete && mediaElement.naturalWidth) {
      setPosition(mediaElement);
    } else {
      mediaElement.addEventListener('load', () => setPosition(mediaElement), { once: true });
    }
  }
}

function renderMediaItem(container, media, index, mode) {
  const figure = document.createElement('figure');
  figure.className = `media-item ${getAspectRatioClass(media)} ${mode === 'video' ? 'video-item' : 'photo-item'}`;

  if (mode === 'video') {
    const video = document.createElement('video');
    video.src = media.url;
    video.controls = true;
    video.playsInline = true;
    video.preload = 'metadata';
    video.setAttribute('aria-label', media.name);
    figure.appendChild(video);
  } else {
    const img = document.createElement('img');
    img.src = media.url;
    img.alt = `周冉的记忆 ${index + 1}`;
    img.loading = 'lazy';
    applyMediaCrop(img, media);
    figure.appendChild(img);
  }

  const caption = document.createElement('span');
  caption.className = 'photo-caption';
  caption.textContent = mode === 'video' ? '一段回忆' : '照片';
  figure.appendChild(caption);

  container.appendChild(figure);
}

function renderGallery(mediaList) {
  if (photoGrid) photoGrid.innerHTML = '';
  if (videoGrid) videoGrid.innerHTML = '';

  const photos = [];
  const videos = [];

  mediaList.forEach((media) => {
    const mode = pickMode(media.name);
    if (mode === 'video') {
      videos.push(media);
    } else {
      photos.push(media);
    }
  });

  photos.forEach((media, index) => {
    renderMediaItem(photoGrid, media, index, 'image');
  });

  videos.forEach((media, index) => {
    renderMediaItem(videoGrid, media, index, 'video');
  });

  if (photoGrid && !photos.length) {
    photoGrid.innerHTML = '<div class="media-empty">照片会在这里出现，等你继续放素材。</div>';
  }

  if (videoGrid && !videos.length) {
    videoGrid.innerHTML = '<div class="media-empty">视频会在这里出现，等你先添加一段回忆。</div>';
  }
}

async function loadMedia() {
  try {
    const mediaSources = ['./media-list.json', '/media-list'];
    let mediaList = null;

    for (const source of mediaSources) {
      try {
        const response = await fetch(source, { cache: 'no-store' });
        if (!response.ok) continue;
        mediaList = await response.json();
        break;
      } catch (error) {
        continue;
      }
    }

    if (!mediaList) throw new Error('Media fetch failed');

    const enriched = await Promise.all(mediaList.map(async (media) => {
      if (pickMode(media.name) === 'image') {
        const img = new Image();
        img.src = media.url;
        await img.decode().catch(() => null);
        media.ratio = img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1;
      }
      return media;
    }));

    renderGallery(enriched);
  } catch (error) {
    console.error('Failed to load media', error);
    if (photoGrid) photoGrid.innerHTML = '<div class="media-empty">暂时还没有新的照片，等你加上之后会自动显示。</div>';
    if (videoGrid) videoGrid.innerHTML = '<div class="media-empty">暂时还没有新的视频，等你加上之后会自动显示。</div>';
  }
}

document.addEventListener('pointermove', (event) => {
  if (Math.random() > 0.96) {
    addHeartBurst(event.clientX, event.clientY);
  }
});

const secretModal = document.getElementById('secretModal');
const showSecret = document.getElementById('showSecret');
const closeSecret = document.getElementById('closeSecret');
const loveHeart = document.getElementById('loveHeart');
const heartPrompt = document.getElementById('heartPrompt');
const envelopeOverlay = document.getElementById('envelopeOverlay');
const envelopeBody = document.querySelector('.envelope-body');
const openEnvelopeButton = document.getElementById('openEnvelope');
const musicToast = document.createElement('div');
musicToast.className = 'music-toast';
musicToast.innerHTML = '<span class="dot"></span><span>正在播放：My Love</span>';
document.body.appendChild(musicToast);

function animateAudioVolume(targetVolume, durationMs = 700) {
  if (!loveAudio) return;

  const startVolume = Number.isFinite(loveAudio.volume) ? loveAudio.volume : 0;
  const startTime = performance.now();

  function tick(now) {
    const ratio = Math.min((now - startTime) / durationMs, 1);
    loveAudio.volume = startVolume + (targetVolume - startVolume) * ratio;

    if (ratio < 1) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

async function playRealLoveTrack() {
  if (!loveAudio) return false;

  try {
    loveAudio.pause();
    loveAudio.src = LOVE_AUDIO_URL;
    loveAudio.volume = 0;
    loveAudio.load();
    await loveAudio.play();
    animateAudioVolume(0.72, 900);
    return true;
  } catch (error) {
    console.warn('Real My Love audio failed to play, falling back to melody.', error);
    return false;
  }
}

function stopLoveTrack() {
  if (!loveAudio) return;

  const currentVolume = Number.isFinite(loveAudio.volume) ? loveAudio.volume : 0;
  const fadeDuration = 420;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / fadeDuration, 1);
    loveAudio.volume = currentVolume * (1 - progress);

    if (progress < 1) {
      requestAnimationFrame(tick);
      return;
    }

    loveAudio.pause();
    loveAudio.currentTime = 0;
    loveAudio.volume = 0;
  }

  requestAnimationFrame(tick);
}

async function triggerLoveMusic() {
  if (!loveHeart) return;
  await resumeAudio();
  loveHeart.classList.add('playing');
  if (heartPrompt) {
    heartPrompt.textContent = '正在播放：My Love';
    heartPrompt.classList.add('active');
  }
  musicToast.classList.add('visible');
  setTimeout(() => musicToast.classList.remove('visible'), 2200);

  const played = await playRealLoveTrack();
  if (!played) {
    playLoveMelody();
  }
}

if (envelopeOverlay && envelopeBody && openEnvelopeButton) {
  window.addEventListener('load', () => {
    setTimeout(() => {
      envelopeBody.classList.add('open');
    }, 200);
  });

  const revealLoveLetter = () => {
    envelopeBody.classList.add('open');
  };

  const closeEnvelopeOverlay = () => {
    requestAnimationFrame(() => {
      envelopeOverlay.classList.add('hidden');
    });
  };

  openEnvelopeButton.addEventListener('click', () => {
    revealLoveLetter();
    closeEnvelopeOverlay();
  });

  envelopeOverlay.addEventListener('click', (event) => {
    if (event.target === envelopeOverlay) {
      revealLoveLetter();
      closeEnvelopeOverlay();
    }
  });
}

let audioContext = null;
let masterGain = null;
let loveMelodyTimer = null;

function getAudioContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.18;
    masterGain.connect(audioContext.destination);
  }
  return audioContext;
}

async function resumeAudio() {
  const context = getAudioContext();
  if (!context) return false;

  try {
    if (context.state === 'suspended') {
      await context.resume();
    }
    return true;
  } catch (error) {
    console.warn('Audio resume failed', error);
    return false;
  }
}

function playTone(freq, durationMs, startDelayMs = 0) {
  const context = getAudioContext();
  if (!context || !masterGain) return;

  setTimeout(() => {
    const startTime = context.currentTime;
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(freq, startTime);

    gainNode.gain.setValueAtTime(0.0001, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.18, startTime + 0.02);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startTime + durationMs / 1000);

    oscillator.connect(gainNode);
    gainNode.connect(masterGain);

    oscillator.start(startTime);
    oscillator.stop(startTime + durationMs / 1000 + 0.04);
  }, startDelayMs);
}

function playLoveMelody() {
  const context = getAudioContext();
  if (!context || !masterGain) return;

  const phrase = [523.25, 659.25, 587.33, 523.25, 440, 392, 440, 523.25, 587.33, 659.25, 587.33, 523.25];
  let offset = 0;

  phrase.forEach((freq) => {
    playTone(freq, 260, offset);
    offset += 220;
  });

  const phrase2 = [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 440, 392];
  phrase2.forEach((freq) => {
    playTone(freq, 280, offset);
    offset += 220;
  });

  loveMelodyTimer = setTimeout(() => {
    if (heartPrompt) {
      heartPrompt.textContent = '点击爱心，听一首小秘密';
    }
    if (loveHeart) {
      loveHeart.classList.remove('playing');
    }
  }, offset + 700);
}

if (loveHeart) {
  loveHeart.addEventListener('click', async () => {
    await resumeAudio();

    if (loveHeart.classList.contains('playing')) {
      clearTimeout(loveMelodyTimer);
      loveHeart.classList.remove('playing');
      if (heartPrompt) {
        heartPrompt.textContent = '点击爱心，听一首小秘密';
        heartPrompt.classList.remove('active');
      }
      if (loveAudio) {
        stopLoveTrack();
      }
      musicToast.classList.remove('visible');
      return;
    }

    loveHeart.classList.add('playing');
    if (heartPrompt) {
      heartPrompt.textContent = '正在播放：My Love';
      heartPrompt.classList.add('active');
    }
    musicToast.classList.add('visible');
    setTimeout(() => musicToast.classList.remove('visible'), 2200);

    const played = await playRealLoveTrack();
    if (!played) {
      playLoveMelody();
    }
  });
}

if (loveAudio) {
  loveAudio.addEventListener('ended', () => {
    if (loveHeart) {
      loveHeart.classList.remove('playing');
    }
    if (heartPrompt) {
      heartPrompt.textContent = '点击爱心，听一首小秘密';
      heartPrompt.classList.remove('active');
    }
  });
}

if (showSecret && secretModal) {
  showSecret.addEventListener('click', () => {
    secretModal.classList.remove('hidden');
    secretModal.setAttribute('aria-hidden', 'false');
  });
}

if (closeSecret && secretModal) {
  closeSecret.addEventListener('click', () => {
    secretModal.classList.add('hidden');
    secretModal.setAttribute('aria-hidden', 'true');
  });
}

if (secretModal) {
  secretModal.addEventListener('click', (event) => {
    if (event.target === secretModal) {
      secretModal.classList.add('hidden');
      secretModal.setAttribute('aria-hidden', 'true');
    }
  });
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
drawStars();
loadMedia();
