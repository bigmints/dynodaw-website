// Sampled RMS amplitudes let the player draw each recording before loading it.
const tracks = [
  { name: 'Orange Crush', file: 'orange-crush', levels: [39, 97, 29, 12, 98, 55, 32, 98, 24, 12, 98, 33, 39, 96, 27, 15, 98, 45, 22, 100, 24, 13, 98, 29, 34, 96, 34, 12, 98, 48, 20, 96, 27, 15, 97, 52, 24, 97, 59, 23, 98, 53, 25, 98, 27, 13, 97, 30, 44, 96, 44, 14, 98, 62, 29, 95, 40, 14, 97, 33, 38, 97, 51, 15, 97, 59, 28, 97, 40, 26, 98, 31, 40, 95, 47, 17, 98, 39, 15, 97, 45, 14, 97, 55, 26, 95, 56, 37, 96, 49, 27, 1, 21, 10, 98, 30] },
  { name: 'Afterimage', file: 'afterimage', levels: [31, 29, 26, 22, 18, 27, 27, 23, 20, 15, 15, 13, 12, 12, 11, 9, 9, 7, 9, 6, 5, 7, 4, 3, 6, 7, 52, 47, 54, 56, 80, 78, 62, 43, 29, 24, 19, 29, 30, 33, 25, 20, 19, 22, 14, 13, 11, 9, 9, 9, 9, 6, 7, 7, 4, 3, 16, 4, 50, 48, 63, 72, 93, 73, 59, 55, 63, 39, 23, 32, 34, 47, 46, 37, 27, 61, 100, 42, 28, 23, 19, 24, 17, 17, 28, 75, 100, 56, 35, 24, 45, 40, 38, 33, 74, 29] },
  { name: 'Night Drive', file: 'night-drive', levels: [61, 80, 75, 82, 92, 85, 85, 80, 90, 85, 78, 79, 71, 74, 80, 75, 81, 67, 80, 80, 75, 89, 80, 93, 94, 80, 88, 86, 78, 81, 68, 75, 66, 77, 80, 73, 80, 66, 81, 42, 53, 56, 47, 64, 82, 73, 88, 82, 87, 76, 82, 92, 67, 77, 72, 64, 69, 58, 54, 52, 68, 92, 89, 97, 100, 83, 96, 83, 76, 82, 66, 77, 67, 78, 80, 74, 80, 66, 77, 78, 66, 58, 47, 42, 39, 13, 9, 4, 2, 0, 0, 0, 0, 0, 0, 0] }
];
const audio = document.querySelector('audio');
const play = document.querySelector('#play');
const seek = document.querySelector('#position');
const title = document.querySelector('#title');
const time = document.querySelector('time');
const waveform = document.querySelector('.seek canvas');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let current = 0;
let accent = '#ff5316';
let frame;

function renderTrack() {
  const ctx = waveform.getContext('2d');
  const { width, height } = waveform;
  const levels = tracks[current].levels;
  const gap = width / levels.length;
  ctx.clearRect(0, 0, width, height);
  const progress = audio.currentTime / Number(seek.max);
  levels.forEach((level, index) => {
    const bar = Math.max(4, level * height / 106);
    ctx.fillStyle = index / levels.length < progress ? accent : '#282825';
    ctx.fillRect(index * gap, (height - bar) / 2, gap * .62, bar);
  });
  seek.value = audio.currentTime;
  const elapsed = '0:' + String(Math.floor(audio.currentTime)).padStart(2, '0');
  time.textContent = elapsed + ' / 0:32';
  seek.setAttribute('aria-valuetext', elapsed + ' of 0:32');
}

new ResizeObserver(() => {
  waveform.width = waveform.clientWidth * devicePixelRatio;
  waveform.height = waveform.clientHeight * devicePixelRatio;
  renderTrack();
}).observe(waveform);

function tick() {
  renderTrack();
  if (!audio.paused) frame = requestAnimationFrame(tick);
}

async function start() {
  title.textContent = tracks[current].name;
  try {
    await audio.play();
  } catch (error) {
    if (error.name !== 'AbortError') title.textContent = 'Audio unavailable';
  }
}

function switchTrack(step) {
  const resume = !audio.paused;
  if (!reducedMotion.matches) {
    tape.animate([
      { translate: '0 0', rotate: '0deg' },
      { translate: (step * 5) + '% -8%', rotate: (step * 7) + 'deg', offset: .4 },
      { translate: '0 0', rotate: '0deg' }
    ], { duration: 580, easing: 'ease-in-out' });
  }
  current = (current + step + tracks.length) % tracks.length;
  const track = tracks[current];
  audio.src = 'audio/' + track.file + '.mp3';
  title.textContent = track.name;
  renderTrack();
  if (resume) start();
}

function syncPlayback() {
  document.body.classList.toggle('playing', !audio.paused);
  play.setAttribute('aria-label', audio.paused ? 'Play demo' : 'Pause demo');
  cancelAnimationFrame(frame);
  tick();
}

