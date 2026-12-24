import { CONFIG } from '../config.js?v=fire-only-1';

// Procedural Web Audio API warm fireplace hearth bed + 3-voice wood crackling.
// Strictly lazy-initialized on the first user gesture so initial frame 1 stays fast.
export function createMusicController() {
  const cfg = CONFIG.ambience;
  const BASE_FIRE_LPF_HZ = 185;

  let audioCtx = null;
  let masterGain = null;
  let limiter = null;
  let fireMixGain = null;
  let fireLowpass = null;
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
    soundButton.setAttribute('aria-label', 'Toggle fireplace sound');
    soundButton.title = 'Toggle fireplace sound';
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

  function createLfo(ctx, freqHz, depth, targetParam, startTime = ctx.currentTime) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, startTime);
    g.gain.setValueAtTime(depth, startTime);
    osc.connect(g);
    g.connect(targetParam);
    osc.start(startTime);
    return osc;
  }

  function buildFireplaceNodes(ctx, pinkBuf, whiteBuf, startTime, initialFireMix) {
    const outMaster = ctx.createGain();
    outMaster.gain.setValueAtTime(0.0001, startTime);

    // Peak-only soft limiter so quiet hearth bed stays uncompressed and overlapping pops never clip
    const outLimiter = ctx.createDynamicsCompressor();
    outLimiter.threshold.setValueAtTime(-3.5, startTime);
    outLimiter.knee.setValueAtTime(6, startTime);
    outLimiter.ratio.setValueAtTime(4, startTime);
    outLimiter.attack.setValueAtTime(0.003, startTime);
    outLimiter.release.setValueAtTime(0.06, startTime);

    outMaster.connect(outLimiter);
    outLimiter.connect(ctx.destination);

    const mixGain = ctx.createGain();
    mixGain.gain.setValueAtTime(cfg.baseFireWeight * initialFireMix, startTime);
    mixGain.connect(outMaster);

    // Warm low hearth bed (highpass 90 Hz cuts muddy sub rumble, lowpass 185 Hz keeps warmth)
    const fireLowSrc = ctx.createBufferSource();
    fireLowSrc.buffer = pinkBuf;
    fireLowSrc.loop = true;

    const fireHighpass = ctx.createBiquadFilter();
    fireHighpass.type = 'highpass';
    fireHighpass.frequency.setValueAtTime(90, startTime);
    fireHighpass.Q.setValueAtTime(0.7, startTime);

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(BASE_FIRE_LPF_HZ * (0.90 + 0.10 * initialFireMix), startTime);
    lowpass.Q.setValueAtTime(0.8, startTime);

    const fireLowGain = ctx.createGain();
    fireLowGain.gain.setValueAtTime(0.22, startTime);

    fireLowSrc.connect(fireHighpass);
    fireHighpass.connect(lowpass);
    lowpass.connect(fireLowGain);
    fireLowGain.connect(mixGain);
    fireLowSrc.start(startTime, 0);

    // Soft mid flame body (offset 1.1s for decorrelation)
    const fireMidSrc = ctx.createBufferSource();
    fireMidSrc.buffer = pinkBuf;
    fireMidSrc.loop = true;

    const fireMidBand = ctx.createBiquadFilter();
    fireMidBand.type = 'bandpass';
    fireMidBand.frequency.setValueAtTime(390, startTime);
    fireMidBand.Q.setValueAtTime(1.45, startTime);

    const fireMidGain = ctx.createGain();
    fireMidGain.gain.setValueAtTime(0.075, startTime);

    fireMidSrc.connect(fireMidBand);
    fireMidBand.connect(fireMidGain);
    fireMidGain.connect(mixGain);
    fireMidSrc.start(startTime, 1.1);

    // Irregular flame flutter LFOs (no slow ocean-wave swell)
    createLfo(ctx, 0.67, 26, lowpass.frequency, startTime);
    createLfo(ctx, 1.43, 0.035, fireLowGain.gain, startTime);
    createLfo(ctx, 1.92, 52, fireMidBand.frequency, startTime);
    createLfo(ctx, 1.17, 0.018, fireMidGain.gain, startTime);

    // Delicate dry ember sizzle (minimal high sheen)
    const fireSizzleSrc = ctx.createBufferSource();
    fireSizzleSrc.buffer = whiteBuf;
    fireSizzleSrc.loop = true;

    const fireSizzleFilter = ctx.createBiquadFilter();
    fireSizzleFilter.type = 'highpass';
    fireSizzleFilter.frequency.setValueAtTime(3600, startTime);
    fireSizzleFilter.Q.setValueAtTime(0.7, startTime);

    const fireSizzleGain = ctx.createGain();
    fireSizzleGain.gain.setValueAtTime(0.008, startTime);

    fireSizzleSrc.connect(fireSizzleFilter);
    fireSizzleFilter.connect(fireSizzleGain);
    fireSizzleGain.connect(mixGain);
    fireSizzleSrc.start(startTime, 0.3);

    // Dedicated bus for 3-voice wood crackle & pop transients
    const cBus = ctx.createGain();
    cBus.gain.setValueAtTime(1.0, startTime);
    cBus.connect(mixGain);

    return {
      masterGain: outMaster,
      limiter: outLimiter,
      fireMixGain: mixGain,
      fireLowpass: lowpass,
      crackleBusGain: cBus
    };
  }

  function applySpatialTargets(now, timeConstant = 0.3) {
    if (!audioCtx || !fireMixGain) return;
    fireMixGain.gain.setTargetAtTime(cfg.baseFireWeight * currentFireMix, now, timeConstant);
    if (fireLowpass) {
      fireLowpass.frequency.setTargetAtTime(
        BASE_FIRE_LPF_HZ * (0.90 + 0.10 * currentFireMix),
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
    pinkNoiseBuffer = createPinkNoiseBuffer(audioCtx, 5.5);
    whiteNoiseBuffer = createWhiteNoiseBuffer(audioCtx, 2.5);

    const nodes = buildFireplaceNodes(
      audioCtx,
      pinkNoiseBuffer,
      whiteNoiseBuffer,
      audioCtx.currentTime,
      currentFireMix
    );
    masterGain = nodes.masterGain;
    limiter = nodes.limiter;
    fireMixGain = nodes.fireMixGain;
    fireLowpass = nodes.fireLowpass;
    crackleBusGain = nodes.crackleBusGain;
    return true;
  }

  function triggerCrackleVoice(ctx, buf, bus, startTime, voiceSpec, factor, rng = Math.random) {
    const durationSec = voiceSpec.durationSec;
    const maxOffset = Math.max(0.05, buf.duration - durationSec - 0.02);
    const offset = rng() * maxOffset;

    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(voiceSpec.freqHz, startTime);
    filter.Q.setValueAtTime(voiceSpec.qVal, startTime);

    const peakGain = voiceSpec.peakBase * factor;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + voiceSpec.attackSec);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + durationSec);

    src.connect(filter);
    filter.connect(env);
    env.connect(bus);

    src.onended = () => {
      src.disconnect();
      filter.disconnect();
      env.disconnect();
    };

    src.start(startTime, offset, durationSec + 0.006);
    src.stop(startTime + durationSec + 0.006);
  }

  function pickCrackleSpec(rng = Math.random) {
    const roll = rng();
    if (roll < 0.56) {
      // Voice 1: crispy spark (2-6 ms, 2.6-6.2 kHz)
      return {
        voice: 'spark',
        durationSec: 0.002 + rng() * 0.004,
        attackSec: 0.0004,
        freqHz: 2600 + rng() * 3600,
        qVal: 1.4 + rng() * 0.8,
        peakBase: 0.52 + rng() * 0.36
      };
    }
    if (roll < 0.86) {
      // Voice 2: dry wood snap (6-18 ms, 1.0-2.6 kHz)
      return {
        voice: 'snap',
        durationSec: 0.006 + rng() * 0.012,
        attackSec: 0.0007,
        freqHz: 1000 + rng() * 1600,
        qVal: 1.6 + rng() * 1.2,
        peakBase: 0.46 + rng() * 0.34,
        doublePop: rng() < 0.30
      };
    }
    // Voice 3: warm low log pop (15-35 ms, 180-360 Hz)
    return {
      voice: 'pop',
      durationSec: 0.015 + rng() * 0.020,
      attackSec: 0.0015,
      freqHz: 180 + rng() * 180,
      qVal: 2.0 + rng() * 1.2,
      peakBase: 0.40 + rng() * 0.25
    };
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
    const factor = clampVal(currentCrackleFactor, 0.72, 1.38);
    const spec = pickCrackleSpec(Math.random);
    triggerCrackleVoice(audioCtx, whiteNoiseBuffer, crackleBusGain, now, spec, factor, Math.random);
    crackleSpawnCount += 1;
    crackleCounts[spec.voice] += 1;

    if (spec.doublePop) {
      const echoOffset = 0.035 + Math.random() * 0.030;
      const echoSpec = {
        ...spec,
        durationSec: Math.max(0.004, spec.durationSec * 0.75),
        peakBase: spec.peakBase * 0.62,
        doublePop: false
      };
      triggerCrackleVoice(
        audioCtx,
        whiteNoiseBuffer,
        crackleBusGain,
        now + echoOffset,
        echoSpec,
        factor,
        Math.random
      );
      crackleSpawnCount += 1;
      crackleCounts.snap += 1;
    }
  }

  function scheduleNextCrackle() {
    clearCrackleTimer();
    if (!enabled || document.hidden || !audioCtx || audioCtx.state !== 'running') {
      return;
    }

    let delayMs;
    if (clusterRemaining > 0) {
      clusterRemaining -= 1;
      delayMs = 28 + Math.random() * 67;
    } else {
      const slowWave = 0.5 + 0.5 * Math.sin(performance.now() * 0.00114); // ~5.5s flare/lull
      const density = clampVal(currentCrackleFactor * (0.85 + slowWave * 0.45), 0.72, 1.80);
      if (Math.random() < 0.62) {
        clusterRemaining = 1 + Math.floor(Math.random() * 4); // 2-5 snaps per burst
      }
      delayMs = (140 + Math.random() * 380) / density;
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

  function updateSpatialMix({ fireMix = 1.0 } = {}) {
    currentFireMix = clampVal(fireMix, 0.72, 1.38);
    currentCrackleFactor = clampVal(currentFireMix, 0.72, 1.38);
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
      fireGain: Number((cfg.baseFireWeight * currentFireMix).toFixed(3)),
      crackleFactor: Number(currentCrackleFactor.toFixed(3)),
      crackleTimerActive: crackleTimer !== null,
      crackleSpawnCount,
      crackleCounts: { ...crackleCounts }
    };
  }

  // Deterministic OfflineAudioContext measurement helper (zero cost unless explicitly called)
  async function measureOffline(fireMix = 1.0, durationSec = 4.0) {
    const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtx) return null;
    const sr = 44100;
    const length = Math.floor(sr * durationSec);
    const mix = clampVal(fireMix, 0.72, 1.38);

    const makeSeeded = (seed) => {
      let s = seed >>> 0;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    };
    const toDb = (val) => (val > 1e-9 ? Number((20 * Math.log10(val)).toFixed(2)) : -120);

    // Render bed-only pass to measure true fireBedRmsDb
    const bedCtx = new OfflineCtx(1, length, sr);
    const pBuf = createPinkNoiseBuffer(bedCtx, 5.5);
    const wBuf = createWhiteNoiseBuffer(bedCtx, 2.5);
    const bedNodes = buildFireplaceNodes(bedCtx, pBuf, wBuf, 0, mix);
    bedNodes.masterGain.gain.setValueAtTime(cfg.masterVolume, 0);
    const bedRendered = await bedCtx.startRendering();
    const bedData = bedRendered.getChannelData(0);
    let bedSumSq = 0;
    for (let i = 0; i < bedData.length; i++) bedSumSq += bedData[i] * bedData[i];
    const fireBedRms = Math.sqrt(bedSumSq / Math.max(1, bedData.length));

    // Render full pass (bed + deterministic 3-voice crackle schedule)
    const fullCtx = new OfflineCtx(1, length, sr);
    const pBuf2 = createPinkNoiseBuffer(fullCtx, 5.5);
    const wBuf2 = createWhiteNoiseBuffer(fullCtx, 2.5);
    const fullNodes = buildFireplaceNodes(fullCtx, pBuf2, wBuf2, 0, mix);
    fullNodes.masterGain.gain.setValueAtTime(cfg.masterVolume, 0);

    const rng = makeSeeded(20261224);
    let t = 0.08;
    let burst = 0;
    let crackleCount = 0;
    const counts = { spark: 0, snap: 0, pop: 0 };
    while (t < durationSec - 0.08) {
      const spec = pickCrackleSpec(rng);
      triggerCrackleVoice(fullCtx, wBuf2, fullNodes.crackleBusGain, t, spec, mix, rng);
      crackleCount += 1;
      counts[spec.voice] += 1;
      if (spec.doublePop && t + 0.06 < durationSec - 0.05) {
        const echoOffset = 0.035 + rng() * 0.030;
        triggerCrackleVoice(
          fullCtx,
          wBuf2,
          fullNodes.crackleBusGain,
          t + echoOffset,
          { ...spec, durationSec: Math.max(0.004, spec.durationSec * 0.75), peakBase: spec.peakBase * 0.62, doublePop: false },
          mix,
          rng
        );
        crackleCount += 1;
        counts.snap += 1;
      }
      if (burst > 0) {
        burst -= 1;
        t += 0.028 + rng() * 0.067;
      } else {
        const slowWave = 0.5 + 0.5 * Math.sin(t * 1.14);
        const density = clampVal(mix * (0.85 + slowWave * 0.45), 0.72, 1.80);
        if (rng() < 0.62) burst = 1 + Math.floor(rng() * 4);
        t += (0.14 + rng() * 0.38) / density;
      }
    }

    const fullRendered = await fullCtx.startRendering();
    const fullData = fullRendered.getChannelData(0);
    let maxPeak = 0;
    let cracklePeak = 0;
    for (let i = 0; i < fullData.length; i++) {
      const absFull = Math.abs(fullData[i]);
      if (absFull > maxPeak) maxPeak = absFull;
      const absDiff = Math.abs(fullData[i] - bedData[i]);
      if (absDiff > cracklePeak) cracklePeak = absDiff;
    }

    return {
      fireMix: Number(mix.toFixed(3)),
      durationSec,
      fireBedRmsDb: toDb(fireBedRms),
      cracklePeakDb: toDb(cracklePeak),
      maxPeakDb: toDb(maxPeak),
      crackleCount,
      counts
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
    getDebugState,
    measureOffline
  };
}
