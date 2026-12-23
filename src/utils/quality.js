// Adaptive 3-tier graphics quality module (pure ES Module, zero external deps).

export const QUALITY_TIERS = Object.freeze(['high', 'medium', 'low']);

export const QUALITY_PRESETS = Object.freeze({
  high: Object.freeze({
    dprCap: 1.35,
    mobileDprCap: 1.15,
    bloomMode: 'half',
    bloomScale: 0.55,
    particleRatio: 1.0,
    enableExtraGlowPlanes: true
  }),
  medium: Object.freeze({
    dprCap: 1.05,
    mobileDprCap: 1.0,
    bloomMode: 'quarter',
    bloomScale: 0.28,
    particleRatio: 0.65,
    enableExtraGlowPlanes: true
  }),
  low: Object.freeze({
    dprCap: 0.8,
    mobileDprCap: 0.8,
    bloomMode: 'off',
    bloomScale: 0,
    particleRatio: 0.35,
    enableExtraGlowPlanes: false
  })
});

export function resolvePresetDprCap(preset, viewportWidth) {
  const safePreset = preset || QUALITY_PRESETS.high;
  return viewportWidth <= 600 ? safePreset.mobileDprCap : safePreset.dprCap;
}

const SOFTWARE_RENDERER_RE = /swiftshader|llvmpipe|software|mesa offscreen|microsoft basic render/i;
const WEAK_GPU_RE = /intel hd|uhd 6\d\d|adreno\s*(?:[345]\d\d|61\d)|mali-g5\d|mali-t\d+|powervr|apple a1[01]/i;

export function detectInitialQualityTier(gl) {
  // Priority 1: explicit URL query override (?quality=high|medium|low|auto)
  try {
    if (typeof window !== 'undefined' && window.location && window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const raw = (params.get('quality') || '').trim().toLowerCase();
      if (raw === 'high' || raw === 'medium' || raw === 'low') {
        return { tier: raw, forced: true, reason: 'url-param', renderer: null };
      }
    }
  } catch {}

  let rendererStr = null;
  try {
    if (gl && typeof gl.getExtension === 'function') {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) {
        const rawRenderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
        if (typeof rawRenderer === 'string' && rawRenderer.trim()) {
          rendererStr = rawRenderer.trim();
        }
      }
    }
  } catch {}

  if (rendererStr && SOFTWARE_RENDERER_RE.test(rendererStr)) {
    return { tier: 'low', forced: false, reason: 'software-renderer', renderer: rendererStr };
  }

  let score = 0;
  const reasons = [];

  let isMobile = false;
  try {
    const coarse = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
    const shortSide = typeof window !== 'undefined'
      ? Math.min(window.innerWidth || Infinity, window.innerHeight || Infinity)
      : Infinity;
    isMobile = Boolean(coarse || shortSide <= 768);
  } catch {}

  try {
    if (typeof navigator !== 'undefined') {
      if (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) {
        score += 1;
        reasons.push(`cores:${navigator.hardwareConcurrency}`);
      }
      // Do not penalize undefined deviceMemory (e.g. Safari/iOS).
      if (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 4) {
        score += 1;
        reasons.push(`mem:${navigator.deviceMemory}`);
      }
    }
  } catch {}

  if (rendererStr && WEAK_GPU_RE.test(rendererStr)) {
    score += 1;
    reasons.push('weak-gpu');
  }

  if (isMobile && reasons.length) {
    reasons.push('mobile');
  }

  const tier = score >= 2 ? 'low' : score === 1 ? 'medium' : 'high';
  return {
    tier,
    forced: false,
    reason: reasons.length ? reasons.join(',') : (isMobile ? 'mobile-default-high' : 'default-high'),
    renderer: rendererStr
  };
}

export function createAdaptiveQualityMonitor(options = {}) {
  const {
    initialTier = 'high',
    locked = false,
    onTierChange = null,
    warmupMs = 3000,
    windowMs = 2500,
    cooldownMs = 4500,
    lowFpsThreshold = 35,
    maxValidDt = 0.25
  } = options;

  let tier = Object.prototype.hasOwnProperty.call(QUALITY_PRESETS, initialTier)
    ? initialTier
    : 'high';
  const isLockedFlag = Boolean(locked);
  const samples = [];
  let startedAt = null;
  let cooldownUntil = 0;
  let lastAvgFps = null;

  function computeTrimmedAvgFps() {
    const n = samples.length;
    if (n === 0) return null;
    const dts = new Array(n);
    for (let i = 0; i < n; i++) dts[i] = samples[i].dt;
    dts.sort((a, b) => a - b);
    // Drop the worst 10% slowest frames to ignore isolated GC/compositor spikes.
    const trimCount = n >= 10 ? Math.floor(n * 0.1) : 0;
    const kept = n - trimCount;
    let sumDt = 0;
    for (let i = 0; i < kept; i++) sumDt += dts[i];
    const meanDt = sumDt / Math.max(kept, 1);
    return meanDt > 0 ? 1 / meanDt : null;
  }

  function resetSampleWindow(nowMs) {
    samples.length = 0;
    const refNow = Number.isFinite(nowMs)
      ? nowMs
      : (typeof performance !== 'undefined' ? performance.now() : 0);
    cooldownUntil = Math.max(cooldownUntil, refNow + 600);
  }

  function recordFrame(rawDt, nowMs) {
    if (typeof document !== 'undefined' && document.hidden) return false;
    if (!Number.isFinite(rawDt) || rawDt <= 0 || rawDt > maxValidDt) return false;

    const t = Number.isFinite(nowMs)
      ? nowMs
      : (typeof performance !== 'undefined' ? performance.now() : 0);

    if (startedAt === null) {
      startedAt = t;
    }

    samples.push({ t, dt: rawDt });
    const cutoff = t - windowMs;
    while (samples.length && samples[0].t < cutoff) {
      samples.shift();
    }

    lastAvgFps = computeTrimmedAvgFps();

    if (isLockedFlag || tier === 'low') return false;
    if (t - startedAt < warmupMs) return false;
    if (t < cooldownUntil) return false;
    if (samples.length < 15) return false;
    if (t - samples[0].t < windowMs * 0.85) return false;

    if (lastAvgFps !== null && lastAvgFps < lowFpsThreshold) {
      const prevTier = tier;
      const nextTier = prevTier === 'high' ? 'medium' : 'low';
      tier = nextTier;
      samples.length = 0;
      cooldownUntil = t + cooldownMs;
      if (typeof onTierChange === 'function') {
        onTierChange(nextTier, { prevTier, avgFps: lastAvgFps });
      }
      return true;
    }

    return false;
  }

  function setTier(nextTier) {
    if (!Object.prototype.hasOwnProperty.call(QUALITY_PRESETS, nextTier)) {
      return false;
    }
    const prevTier = tier;
    tier = nextTier;
    samples.length = 0;
    if (typeof onTierChange === 'function') {
      onTierChange(nextTier, { prevTier, manual: true });
    }
    return true;
  }

  return {
    recordFrame,
    resetSampleWindow,
    getTier: () => tier,
    setTier,
    getAvgFps: () => lastAvgFps,
    isLocked: () => isLockedFlag,
    getState: () => ({
      tier,
      locked: isLockedFlag,
      avgFps: lastAvgFps,
      sampleCount: samples.length,
      startedAt,
      cooldownUntil
    })
  };
}