audio.addEventListener('play', syncPlayback);
audio.addEventListener('pause', syncPlayback);
audio.addEventListener('ended', () => {
  audio.currentTime = 0;
  renderTrack();
});
audio.addEventListener('error', () => { title.textContent = 'Audio unavailable'; });
play.onclick = () => audio.paused ? start() : audio.pause();
seek.oninput = () => {
  audio.currentTime = Number(seek.value);
  renderTrack();
};
document.querySelector('#next').onclick = () => switchTrack(1);
document.querySelector('#prev').onclick = () => switchTrack(-1);

function selectButtons(selector, onSelect) {
  const buttons = document.querySelectorAll(selector);
  for (const button of buttons) {
    button.onclick = () => {
      for (const other of buttons) other.setAttribute('aria-pressed', other === button);
      onSelect(button);
    };
  }
}

selectButtons('.swatches button', button => {
  accent = button.style.getPropertyValue('--color');
  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.style.setProperty('--hue', button.dataset.hue + 'deg');
  renderTrack();
});

const views = {
  editor: ['Stack notes into chords, change their length, and loop a section as you edit.', 'Piano roll with layered chords'],
  chords: ['Choose a key, generate a progression, and send the chords to the piano roll.', 'Chord progression generator'],
  melody: ['Pick a scale and a pitch range, then try a new melody over your chords.', 'Melody generator'],
  instruments: ['Browse synth presets or load a VST3 instrument to play a track.', 'Instruments browser with Dyno Acid selected']
};
const preview = document.querySelector('.screen img');
const dialog = document.querySelector('dialog');
selectButtons('.choices button', button => {
  const view = button.dataset.view;
  const [description, alt] = views[view];
  document.querySelector('#studio p').textContent = description;
  preview.alt = alt;
  preview.src = 'images/' + view + '.webp';
  if (!reducedMotion.matches) {
    preview.animate([{ opacity: .4, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], 340);
  }
});
document.querySelector('.screen').onclick = () => {
  const image = dialog.querySelector('img');
  image.src = preview.src;
  image.alt = preview.alt;
  dialog.showModal();
  dialog.scrollLeft = (dialog.scrollWidth - dialog.clientWidth) / 2;
};
dialog.onclick = () => dialog.close();

const tape = document.querySelector('.tape');
const landing = document.querySelector('.landing');
landing.onpointermove = event => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
  tape.style.setProperty('--x', (event.clientX / innerWidth - .5) * 12 + 'deg');
  tape.style.setProperty('--y', (.5 - event.clientY / innerHeight) * 14 + 'deg');
};
landing.onpointerleave = () => {
  tape.style.removeProperty('--x');
  tape.style.removeProperty('--y');
};

// Build a twisting magnetic ribbon from short cross-sections of a cubic curve.
// Each control point describes x, y and the signed width of the strip.
const ribbon = document.querySelector('#ribbon');
const loops = [
  [[220, 350, 14], [155, 97, 31], [354, -156, 34], [515, -108, 10],
    [664, -63, -24], [573, 151, -45], [522, 276, 20]],
  [[331, 475, 20], [283, 760, 14], [450, 876, -45], [704, 764, -22],
    [1030, 620, 50], [1041, 371, 30], [905, 435, 3],
    [745, 508, -58], [958, 890, -20], [1460, 428, 19]]
];

function paintRibbon() {
  ribbon.width = ribbon.clientWidth * Math.min(devicePixelRatio, 2);
  ribbon.height = ribbon.clientHeight * Math.min(devicePixelRatio, 2);
  const ctx = ribbon.getContext('2d');
  ctx.scale(ribbon.width / 1800, ribbon.height / (4000 / 3));
  ctx.translate(390, 1000 / 3);
  for (const points of loops) {
    let last = points[0];
    for (let i = 0; i < points.length - 1; i += 3) {
      const [a, b, c, d] = points.slice(i, i + 4);
      for (let step = 1; step <= 500; step++) {
        const t = step / 500;
        const u = 1 - t;
        const point = a.map((value, j) => value*u**3 + 3*b[j]*u*u*t + 3*c[j]*u*t*t + d[j]*t**3);
        const [x, y, width] = point;
        const angle = Math.atan2(y - last[1], x - last[0]);
        const glint = Math.pow(Math.abs(Math.sin(angle * 2 + .7)), 12);
        const shade = Math.round(17 + 57 * glint + (width < 0 ? 16 : 0));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const size = Math.abs(width) + 3;
        ctx.fillStyle = 'rgb(' + shade + ',' + (shade - 3) + ',' + (shade - 5) + ')';
        ctx.fillRect(-4, -size / 2, 6, size);
        ctx.fillStyle = '#ffffff44';
        ctx.fillRect(-4, -size / 2, 6, .6);
        ctx.restore();
        last = point;
      }
    }
  }
}
new ResizeObserver(paintRibbon).observe(ribbon);
