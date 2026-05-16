let audioContext = null;

function ctx() {
  if (audioContext) return audioContext;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  audioContext = new AudioCtx();
  return audioContext;
}

export async function ensureAudioReady() {
  const c = ctx();
  if (c.state === 'suspended') await c.resume();
}

function beep({ frequency = 660, durationMs = 90, volume = 0.6, type = 'sine' }) {
  const c = ctx();
  const osc = c.createOscillator();
  const gain = c.createGain();

  osc.type = type;
  osc.frequency.value = frequency;

  const now = c.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.01);
  gain.gain.linearRampToValueAtTime(0.0001, now + durationMs / 1000);

  osc.connect(gain);
  gain.connect(c.destination);

  osc.start(now);
  osc.stop(now + durationMs / 1000);
}

export const Sounds = {
  messageIn: ({ volume = 0.6 } = {}) => beep({ frequency: 880, durationMs: 70, volume, type: 'triangle' }),
  messageOut: ({ volume = 0.5 } = {}) => beep({ frequency: 520, durationMs: 55, volume, type: 'sine' }),
  error: ({ volume = 0.6 } = {}) => beep({ frequency: 220, durationMs: 160, volume, type: 'square' }),
};

export function startRingtone({ volume = 0.45 } = {}) {
  const c = ctx();
  let stopped = false;
  let timer = null;

  const tick = () => {
    if (stopped) return;
    beep({ frequency: 523.25, durationMs: 140, volume, type: 'sine' });
    setTimeout(() => {
      if (stopped) return;
      beep({ frequency: 659.25, durationMs: 140, volume, type: 'sine' });
    }, 160);
    timer = setTimeout(tick, 900);
  };

  tick();

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    try {
      if (c.state === 'running') c.resume();
    } catch {}
  };
}

