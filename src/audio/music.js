import { CONFIG } from '../config.js?v=ambience-2';

// Procedural Web Audio API fireplace warmth + crisp 3-voice wood crackle (~86% weight)
// with a subtle distant winter breeze behind closed glass (~14% weight).
// Strictly lazy-initialized on the first user gesture so frame 1 stays fast.
export function createMusicController() {
  const cfg = CONFIG.ambience;
  const BASE_FIRE_LPF_HZ = 185;
  const BASE_WIND_BPF_HZ = 460;

  let audioCtx = null;
  let masterGain = null;
  let compressor = null;
  let fireMixGain = null;
  let windMixGain = null;
  let fireLowpass = null;
  let windBedFilter = null;
  let crackleBusGain = null;
  let pinkNoiseBuffer = null;
  let whiteNoiseBuffer = null;

  let crackleTimer = null;
  let suspendTimer = null;
  let clusterRemaining = 0;
  let crackleSpawnCount = 0;
  const crackleCounts = { spark: 0, snap: 0, pop: 0 };

  let enabled = false;
  let starting = false;
  let userPaused = false;
  let suspendedByVisibility = false;

  let currentFireMix = 1.0;
  let currentWindMix = 1.0;
  let currentCrackleFactor = 1.0;

  const unlockEvents = ['pointerdown', 'click', 'keydown', 'touchstart'];
  const soundButton = document.getElementById('music-btn');
  const soundLabel = soundButton ? soundButton.querySelector('.label') : null;

  function clampVal(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }

  function updateSoundButton(isOn) {
    if (!soundButton) return;
    soundButton.setAttribute('aria-pressed', String(isOn));
    const label = isOn
      ? 'Toggle fireplace & wind sound (On)'
      : 'Toggle fireplace & wind sound (Off)';
    soundButton.setAttribute('aria-label', label);
    soundButton.title = 'Toggle fireplace & wind sound';
  }

  function applyLoopCrossfade(samples, fadeSamples) {
    const len = samples.length;
    const n = Math.min(fadeSamples, Math.floor(len * 0.25));
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const headWeight = Math.sin(t * Math.PI * 0.5);
      const tailWeight = Math.cos(t * Math.PI * 0.5);
      samples[i] = samples[i] * headWeight + samples[len - n + i] * tailWeight;
    }
    return len - n;
  }

  function createPinkNoiseBuffer(ctx, durationSec = 5.5) {
    const fadeSec = 0.25;
    const sr = ctx.sampleRate;
    const rawLen = Math.floor(sr * (durationSec + fadeSec));
    const fadeSamples = Math.floor(sr * fadeSec);
    const raw = new Float32Array(rawLen);

    // Paul Kellet 7-pole pink noise filter
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let maxAbs = 0;
    for (let i = 0; i < rawLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const val = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
      raw[i] = val;
      const a = Math.abs(val);
      if (a > maxAbs) maxAbs = a;
    }

    const norm = maxAbs > 1e-6 ? 0.65 / maxAbs : 1;
    for (let i = 0; i < rawLen; i++) raw[i] *= norm;

    const finalLen = applyLoopCrossfade(raw, fadeSamples);
    const buffer = ctx.createBuffer(1, finalLen, sr);
    buffer.getChannelData(0).set(raw.subarray(0, finalLen));
    return buffer;
  }

  function createWhiteNoiseBuffer(ctx, durationSec = 2.5) {
    const fadeSec = 0.15;
    const sr = ctx.sampleRate;
    const rawLen = Math.floor(sr * (durationSec + fadeSec));
    const fadeSamples = Math.floor(sr * fadeSec);
    const raw = new Float32Array(rawLen);

    for (let i = 0; i < rawLen; i++) {
      raw[i] = (Math.random() * 2 - 1) * 0.85;
    }

    const finalLen = applyLoopCrossfade(raw, fadeSamples);
    const buffer = ctx.createBuffer(1, finalLen, sr);
    buffer.getChannelData(0).set(raw.subarray(0, finalLen));
    return buffer;
  }

  function createLfo(ctx, freqHz, depth, targetParam) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, ctx.currentTime);
    g.gain.setValueAtTime(depth, ctx.currentTime);
    osc.connect(g);
    g.connect(targetParam);
    osc.start();
    return osc;
  }

  function applySpatialTargets(now, timeConstant = 0.3) {
    if (!audioCtx || !fireMixGain || !windMixGain) return;
    const fireGain = cfg.baseFireWeight * currentFireMix;
    const windGain = cfg.baseWindWeight * currentWindMix;
    fireMixGain.gain.setTargetAtTime(fireGain, now, timeConstant);
    windMixGain.gain.setTargetAtTime(windGain, now, timeConstant);
    if (fireLowpass) {
      fireLowpass.frequency.setTargetAtTime(
        BASE_FIRE_LPF_HZ * (0.90 + 0.10 * currentFireMix),
        now,
        timeConstant
      );
    }
    if (windBedFilter) {
      windBedFilter.frequency.setTargetAtTime(
        BASE_WIND_BPF_HZ * (0.94 + 0.06 * currentWindMix),
        now,
        timeConstant
      );
    }
  }

  function ensureAudioGraph() {
    if (audioCtx) return true;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      if (soundButton) {
        soundButton.disabled = true;
        soundButton.title = 'Web Audio is not supported in this browser.';
      }
      if (soundLabel) soundLabel.textContent = 'Unavailable';
      removeUnlockListeners();
      return false;
    }

    audioCtx = new AudioContextClass();
    const now = audioCtx.currentTime;

    // 2 shared seamless buffers created lazily on first user gesture
    pinkNoiseBuffer = createPinkNoiseBuffer(audioCtx, 5.5);
    whiteNoiseBuffer = createWhiteNoiseBuffer(audioCtx, 2.5);

    // Master chain with generous headroom so quiet hearth bed never compresses crackle pops
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);

    compressor = audioCtx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-8, now);
    compressor.knee.setValueAtTime(12, now);
    compressor.ratio.setValueAtTime(2.5, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.16, now);

    masterGain.connect(compressor);
    compressor.connect(audioCtx.destination);

    // --- Layer 1: Cozy Fireplace Hearth Bed (~86% base weight) ---
    fireMixGain = audioCtx.createGain();
    fireMixGain.gain.setValueAtTime(cfg.baseFireWeight * currentFireMix, now);
    fireMixGain.connect(masterGain);

    // Warm hearth bed (highpass 90 Hz cuts muddy sub rumble, lowpass 185 Hz keeps warmth)
    const fireLowSrc = audioCtx.createBufferSource();
    fireLowSrc.buffer = pinkNoiseBuffer;
    fireLowSrc.loop = true;

    const fireHighpass = audioCtx.createBiquadFilter();
    fireHighpass.type = 'highpass';
    fireHighpass.frequency.setValueAtTime(90, now);
    fireHighpass.Q.setValueAtTime(0.7, now);

    fireLowpass = audioCtx.createBiquadFilter();
    fireLowpass.type = 'lowpass';
    fireLowpass.frequency.setValueAtTime(BASE_FIRE_LPF_HZ, now);
    fireLowpass.Q.setValueAtTime(0.8, now);

    const fireLowGain = audioCtx.createGain();
    fireLowGain.gain.setValueAtTime(0.22, now);

    fireLowSrc.connect(fireHighpass);
    fireHighpass.connect(fireLowpass);
    fireLowpass.connect(fireLowGain);
    fireLowGain.connect(fireMixGain);
    fireLowSrc.start(now, 0);

    // Soft mid flame body (offset 1.1s for decorrelation)
    const fireMidSrc = audioCtx.createBufferSource();
    fireMidSrc.buffer = pinkNoiseBuffer;
    fireMidSrc.loop = true;

    const fireMidBand = audioCtx.createBiquadFilter();
    fireMidBand.type = 'bandpass';
    fireMidBand.frequency.setValueAtTime(390, now);
    fireMidBand.Q.setValueAtTime(1.45, now);

    const fireMidGain = audioCtx.createGain();
    fireMidGain.gain.setValueAtTime(0.075, now);

    fireMidSrc.connect(fireMidBand);
    fireMidBand.connect(fireMidGain);
    fireMidGain.connect(fireMixGain);
    fireMidSrc.start(now, 1.1);

    // Irregular flame flutter LFOs (quick organic flicker, no slow ocean-wave swell)
    createLfo(audioCtx, 0.67, 26, fireLowpass.frequency);
    createLfo(audioCtx, 1.43, 0.035, fireLowGain.gain);
    createLfo(audioCtx, 1.92, 52, fireMidBand.frequency);
    createLfo(audioCtx, 1.17, 0.018, fireMidGain.gain);

    // Delicate dry ember wood sizzle (very subtle warmth, zero hiss)
    const fireSizzleSrc = audioCtx.createBufferSource();
    fireSizzleSrc.buffer = whiteNoiseBuffer;
    fireSizzleSrc.loop = true;

    const fireSizzleFilter = audioCtx.createBiquadFilter();
    fireSizzleFilter.type = 'highpass';
    fireSizzleFilter.frequency.setValueAtTime(3600, now);
    fireSizzleFilter.Q.setValueAtTime(0.7, now);

    const fireSizzleGain = audioCtx.createGain();
    fireSizzleGain.gain.setValueAtTime(0.008, now);

    fireSizzleSrc.connect(fireSizzleFilter);
    fireSizzleFilter.connect(fireSizzleGain);
    fireSizzleGain.connect(fireMixGain);
    fireSizzleSrc.start(now, 0.3);

    // Dedicated bus for 3-voice wood crackle & pop transients
    crackleBusGain = audioCtx.createGain();
    crackleBusGain.gain.setValueAtTime(1.0, now);
    crackleBusGain.connect(fireMixGain);

    // --- Layer 3: Subtle Winter Breeze Behind Closed Glass (~14% base weight) ---
    windMixGain = audioCtx.createGain();
    windMixGain.gain.setValueAtTime(cfg.baseWindWeight * currentWindMix, now);
    windMixGain.connect(masterGain);

    const windSrc = audioCtx.createBufferSource();
    windSrc.buffer = pinkNoiseBuffer;
    windSrc.loop = true;

    const windHighpass = audioCtx.createBiquadFilter();
    windHighpass.type = 'highpass';
    windHighpass.frequency.setValueAtTime(200, now);
    windHighpass.Q.setValueAtTime(0.7, now);

    windBedFilter = audioCtx.createBiquadFilter();
    windBedFilter.type = 'bandpass';
    windBedFilter.frequency.setValueAtTime(BASE_WIND_BPF_HZ, now);
    windBedFilter.Q.setValueAtTime(2.7, now);

    const windLowpass = audioCtx.createBiquadFilter();
    windLowpass.type = 'lowpass';
    windLowpass.frequency.setValueAtTime(820, now);
    windLowpass.Q.setValueAtTime(0.7, now);

    const windBedGain = audioCtx.createGain();
    windBedGain.gain.setValueAtTime(0.16, now);

    windSrc.connect(windHighpass);
    windHighpass.connect(windBedFilter);
    windBedFilter.connect(windLowpass);
    windLowpass.connect(windBedGain);
    windBedGain.connect(windMixGain);
    windSrc.start(now, 2.3);

    // Ultra-slow, narrow breeze LFOs (~18s and ~21s — no ocean-wave swell)
    createLfo(audioCtx, 0.055, 48, windBedFilter.frequency);
    createLfo(audioCtx, 0.047, 0.035, windBedGain.gain);

    applySpatialTargets(now, 0.05);
    return true;
  }

  function clearCrackleTimer() {
    if (crackleTimer !== null) {
      window.clearTimeout(crackleTimer);
      crackleTimer = null;
    }
  }

  function spawnCracklePop() {
    if (!audioCtx || !whiteNoiseBuffer || !crackleBusGain || audioCtx.state !== 'running') {
      return;
    }

    const now = audioCtx.currentTime;
    const roll = Math.random();
    const factor = clampVal(currentCrackleFactor, 0.75, 1.45);

    let voice;
    let durationSec;
    let attackSec;
    let freqHz;
    let qVal;
    let peakGain;

    if (roll < 0.58) {
      // Voice 1: crispy spark (frequent, bright crisp snap)
      voice = 'spark';
      durationSec = 0.0025 + Math.random() * 0.0035;
      attackSec = 0.0004;
      freqHz = 2800 + Math.random() * 3200;
      qVal = 1.4 + Math.random() * 0.8;
      peakGain = (0.55 + Math.random() * 0.40) * factor;
    } else if (roll < 0.86) {
      // Voice 2: wood snap (mid crisp crack)
      voice = 'snap';
      durationSec = 0.006 + Math.random() * 0.009;
      attackSec = 0.0007;
      freqHz = 1200 + Math.random() * 1600;
      qVal = 1.6 + Math.random() * 1.2;
      peakGain = (0.48 + Math.random() * 0.37) * factor;
    } else {
      // Voice 3: warm log pop (low hollow thump)
      voice = 'pop';
      durationSec = 0.016 + Math.random() * 0.020;
      attackSec = 0.0015;
      freqHz = 240 + Math.random() * 340;
      qVal = 2.0 + Math.random() * 1.2;
      peakGain = (0.42 + Math.random() * 0.28) * factor;
    }

    const maxOffset = Math.max(0.05, whiteNoiseBuffer.duration - durationSec - 0.02);
    const offset = Math.random() * maxOffset;

    const src = audioCtx.createBufferSource();
    src.buffer = whiteNoiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freqHz, now);
    filter.Q.setValueAtTime(qVal, now);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peakGain, now + attackSec);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(filter);
    filter.connect(env);
    env.connect(crackleBusGain);

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      env.disconnect();
    };

    crackleSpawnCount += 1;
    crackleCounts[voice] += 1;
    src.start(now, offset, durationSec + 0.006);
    src.stop(now + durationSec + 0.006);
  }

  function scheduleNextCrackle() {
    clearCrackleTimer();
    if (!enabled || document.hidden || !audioCtx || audioCtx.state !== 'running') {
      return;
    }

    let delayMs;
    if (clusterRemaining > 0) {
      clusterRemaining -= 1;
      delayMs = 28 + Math.random() * 87;
    } else {
      const slowWave = 0.5 + 0.5 * Math.sin(performance.now() * 0.00105); // ~6.0s flare/lull
      const density = clampVal(currentCrackleFactor * (0.78 + slowWave * 0.50), 0.65, 1.85);
      if (Math.random() < 0.56) {
        clusterRemaining = 1 + Math.floor(Math.random() * 4); // 2-5 snaps per lively burst
      }
      delayMs = (180 + Math.random() * 770) / density;
    }

    crackleTimer = window.setTimeout(() => {
      crackleTimer = null;
      if (!enabled || document.hidden || !audioCtx || audioCtx.state !== 'running') return;
      spawnCracklePop();
      scheduleNextCrackle();
    }, delayMs);
  }

  async function startMusic({ silentIfBlocked = false } = {}) {
    if (enabled || starting) return;
    starting = true;

    try {
      if (!ensureAudioGraph()) return;

      if (suspendTimer !== null) {
        window.clearTimeout(suspendTimer);
        suspendTimer = null;
      }

      if (audioCtx.state !== 'running') {
        await audioCtx.resume();
      }
      if (audioCtx.state !== 'running') {
        throw new Error('AudioContext did not resume.');
      }
      if (userPaused) return;

      enabled = true;
      suspendedByVisibility = false;
      updateSoundButton(true);

      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.setTargetAtTime(cfg.masterVolume, now, cfg.fadeInSeconds / 3);
      applySpatialTargets(now, 0.25);

      scheduleNextCrackle();
      removeUnlockListeners();
    } catch (error) {
      enabled = false;
      updateSoundButton(false);
      if (!silentIfBlocked && soundButton) {
        soundButton.title = `Unable to start sound: ${error.message}`;
      }
    } finally {
      starting = false;
    }
  }

  function stopMusic() {
    enabled = false;
    suspendedByVisibility = false;
    clearCrackleTimer();
    updateSoundButton(false);

    if (!audioCtx || !masterGain) return;

    const now = audioCtx.currentTime;
    const fadeEnd = now + cfg.fadeOutSeconds;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    masterGain.gain.linearRampToValueAtTime(0.0001, fadeEnd);

    if (suspendTimer !== null) {
      window.clearTimeout(suspendTimer);
    }
    suspendTimer = window.setTimeout(async () => {
      suspendTimer = null;
      if (!enabled && audioCtx && audioCtx.state === 'running') {
        try {
          await audioCtx.suspend();
        } catch (error) {
          if (soundButton) {
            soundButton.title = `Unable to pause sound: ${error.message}`;
          }
        }
      }
    }, Math.round(cfg.fadeOutSeconds * 1000) + 40);
  }

  function handleVisibilityChange() {
    if (!audioCtx) return;
    if (document.hidden) {
      clearCrackleTimer();
      if (enabled && audioCtx.state === 'running') {
        suspendedByVisibility = true;
        audioCtx.suspend().catch(() => {});
      }
    } else if (enabled && !userPaused && suspendedByVisibility) {
      suspendedByVisibility = false;
      audioCtx.resume().then(() => {
        if (enabled && !document.hidden && audioCtx.state === 'running') {
          scheduleNextCrackle();
        }
      }).catch(() => {});
    }
  }

  function removeUnlockListeners() {
    for (const eventName of unlockEvents) {
      window.removeEventListener(eventName, handleUnlock);
    }
  }

  function handleUnlock(event) {
    if (event.target instanceof Element && event.target.closest('#music-btn')) {
      return;
    }
    if (!enabled && !userPaused) {
      void startMusic({ silentIfBlocked: true });
    }
  }

  function updateSpatialMix({ fireMix = 1.0, windMix = 1.0 } = {}) {
    currentFireMix = clampVal(fireMix, 0.75, 1.45);
    currentWindMix = clampVal(windMix, 0.80, 2.15);
    currentCrackleFactor = clampVal(currentFireMix, 0.75, 1.45);
    if (audioCtx && audioCtx.state === 'running') {
      applySpatialTargets(audioCtx.currentTime, 0.3);
    }
  }

  function getDebugState() {
    return {
      initialized: Boolean(audioCtx),
      enabled,
      userPaused,
      state: audioCtx ? audioCtx.state : 'uninitialized',
      fireMix: Number(currentFireMix.toFixed(3)),
      windMix: Number(currentWindMix.toFixed(3)),
      fireGain: Number((cfg.baseFireWeight * currentFireMix).toFixed(3)),
      windGain: Number((cfg.baseWindWeight * currentWindMix).toFixed(3)),
      crackleFactor: Number(currentCrackleFactor.toFixed(3)),
      crackleTimerActive: crackleTimer !== null,
      crackleSpawnCount,
      crackleCounts: { ...crackleCounts }
    };
  }

  for (const eventName of unlockEvents) {
    window.addEventListener(eventName, handleUnlock);
  }
  document.addEventListener('visibilitychange', handleVisibilityChange);

  if (soundButton) {
    updateSoundButton(false);
    soundButton.addEventListener('click', () => {
      if (enabled) {
        userPaused = true;
        stopMusic();
      } else {
        userPaused = false;
        void startMusic();
      }
    });
  }

  return {
    startMusic,
    stopMusic,
    getAudioContext: () => audioCtx,
    updateSpatialMix,
    getDebugState
  };
}
