import * as THREE from 'three';
import { CONFIG, TWO_PI } from '../config.js?v=fire-only-1';

// =========================================================================
// Hàm Toán học & Easing (GIỮ NGUYÊN)
// =========================================================================
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function smoothstepJS(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function createSeededRandom(seed = 20251225) {
  let s = seed >>> 0;
  return function rand() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function easeOutCubic(x) {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(x) {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutBack(x, overshoot = 1.48) {
  const t = clamp(x, 0, 1);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c3 = overshoot + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + overshoot * Math.pow(t - 1, 2);
}

export function getTreeRadiusAtH(h) {
  const clampedH = clamp(h, 0, 1);
  const cone = Math.pow(1 - clampedH, 0.87);
  const tierWave = 1 + 0.045 * Math.sin(clampedH * 25.0);
  return CONFIG.baseRadius * cone * tierWave;
}

export function getTreeYAtH(h) {
  return CONFIG.foliageStartY + clamp(h, 0, 1) * (CONFIG.treeHeight - CONFIG.foliageStartY);
}

export const MAX_SPIRAL_H = 0.935;
export function getRawSpiralPoint(tParam, radiusOffset = 0.03, target = new THREE.Vector3()) {
  const t = clamp(tParam, 0, 1);
  const h = t * MAX_SPIRAL_H;
  const y = getTreeYAtH(h);
  const r = getTreeRadiusAtH(h) + radiusOffset * (1 - 0.5 * h);
  const theta = t * CONFIG.turns * TWO_PI;
  target.set(Math.sin(theta) * r, y, Math.cos(theta) * r);
  return target;
}

export const SPIRAL_SAMPLES = 400;
const spiralSamplePts = [];
for (let i = 0; i <= SPIRAL_SAMPLES; i++) {
  spiralSamplePts.push(getRawSpiralPoint(i / SPIRAL_SAMPLES, 0.025));
}
export const masterSpiralCurve = new THREE.CatmullRomCurve3(spiralSamplePts);
export const spiralArcLengths = masterSpiralCurve.getLengths(SPIRAL_SAMPLES);
export const totalSpiralLength = spiralArcLengths[SPIRAL_SAMPLES] || 1;

export function mapTToArcU(tParam) {
  const f = clamp(tParam, 0, 1) * SPIRAL_SAMPLES;
  const idx = Math.min(Math.floor(f), SPIRAL_SAMPLES - 1);
  const frac = f - idx;
  return THREE.MathUtils.lerp(spiralArcLengths[idx], spiralArcLengths[idx + 1], frac) / totalSpiralLength;
}

export function getSpiralProgressForPoint(h, theta) {
  const normTheta = (((theta % TWO_PI) + TWO_PI) % TWO_PI) / TWO_PI;
  const approxT = clamp(h / MAX_SPIRAL_H, 0, 1);
  const turnIdx = Math.round(approxT * CONFIG.turns - normTheta);
  const spiralT = clamp((turnIdx + normTheta) / CONFIG.turns, 0, 1);
  return 0.72 * approxT + 0.28 * spiralT;
}

