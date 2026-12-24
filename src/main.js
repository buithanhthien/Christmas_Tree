import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js?v=fire-only-1';
import { createAppContext } from './context.js';
import {
  clamp,
  smoothstepJS,
  easeOutCubic,
  easeOutBack
} from './utils/math.js';
import {
  QUALITY_PRESETS,
  resolvePresetDprCap,
  detectInitialQualityTier,
  createAdaptiveQualityMonitor
} from './utils/quality.js?v=perf-lite-1';
import { createProceduralEnvMap } from './scene/envMap.js';
import { buildRoomAndDecor } from './scene/room.js?v=perf-lite-1';
import { buildLivingRoomFurniture } from './scene/furniture.js?v=snow-3d-1';
import { buildRearSeatingAndTeaTable } from './scene/seatingAndCouple.js?v=perf-lite-1';
import { createDogBed } from './scene/dogBed.js?v=perf-lite-1';
import { createWalkingCat } from './scene/cat.js?v=perf-lite-1';
import { buildGiftBoxesAndRug } from './scene/gifts.js?v=perf-opt-1';
import { buildChristmasTree } from './scene/tree.js?v=smooth-orbit-1';
import { buildAtmosphere } from './scene/atmosphere.js?v=snow-3d-1';
import { createVaultCrypto } from './features/vaultCrypto.js?v=safe-open-1';
import { createAlbumFeature } from './features/album.js?v=safe-open-1';
import { createLetterFeature } from './features/letter.js?v=safe-open-1';
import {
  SAFE_RING_REPEAT,
  getSafeRingOffset,
  createSafeAndDoorFeature
} from './features/safeAndDoor.js?v=smooth-orbit-1';
import { createMusicController } from './audio/music.js?v=fire-only-1';

// Cập nhật nội dung chữ chúc mừng từ CONFIG
const greetingOverlayEl = document.getElementById('greeting-overlay');
const greetingTextEl = document.getElementById('greeting-text');
if (greetingTextEl) {
  greetingTextEl.textContent = CONFIG.greeting.text;
}

// =========================================================================
// Khởi tạo Renderer, Scene, Camera và OrbitControls xoay tự do trong phòng
// =========================================================================
const container = document.getElementById('canvas-container');

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance'
});
const initialQuality = detectInitialQualityTier(renderer.getContext());
let activeQualityTier = initialQuality.tier;
let activeQualityPreset = QUALITY_PRESETS[activeQualityTier];

function getRenderPixelRatio() {
  const maxPixelRatio = resolvePresetDprCap(activeQualityPreset, window.innerWidth);
  return Math.min(window.devicePixelRatio || 1, maxPixelRatio);
}

renderer.setPixelRatio(getRenderPixelRatio());
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.roomAmbientDark);
scene.fog = new THREE.FogExp2(CONFIG.colors.fog, 0.016);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.045,
  90
);

const controls = new OrbitControls(camera, renderer.domElement);
const roomCenterZ =
  (CONFIG.livingRoom.frontWallZ + CONFIG.livingRoom.backWallZ) * 0.5;
const nearestWallDistance = Math.min(
  CONFIG.livingRoom.width * 0.5,
  roomCenterZ - CONFIG.livingRoom.frontWallZ,
  CONFIG.livingRoom.backWallZ - roomCenterZ
);
controls.enableDamping = true;
controls.dampingFactor = 0.068;
controls.enablePan = false;
controls.rotateSpeed = 0.62;
controls.zoomSpeed = 0.52;
controls.minAzimuthAngle = -Infinity;
controls.maxAzimuthAngle = Infinity;
const MAX_UPWARD_POLAR_ANGLE = Math.PI * 0.61;
const MIN_CAMERA_FLOOR_Y = 0.35;
const ROOM_CAM_MARGIN = 0.35;
const ROOM_CAM_MIN_X = -CONFIG.livingRoom.width * 0.5 + ROOM_CAM_MARGIN;
const ROOM_CAM_MAX_X = CONFIG.livingRoom.width * 0.5 - ROOM_CAM_MARGIN;
const ROOM_CAM_MIN_Z = CONFIG.livingRoom.frontWallZ + ROOM_CAM_MARGIN;
const ROOM_CAM_MAX_Z = CONFIG.livingRoom.backWallZ - ROOM_CAM_MARGIN;
controls.minPolarAngle = Math.PI * 0.28;
controls.maxPolarAngle = MAX_UPWARD_POLAR_ANGLE;
controls.minDistance = 0.62;
controls.maxDistance = nearestWallDistance - 1.1;

const defaultOrbitLimits = Object.freeze({
  minAzimuthAngle: controls.minAzimuthAngle,
  maxAzimuthAngle: controls.maxAzimuthAngle,
  minPolarAngle: controls.minPolarAngle,
  maxPolarAngle: MAX_UPWARD_POLAR_ANGLE,
  maxDistance: controls.maxDistance
});
const BOOKSHELF_AZIMUTH_HALF_SPAN = THREE.MathUtils.degToRad(20);
const BOOKSHELF_MIN_POLAR = THREE.MathUtils.degToRad(65);
const BOOKSHELF_MAX_POLAR = THREE.MathUtils.degToRad(105);
const COAT_RACK_AZIMUTH_HALF_SPAN = THREE.MathUtils.degToRad(22);
const COAT_RACK_MIN_POLAR = THREE.MathUtils.degToRad(62);
const COAT_RACK_MAX_POLAR = THREE.MathUtils.degToRad(104);
const FIREPLACE_AZIMUTH_HALF_SPAN = THREE.MathUtils.degToRad(21);
const FIREPLACE_MIN_POLAR = THREE.MathUtils.degToRad(62);
const FIREPLACE_MAX_POLAR = THREE.MathUtils.degToRad(102);
let restrictedOrbitLimitsActive = false;
let restrictedMaxPolarAngle = BOOKSHELF_MAX_POLAR;

function syncSafeOrbitPolarLimit() {
  const dist = camera.position.distanceTo(controls.target);
  const safeCos = clamp((MIN_CAMERA_FLOOR_Y - controls.target.y) / Math.max(dist, 0.001), -1, 0);
  const activeMaxPolar = restrictedOrbitLimitsActive ? restrictedMaxPolarAngle : MAX_UPWARD_POLAR_ANGLE;
  controls.maxPolarAngle = Math.min(activeMaxPolar, Math.acos(safeCos));
}

function restoreDefaultOrbitLimits() {
  restrictedOrbitLimitsActive = false;
  restrictedMaxPolarAngle = MAX_UPWARD_POLAR_ANGLE;
  controls.minAzimuthAngle = defaultOrbitLimits.minAzimuthAngle;
  controls.maxAzimuthAngle = defaultOrbitLimits.maxAzimuthAngle;
  controls.minPolarAngle = defaultOrbitLimits.minPolarAngle;
  controls.maxDistance = defaultOrbitLimits.maxDistance;
  syncSafeOrbitPolarLimit();
}

function applyFrontOrbitLimits(baseCamPos, target, baseDist, { halfSpanRad, minPolar, maxPolar }) {
  const baseAzimuth = Math.atan2(baseCamPos.x - target.x, baseCamPos.z - target.z);
  // Three.js r160 OrbitControls chấp nhận khoảng [min, max] trong [-2π, 2π] (tự xử lý wrap ±π)
  controls.minAzimuthAngle = baseAzimuth - halfSpanRad;
  controls.maxAzimuthAngle = baseAzimuth + halfSpanRad;
  controls.minPolarAngle = minPolar;
  restrictedMaxPolarAngle = maxPolar;
  controls.maxDistance = Math.max(defaultOrbitLimits.maxDistance, baseDist * 1.35);
  restrictedOrbitLimitsActive = true;
  syncSafeOrbitPolarLimit();
}

function clampCameraInRoom() {
  let clamped = false;
  if (camera.position.y < MIN_CAMERA_FLOOR_Y) {
    camera.position.y = MIN_CAMERA_FLOOR_Y;
    clamped = true;
  }
  const cx = clamp(camera.position.x, ROOM_CAM_MIN_X, ROOM_CAM_MAX_X);
  const cz = clamp(camera.position.z, ROOM_CAM_MIN_Z, ROOM_CAM_MAX_Z);
  if (cx !== camera.position.x || cz !== camera.position.z) {
    camera.position.x = cx;
    camera.position.z = cz;
    clamped = true;
  }
  if (clamped) camera.lookAt(controls.target);
}

function updateCameraFraming(resetPosition = false) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(h, 1);
  camera.fov = aspect < 1 ? 58 : 54;
  camera.aspect = aspect;

  if (resetPosition) {
    controls.target.set(0, 2.35, roomCenterZ);
    camera.position.set(-1.8, 2.55, 8.8);
  } else {
    const dir = camera.position.clone().sub(controls.target);
    const currentDistance = dir.length();
    const distance = clamp(
      currentDistance,
      controls.minDistance,
      controls.maxDistance
    );
    if (currentDistance > 0) dir.multiplyScalar(distance / currentDistance);
    camera.position.copy(controls.target).add(dir);
  }

  camera.updateProjectionMatrix();
  syncSafeOrbitPolarLimit();
  controls.update();
  clampCameraInRoom();
}
updateCameraFraming(true);

const ctx = createAppContext({ CONFIG, renderer, scene, camera, controls });
const FOCUS_DRIFT_TARGET_DIST = 1.15;
const FOCUS_DRIFT_CAM_DIST = 2.85;
let focusTransition = null;
let originView = null;          // { camPos: THREE.Vector3, target: THREE.Vector3 } | null (mốc góc gốc duy nhất)
let currentFocus = null;        // null | 'couple' | 'poodle' | 'dogBed' | 'cat' | 'bookshelf' | 'coatRack' | 'fireplace'
let focusAnchor = null;         // { camPos: THREE.Vector3, target: THREE.Vector3 } | null (kiểm tra drift)
let isReturningToOrigin = false;
let focusArrived = false;       // Chỉ bật kiểm tra drift sau khi camera đã bay tới focusAnchor
let pendingReturnOrigin = null; // Giữ tạm originView qua pointerdown 'start' (<= 400ms) nếu user bấm ngay mục tiêu khác giữa lúc đang bay lùi
let pendingFrontOrbit = null;   // { focusId, camPos, target, dist, halfSpanRad, minPolar, maxPolar } — chỉ áp giới hạn xoay SAU KHI bay tới nơi
let focusPointerDown = null;
let isUserDraggingControls = false;
const activeFocusPointers = new Map();
ctx.isOrbitDragging = () => isUserDraggingControls || activeFocusPointers.size > 0;
const _catTmpFwd = new THREE.Vector3();
const _driftAnchorDir = new THREE.Vector3();
const _driftCurDir = new THREE.Vector3();

function resetFocusState() {
  focusTransition = null;
  originView = null;
  currentFocus = null;
  focusAnchor = null;
  isReturningToOrigin = false;
  focusArrived = false;
  pendingReturnOrigin = null;
  pendingFrontOrbit = null;
  restoreDefaultOrbitLimits();
}

function cancelFocusTransition(fromWheel = false) {
  if (isReturningToOrigin) {
    if (!fromWheel && originView) {
      pendingReturnOrigin = {
        camPos: originView.camPos.clone(),
        target: originView.target.clone(),
        time: performance.now()
      };
    } else {
      pendingReturnOrigin = null;
    }
    focusTransition = null;
    isReturningToOrigin = false;
    originView = null;
    currentFocus = null;
    focusAnchor = null;
    focusArrived = false;
    pendingFrontOrbit = null;
    restoreDefaultOrbitLimits();
    return;
  }
  focusTransition = null;
  pendingFrontOrbit = null;
  if (fromWheel) pendingReturnOrigin = null;
}

function checkFocusDrift() {
  if (focusTransition || !focusArrived || currentFocus === null || !focusAnchor || focusPointerDown) return;
  const targetMoved = controls.target.distanceTo(focusAnchor.target);
  const camMoved = camera.position.distanceTo(focusAnchor.camPos);
  const anchorDist = focusAnchor.camPos.distanceTo(focusAnchor.target);
  const curDist = camera.position.distanceTo(controls.target);
  _driftAnchorDir.subVectors(focusAnchor.camPos, focusAnchor.target);
  _driftCurDir.subVectors(camera.position, controls.target);
  let angleRad = 0;
  if (_driftAnchorDir.lengthSq() > 1e-6 && _driftCurDir.lengthSq() > 1e-6) {
    _driftAnchorDir.normalize();
    _driftCurDir.normalize();
    angleRad = Math.acos(clamp(_driftAnchorDir.dot(_driftCurDir), -1, 1));
  }
  const drifted =
    targetMoved > FOCUS_DRIFT_TARGET_DIST ||
    curDist > anchorDist + FOCUS_DRIFT_CAM_DIST ||
    (!restrictedOrbitLimitsActive && camMoved > FOCUS_DRIFT_CAM_DIST && angleRad > 0.35);
  if (drifted) {
    originView = null;
    currentFocus = null;
    focusAnchor = null;
    isReturningToOrigin = false;
    focusArrived = false;
    pendingFrontOrbit = null;
    restoreDefaultOrbitLimits();
  }
}

controls.addEventListener('start', () => {
  isUserDraggingControls = true;
  cancelFocusTransition(false);
});
controls.addEventListener('end', () => {
  isUserDraggingControls = false;
});
renderer.domElement.addEventListener('wheel', () => cancelFocusTransition(true), { passive: true });
const metallicEnvMap = createProceduralEnvMap(ctx);
ctx.metallicEnvMap = metallicEnvMap;

// =========================================================================
// Hệ thống Ánh sáng (Giữ nguyên độ tương phản sắc nét của cây thông + ấm áp căn phòng)
// =========================================================================
const hemiLight = new THREE.HemisphereLight('#96daea', '#1a1612', 0.90);
scene.add(hemiLight);

const keyDirLight = new THREE.DirectionalLight('#dff6fc', 1.10);
keyDirLight.position.set(-5.0, 8.5, 7.5);
scene.add(keyDirLight);

const warmFrontFill = new THREE.DirectionalLight('#ffe1ad', 0.54);
warmFrontFill.position.set(4.5, 4.0, 8.0);
scene.add(warmFrontFill);

const rimLight = new THREE.DirectionalLight('#55b8c8', 0.62);
rimLight.position.set(6.0, 5.5, -7.5);
scene.add(rimLight);

const baseWarmLight = new THREE.PointLight('#ffab3d', 0, 4.2, 1.9);
baseWarmLight.position.set(0, 0.55, 0);
scene.add(baseWarmLight);

const cometLight = new THREE.PointLight('#ffc458', 0, 2.8, 2.0);
scene.add(cometLight);

const starPointLight = new THREE.PointLight('#ffd060', 0, 2.6, 2.0);
starPointLight.position.set(0, CONFIG.treeHeight + 0.3, 0);
scene.add(starPointLight);

const BASE_HEMI_INTENSITY = 0.90;
const BASE_KEY_INTENSITY = 1.10;
const BASE_WARM_FILL_INTENSITY = 0.54;
const ceilingPointLight = new THREE.PointLight('#ffebd0', 0, 28, 1.15);
ceilingPointLight.position.set(0, 5.95, 2.8);
scene.add(ceilingPointLight);

let ceilingLightOn = false;
let floorLampOn = true;
let ceilingLightBlend = 0;
let floorLampBlend = 1;
let lastCabinAccentTime = 0;
let chandelierBulbMat = null;
let sofaLampRefs = null;
let wallSwitchRefs = null;
let switchPointerDown = null;
const switchRaycaster = new THREE.Raycaster();
const switchPointer = new THREE.Vector2();

let fireplaceLight = null;
let firePlane = null;
let fireplaceFlames = [];
let fireplaceEmberMat = null;
let fireplaceSparks = null;
let sofaCoupleAnim = [];
let coupleDynamicMats = null;
let scrollGlow = null;
let scrollSparkles = null;
let scrollMaterial = null;
let scrollGroup = null;
let scrollContactShadow = null;
const scrollRestPos = new THREE.Vector3();
let safeRoot = null;
let safeDoorPivot = null;
let safeDoorHitbox = null;
let safeDoorRoot = null;
let safeLockGroup = null;
let safeRingHitboxes = [];
let safeRingTextures = [];
let safeHandlePivot = null;
let upperShelfHitbox = null;
let lowerShelfHitbox = null;
let safeCompartmentLayout = null;
let safeHandleGlow = null;
let safeHandleSparkles = null;
const safeState = {
  unlocked: false,
  doorOpen: false,
  doorAngle: 0,
  doorTransition: null,
  ringValues: CONFIG.livingRoom.safe.initialValues.slice(),
  ringProgress: 0,
  handleTransition: null,
  unlockTransition: null
};
let albumChairRefs = null;
const vaultState = {
  vaultSession: 0,
  albumPageCount: 0,
  albumReadyPromise: null,
  albumPagesReady: false,
  albumOpenWaiting: false
};
const SAFE_CABINET = Object.freeze({
  centerZ: 7.1,
  openingWidth: 1.34,
  openingHeight: 1.20,
  openingBottomY: 1.25,
  wallX: -CONFIG.livingRoom.width * 0.5
});
const SIDE_DOOR = Object.freeze({
  centerZ: 4.4,
  width: 1.68,
  springY: 2.48,
  radius: 0.84,
  wallX: CONFIG.livingRoom.width * 0.5
});
let doorPivot = null;
let doorHitbox = null;
let doorSnowPoints = null;
let doorSnowUniforms = null;
let doorLightDecal = null;
let bookcase = null;
let coatRackGroup = null;
let bootsMatGroup = null;
let coatCornerGroup = null;
let setCoatCornerCeilingLight = null;
let fireplaceGroup = null;
let fireplaceBasketGroup = null;
let fireplaceToolStandGroup = null;
let floorPlantGroup = null;

Object.assign(ctx, {
  SAFE_CABINET,
  SAFE_RING_REPEAT,
  SIDE_DOOR,
  safeState,
  vaultState,
  ceilingLightOn,
  floorLampOn,
  cometLight,
  getSafeRingOffset,
  getMusicAudioContext: () => musicController.getAudioContext()
});

const {
  groundUniforms,
  createCozyCircularRug,
  cabinRoom,
  skyPlaneMatRef,
  windowGlassMatRef,
  scrollSparkleBase,
  steamMeshes,
  createBeveledBox,
  furnitureTextures,
  cabinMaterials
} = buildRoomAndDecor(ctx);

({
  chandelierBulbMat,
  wallSwitchRefs,
  fireplaceLight,
  firePlane,
  fireplaceFlames,
  fireplaceEmberMat,
  fireplaceSparks,
  safeRoot,
  safeDoorPivot,
  safeDoorHitbox,
  safeDoorRoot,
  safeLockGroup,
  safeRingHitboxes,
  safeRingTextures,
  safeHandlePivot,
  upperShelfHitbox,
  lowerShelfHitbox,
  safeCompartmentLayout,
  safeHandleGlow,
  safeHandleSparkles,
  doorPivot,
  doorHitbox,
  doorSnowPoints,
  doorSnowUniforms,
  doorLightDecal,
  bookcase,
  coatRackGroup,
  bootsMatGroup,
  coatCornerGroup,
  setCoatCornerCeilingLight,
  fireplaceGroup,
  fireplaceBasketGroup,
  fireplaceToolStandGroup,
  floorPlantGroup
} = buildLivingRoomFurniture(ctx));

({
  sofaLampRefs,
  sofaCoupleAnim,
  coupleDynamicMats,
  scrollGlow,
  scrollSparkles,
  scrollMaterial,
  scrollGroup,
  scrollContactShadow,
  albumChairRefs
} = buildRearSeatingAndTeaTable(ctx));

const dogBed = createDogBed();
dogBed.group.position.set(-8.55, 0, -0.95);
dogBed.group.rotation.y = 1.12; // ~64° hướng lối khuyết ra giữa phòng / phía cây thông Noel
scene.add(dogBed.group);

const walkingCat = createWalkingCat();
scene.add(walkingCat.group);

Object.assign(ctx, {
  safeRoot,
  safeDoorPivot,
  safeDoorHitbox,
  safeDoorRoot,
  safeLockGroup,
  safeRingHitboxes,
  safeRingTextures,
  safeHandlePivot,
  upperShelfHitbox,
  lowerShelfHitbox,
  safeCompartmentLayout,
  safeHandleGlow,
  safeHandleSparkles,
  doorPivot,
  doorHitbox,
  doorLightDecal,
  scrollGroup,
  scrollRestPos,
  scrollContactShadow,
  scrollGlow,
  scrollSparkles,
  scrollSparkleBase,
  albumChairRefs,
  wallSwitchRefs,
  switchRaycaster,
  createBeveledBox,
  groundUniforms
});

const letterFeature = createLetterFeature(ctx);
ctx.letter = letterFeature;
const vaultFeature = createVaultCrypto(ctx);
ctx.vault = vaultFeature;
const albumFeature = createAlbumFeature(ctx);
ctx.album = albumFeature;
const safeFeature = createSafeAndDoorFeature(ctx);
ctx.safe = safeFeature;

safeFeature.positionSafeContents();

const { giftBoxesAnimated, giftFootprintsForRug } = buildGiftBoxesAndRug(ctx);

const {
  tree,
  animatedItems,
  instancedBranches,
  instancedLights,
  instancedOrnaments,
  lightBulbMat,
  foliageLightUniforms,
  sparkGeo,
  sparkMat,
  sparkLifeArr,
  updateCometTrail,
  resetCometTrail,
  cometRibbonMesh,
  cometHeadSprite,
  star
} = buildChristmasTree(ctx);

const {
  snowPoints,
  snowMat,
  updateSnow,
  snowInfo,
  bokehPoints,
  bokehMat,
  updateBokeh
} = buildAtmosphere(ctx);
// =========================================================================
// 5. Chữ “Merry Christmas” hiện dần, giữ 2.5–3.5s rồi mờ dần (đồng bộ Replay)
// =========================================================================
let lastGreetingOpacity = -1;

function updateGreetingOverlay(time) {
  if (!greetingOverlayEl) return;
  const cfg = CONFIG.greeting;
  if (!cfg.enabled) {
    if (lastGreetingOpacity !== 0) {
      greetingOverlayEl.style.opacity = '0';
      lastGreetingOpacity = 0;
    }
    return;
  }

  const tStart = cfg.appearTime;
  const tShown = tStart + cfg.fadeInDuration;
  const tHoldEnd = tShown + cfg.holdDuration;
  const tEnd = tHoldEnd + cfg.fadeOutDuration;

  let opacity = 0;
  let offsetY = 18;

  if (time >= tStart && time < tShown) {
    const p = easeOutCubic((time - tStart) / Math.max(cfg.fadeInDuration, 0.01));
    opacity = p;
    offsetY = (1 - p) * 16;
  } else if (time >= tShown && time < tHoldEnd) {
    opacity = 1;
    // Trôi nổi cực nhẹ tạo sự mềm mại trong lúc hiển thị
    const holdFrac = (time - tShown) / Math.max(cfg.holdDuration, 0.01);
    offsetY = -holdFrac * 3.0;
  } else if (time >= tHoldEnd && time < tEnd) {
    const p = smoothstepJS(0, 1, (time - tHoldEnd) / Math.max(cfg.fadeOutDuration, 0.01));
    opacity = 1 - p;
    offsetY = -3.0 - p * 10.0;
  }

  if (Math.abs(opacity - lastGreetingOpacity) > 0.001 || (opacity > 0 && opacity < 1)) {
    lastGreetingOpacity = opacity;
    greetingOverlayEl.style.opacity = opacity.toFixed(3);
    greetingOverlayEl.style.transform = `translate3d(-50%, ${offsetY.toFixed(2)}px, 0)`;
  } else if (opacity > 0.999) {
    greetingOverlayEl.style.transform = `translate3d(-50%, ${offsetY.toFixed(2)}px, 0)`;
  }
}

function playSwitchClickSound(isOn) {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    const audioCtx = musicController.getAudioContext() || letterFeature.getAudioContext() || new AudioContextClass();
    if (!musicController.getAudioContext() && !letterFeature.getAudioContext()) letterFeature.setAudioContext(audioCtx);
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const now = audioCtx.currentTime;
    // Filtered short noise burst (~28ms) cho tiếng "tách" cơ học công tắc điện
    const dur = 0.032;
    const buf = audioCtx.createBuffer(1, Math.ceil(audioCtx.sampleRate * dur), audioCtx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) {
      const env = Math.exp(-(i / ch.length) * 9.5);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(isOn ? 2350 : 1850, now);
    bp.Q.setValueAtTime(2.6, now);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(now);

    // Xung trầm ngắn (~20ms) tạo lực nảy nút bập bênh
    const osc = audioCtx.createOscillator();
    const oGain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOn ? 210 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.022);
    oGain.gain.setValueAtTime(0.18, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    osc.connect(oGain);
    oGain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  } catch {}
}

function toggleWallSwitch(switchId) {
  if (switchId === 'ceiling') {
    ceilingLightOn = !ceilingLightOn;
    playSwitchClickSound(ceilingLightOn);
  } else if (switchId === 'floor') {
    floorLampOn = !floorLampOn;
    playSwitchClickSound(floorLampOn);
  }
}

function setSwitchRay(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  switchPointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  switchPointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  switchRaycaster.setFromCamera(switchPointer, camera);
}

ctx.toggleWallSwitch = toggleWallSwitch;
ctx.setSwitchRay = setSwitchRay;

function updateCabinAccents(time) {
  const dt = lastCabinAccentTime ? Math.min(0.05, Math.max(0.001, time - lastCabinAccentTime)) : 0.016;
  lastCabinAccentTime = time;
  const lightLerp = Math.min(1, dt * 8.5);
  ceilingLightBlend += ((ceilingLightOn ? 1 : 0) - ceilingLightBlend) * lightLerp;
  floorLampBlend += ((floorLampOn ? 1 : 0) - floorLampBlend) * lightLerp;

  // Chuyển mượt sáng cả phòng kiểu đèn sinh hoạt thật khi bật công tắc Nút 1
  ceilingPointLight.intensity = ceilingLightBlend * 2.75;
  hemiLight.intensity = BASE_HEMI_INTENSITY + ceilingLightBlend * 0.62;
  keyDirLight.intensity = BASE_KEY_INTENSITY + ceilingLightBlend * 0.34;
  warmFrontFill.intensity = BASE_WARM_FILL_INTENSITY + ceilingLightBlend * 0.52;
  if (chandelierBulbMat) {
    chandelierBulbMat.emissiveIntensity = THREE.MathUtils.lerp(0.08, 0.82, ceilingLightBlend);
  }
  if (coupleDynamicMats) {
    // Tự động hạ emissive bù ấm khi đèn chùm trần BẬT để không bị cháy sáng Bloom, tăng vừa phải khi TẮT để khử sạch ám xanh cực quang
    coupleDynamicMats.femaleSkinMat.emissiveIntensity = THREE.MathUtils.lerp(0.36, 0.22, ceilingLightBlend);
    coupleDynamicMats.maleSkinMat.emissiveIntensity = THREE.MathUtils.lerp(0.34, 0.18, ceilingLightBlend);
    coupleDynamicMats.warmWhiteMat.emissiveIntensity = THREE.MathUtils.lerp(0.38, 0.20, ceilingLightBlend);
    const sageEm = THREE.MathUtils.lerp(0.26, 0.12, ceilingLightBlend);
    coupleDynamicMats.sageMat.emissiveIntensity = sageEm;
    coupleDynamicMats.bootKnitMat.emissiveIntensity = sageEm;
    coupleDynamicMats.bowWineMat.emissiveIntensity = THREE.MathUtils.lerp(0.34, 0.22, ceilingLightBlend);
    coupleDynamicMats.femaleHairMat.emissiveIntensity = THREE.MathUtils.lerp(0.24, 0.12, ceilingLightBlend);
    coupleDynamicMats.femaleHairInnerMat.emissiveIntensity = THREE.MathUtils.lerp(0.20, 0.10, ceilingLightBlend);
    if (coupleDynamicMats.poodleMainMat) {
      coupleDynamicMats.poodleMainMat.emissiveIntensity = THREE.MathUtils.lerp(0.46, 0.24, ceilingLightBlend);
    }
    if (coupleDynamicMats.poodleShadeMat) {
      coupleDynamicMats.poodleShadeMat.emissiveIntensity = THREE.MathUtils.lerp(0.38, 0.19, ceilingLightBlend);
    }
  }
  dogBed.setCeilingLight(ceilingLightBlend);
  walkingCat.setCeilingLight(ceilingLightBlend);
  if (setCoatCornerCeilingLight) setCoatCornerCeilingLight(ceilingLightBlend);
  if (wallSwitchRefs) {
    wallSwitchRefs.ceilingPivot.rotation.z = THREE.MathUtils.lerp(-0.24, 0.24, ceilingLightBlend);
    wallSwitchRefs.floorPivot.rotation.z = THREE.MathUtils.lerp(-0.24, 0.24, floorLampBlend);
  }
  if (sofaLampRefs) {
    sofaLampRefs.shadeMat.color.copy(sofaLampRefs.offShadeColor).lerp(sofaLampRefs.baseShadeColor, floorLampBlend);
    sofaLampRefs.shadeMat.emissiveIntensity = sofaLampRefs.baseShadeEmissive * floorLampBlend;
    sofaLampRefs.bulbMat.emissiveIntensity = sofaLampRefs.baseBulbEmissive * floorLampBlend;
    sofaLampRefs.glowSpriteMat.opacity = sofaLampRefs.baseGlowOp * floorLampBlend;
    sofaLampRefs.bulbGlow.visible = floorLampBlend > 0.01;
    sofaLampRefs.floorGlow.material.opacity = sofaLampRefs.baseFloorOp * floorLampBlend;
    sofaLampRefs.floorGlow.visible = floorLampBlend > 0.01;
    sofaLampRefs.wallGlow.material.opacity = sofaLampRefs.baseWallOp * floorLampBlend;
    sofaLampRefs.wallGlow.visible = floorLampBlend > 0.01;
  }

  if (fireplaceLight) {
    fireplaceLight.intensity = 0.92 + 0.10 * Math.sin(time * 4.1) + 0.06 * Math.sin(time * 8.7);
  }
  if (fireplaceEmberMat) {
    fireplaceEmberMat.emissiveIntensity = 0.72 + 0.12 * Math.sin(time * 2.4) + 0.06 * Math.sin(time * 5.7);
  }
  if (fireplaceFlames.length) {
    for (let i = 0; i < fireplaceFlames.length; i++) {
      const f = fireplaceFlames[i];
      const wS = 1 + 0.06 * Math.sin(time * 5.0 + f.phase);
      const hS = 1 + 0.09 * Math.sin(time * 3.8 + f.phase * 1.3) + 0.04 * Math.sin(time * 9.2 + f.phase);
      f.mesh.scale.set(wS, hS, 1);
      f.mesh.position.y = f.baseY + (hS - 1) * 0.18;
      f.mesh.material.opacity = f.baseOp * (0.88 + 0.14 * Math.sin(time * 6.2 + f.phase));
    }
  }
  if (fireplaceSparks) {
    const pos = fireplaceSparks.points.geometry.attributes.position;
    const seeds = fireplaceSparks.seeds;
    for (let i = 0; i < seeds.length; i++) {
      const s = seeds[i];
      const t = (time * s.speed + s.phase) % 1;
      pos.setXYZ(
        i,
        s.x + Math.sin(time * 3.2 + i) * s.sway,
        fireplaceSparks.baseY + t * fireplaceSparks.maxRise,
        s.z + Math.cos(time * 2.7 + i * 1.7) * s.sway
      );
    }
    pos.needsUpdate = true;
  }
  if (sofaCoupleAnim.length) {
    for (let i = 0; i < sofaCoupleAnim.length; i++) {
      const c = sofaCoupleAnim[i];
      const breath = Math.sin(time * 1.45 + c.breathPhase);
      c.upperBody.position.y = c.baseBodyY + breath * 0.008;
      c.headGroup.rotation.z = c.baseHeadZ + Math.sin(time * 0.62 + c.breathPhase) * 0.028;
      c.headGroup.rotation.x = c.baseHeadX + Math.sin(time * 0.48 + c.breathPhase * 1.3) * 0.016;
      // Cơ chế chớp mắt an toàn: dùng blinkElapsed cục bộ + clamp dt <= 0.05s, luôn khóa visible=false & scale.y=0 ngoài 0.14s chớp
      if (c.eyelids && c.eyelids.length) {
        c.blinkElapsed = (c.blinkElapsed + Math.min(0.05, dt)) % c.blinkPeriod;
        const blinking = c.blinkElapsed < 0.14;
        if (blinking) {
          const lidScale = Math.max(0.05, Math.sin((c.blinkElapsed / 0.14) * Math.PI));
          c.eyelids[0].visible = true;
          c.eyelids[1].visible = true;
          c.eyelids[0].scale.y = lidScale;
          c.eyelids[1].scale.y = lidScale;
        } else {
          c.eyelids[0].visible = false;
          c.eyelids[1].visible = false;
          c.eyelids[0].scale.y = 0;
          c.eyelids[1].scale.y = 0;
        }
      }
      const poodleBreathLift = c.poodle ? c.poodle.update(time, dt) : 0;
      if (c.updatePetting) {
        c.updatePetting(time, poodleBreathLift);
      }
    }
  }
  if (safeState.doorOpen || safeState.doorTransition) {
    if (scrollGlow) {
      const breath = 0.5 + 0.5 * Math.sin(time * 3.0);
      scrollGlow.material.opacity = 0.12 + breath * 0.08;
      const glowScale = 0.94 + breath * 0.12;
      scrollGlow.scale.set(glowScale, glowScale, 1);
    }
    if (scrollMaterial) {
      scrollMaterial.emissiveIntensity = 0.012 + 0.012 * (0.5 + 0.5 * Math.sin(time * 3.0));
    }
    if (scrollSparkles) {
      const positions = scrollSparkles.geometry.attributes.position.array;
      for (let i = 0; i < scrollSparkleBase.length; i++) {
        const base = scrollSparkleBase[i];
        positions[i * 3] = base.x + Math.sin(time * 1.3 + base.phase) * 0.07;
        positions[i * 3 + 1] = base.y + Math.sin(time * 2.2 + base.phase) * 0.10;
        positions[i * 3 + 2] = base.z + Math.cos(time * 1.1 + base.phase) * 0.06;
      }
      scrollSparkles.geometry.attributes.position.needsUpdate = true;
      scrollSparkles.material.opacity = 0.56 + 0.36 * (0.5 + 0.5 * Math.sin(time * 3.7));
    }
  }
  const safeLockBusy = safeFeature.isSafeLockFocused() || safeFeature.hasSafeCameraTransition() || !!safeState.handleTransition ||
    !!safeState.unlockTransition || !!safeState.doorTransition || safeState.doorOpen;
  if (safeHandleGlow) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.2);
    safeHandleGlow.visible = !safeState.doorOpen && !safeState.doorTransition;
    safeHandleGlow.material.opacity = 0.07 + pulse * 0.06;
    safeHandleGlow.scale.setScalar(0.23 + pulse * 0.035);
  }
  if (safeHandleSparkles) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3.1 + 0.8);
    safeHandleSparkles.visible = !safeLockBusy;
    safeHandleSparkles.material.opacity = 0.18 + pulse * 0.22;
  }
  for (let i = 0; i < steamMeshes.length; i++) {
    const steam = steamMeshes[i];
    const baseY = steam.userData.baseY ?? 1.12;
    steam.position.y = baseY + ((time * 0.07 + i * 0.12) % 0.16);
    steam.rotation.z = Math.sin(time * 1.4 + i) * 0.05;
  }
}

// =========================================================================
// 6. Quầng sáng giả siêu nhẹ thay thế Bloom mặc định (?bloom=1 để bật Bloom debug)
// =========================================================================
function createSharedGlowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const gCtx = c.getContext('2d');
  const grad = gCtx.createRadialGradient(size * 0.5, size * 0.5, 1, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0.0, 'rgba(255, 232, 180, 1.0)');
  grad.addColorStop(0.28, 'rgba(255, 186, 98, 0.58)');
  grad.addColorStop(0.62, 'rgba(255, 138, 46, 0.16)');
  grad.addColorStop(1.0, 'rgba(255, 110, 20, 0.0)');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const sharedGlowTex = createSharedGlowTexture();

const starFakeGlowMat = new THREE.SpriteMaterial({
  map: sharedGlowTex,
  color: '#ffd278',
  transparent: true,
  opacity: 0.0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false
});
const starFakeGlow = new THREE.Sprite(starFakeGlowMat);
starFakeGlow.scale.set(2.3, 2.3, 1);
star.add(starFakeGlow);

const treeFakeGlowMat = new THREE.SpriteMaterial({
  map: sharedGlowTex,
  color: '#ffbe66',
  transparent: true,
  opacity: 0.0,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false
});
const treeFakeGlow = new THREE.Sprite(treeFakeGlowMat);
treeFakeGlow.position.set(0, 2.45, 0);
treeFakeGlow.scale.set(4.8, 4.6, 1);
scene.add(treeFakeGlow);

const fireplaceFakeGlowMat = new THREE.SpriteMaterial({
  map: sharedGlowTex,
  color: '#ff9440',
  transparent: true,
  opacity: 0.20,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  toneMapped: false
});
const fireplaceFakeGlow = new THREE.Sprite(fireplaceFakeGlowMat);
fireplaceFakeGlow.position.set(-8.45, 0.58, 2.45);
fireplaceFakeGlow.scale.set(2.2, 1.75, 1);
scene.add(fireplaceFakeGlow);

let composer = null;
let bloomPass = null;
const enableDebugBloom = (() => {
  try {
    return new URLSearchParams(window.location.search).get('bloom') === '1';
  } catch {
    return false;
  }
})();

async function initOptionalDebugBloom() {
  if (!enableDebugBloom) return;
  const [
    { EffectComposer },
    { RenderPass },
    { UnrealBloomPass },
    { OutputPass }
  ] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'),
    import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'),
    import('three/addons/postprocessing/OutputPass.js')
  ]);
  const pixelRatio = renderer.getPixelRatio();
  const width = Math.max(1, Math.floor(window.innerWidth * pixelRatio));
  const height = Math.max(1, Math.floor(window.innerHeight * pixelRatio));
  const bloomWidth = Math.max(1, Math.floor(width * 0.5));
  const bloomHeight = Math.max(1, Math.floor(height * 0.5));
  const rt = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 0
  });
  const comp = new EffectComposer(renderer, rt);
  comp.setPixelRatio(pixelRatio);
  comp.setSize(window.innerWidth, window.innerHeight);
  comp.addPass(new RenderPass(scene, camera));
  const bp = new UnrealBloomPass(
    new THREE.Vector2(bloomWidth, bloomHeight),
    CONFIG.bloom.strength,
    CONFIG.bloom.radius,
    CONFIG.bloom.threshold
  );
  comp.addPass(bp);
  comp.addPass(new OutputPass());
  composer = comp;
  bloomPass = bp;
  starFakeGlow.visible = false;
  treeFakeGlow.visible = false;
  fireplaceFakeGlow.visible = false;
}
if (enableDebugBloom) {
  void initOptionalDebugBloom();
}

const totalSnowCount = snowPoints.geometry.attributes.position.count;
const totalBokehCount = bokehPoints.geometry.attributes.position.count;
let lastResizeW = window.innerWidth;
let lastResizeH = window.innerHeight;
let lastResizeDpr = renderer.getPixelRatio();

function applyQualityTier(tier, forceResize = false) {
  if (!Object.prototype.hasOwnProperty.call(QUALITY_PRESETS, tier)) return;
  const preset = QUALITY_PRESETS[tier];
  activeQualityTier = tier;
  activeQualityPreset = preset;

  const w = window.innerWidth;
  const h = window.innerHeight;
  const pixelRatio = getRenderPixelRatio();
  const needResize =
    forceResize ||
    w !== lastResizeW ||
    h !== lastResizeH ||
    pixelRatio !== lastResizeDpr;

  if (needResize) {
    lastResizeW = w;
    lastResizeH = h;
    lastResizeDpr = pixelRatio;

    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h);
    if (composer && bloomPass) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(w, h);
      bloomPass.setSize(
        Math.max(1, Math.floor(w * pixelRatio * 0.5)),
        Math.max(1, Math.floor(h * pixelRatio * 0.5))
      );
    }

    snowMat.uniforms.uPixelRatio.value = pixelRatio;
    sparkMat.uniforms.uPixelRatio.value = pixelRatio;
    bokehMat.uniforms.uPixelRatio.value = pixelRatio;
  }

  // Keep sparkGeo intact (comet trail uses ring-buffer indices tied to tree growth & Replay Tree).
  const snowDrawCount = Math.max(1, Math.round(totalSnowCount * preset.particleRatio));
  snowPoints.geometry.setDrawRange(0, snowDrawCount);

  const bokehVisible = Boolean(preset.enableBokeh);
  bokehPoints.visible = bokehVisible;
  if (bokehVisible) {
    const bokehDrawCount = Math.max(1, Math.round(totalBokehCount * preset.particleRatio));
    bokehPoints.geometry.setDrawRange(0, bokehDrawCount);
  }
}

const qualityMonitor = createAdaptiveQualityMonitor({
  initialTier: activeQualityTier,
  locked: initialQuality.forced,
  onTierChange: (nextTier) => {
    applyQualityTier(nextTier, true);
  }
});

applyQualityTier(activeQualityTier, true);

window.__snowDebug = {
  getInfo: () => {
    const drawCount = snowPoints.geometry.drawRange.count;
    const slice = snowInfo.zoneOrder.slice(0, drawCount);
    const drawnByZone = { window: 0, doorMain: 0, doorRim: 0 };
    for (let i = 0; i < slice.length; i++) drawnByZone[slice[i]] += 1;
    return {
      totalCount: snowInfo.totalCount,
      drawCount,
      drawnByZone,
      windDir: snowInfo.windDir,
      windTiltDeg: snowInfo.windTiltDeg,
      dotWindow: snowInfo.dotWindow,
      dotDoor: snowInfo.dotDoor,
      uTime: Number(snowMat.uniforms.uTime.value.toFixed(3)),
      uPixelRatio: snowMat.uniforms.uPixelRatio.value
    };
  },
  getBoundsCheck: () => {
    const pos = snowPoints.geometry.attributes.position.array;
    const bMin = snowPoints.geometry.attributes.aBoxMin.array;
    const bSize = snowPoints.geometry.attributes.aBoxSize.array;
    const wDir = snowMat.uniforms.uWindDir.value;
    const wTan = snowMat.uniforms.uWindTan.value;
    let violations = 0;
    const mod = (a, b) => ((a % b) + b) % b;
    for (let t = 0; t <= 30; t += 0.5) {
      for (let i = 0; i < snowInfo.totalCount; i++) {
        const i3 = i * 3;
        const spd = snowPoints.geometry.attributes.aFallSpeed.array[i];
        const fall = spd * t;
        const horiz = fall * wTan;
        const wx = Math.min(Math.max(mod(pos[i3] + horiz * wDir.x, bSize[i3]), 0.01), Math.max(0.01, bSize[i3] - 0.01)) + bMin[i3];
        const wy = Math.min(Math.max(mod(pos[i3 + 1] - fall, bSize[i3 + 1]), 0.01), Math.max(0.01, bSize[i3 + 1] - 0.01)) + bMin[i3 + 1];
        const wz = Math.min(Math.max(mod(pos[i3 + 2] + horiz * wDir.y, bSize[i3 + 2]), 0.01), Math.max(0.01, bSize[i3 + 2] - 0.01)) + bMin[i3 + 2];
        // Inside room interior check: X in [-9.8, 9.8], Z in [-6.8, 12.2]
        if (wx >= -9.8 && wx <= 9.8 && wz >= -6.8 && wz <= 12.2) {
          violations += 1;
        }
        if (wy < 0 || wy > 8.5) violations += 1;
      }
    }
    return { violations, samplesTested: 61 * snowInfo.totalCount };
  }
};

window.__qualityDebug = {
  getTier: () => activeQualityTier,
  setTier: (tier) => qualityMonitor.setTier(tier),
  getStats: () => ({
    tier: activeQualityTier,
    locked: qualityMonitor.isLocked(),
    initialReason: initialQuality.reason,
    pixelRatio: renderer.getPixelRatio(),
    bloomEnabled: Boolean(bloomPass && bloomPass.enabled),
    canvasSize: {
      width: renderer.domElement.width,
      height: renderer.domElement.height
    },
    avgFps: qualityMonitor.getAvgFps(),
    snowDrawCount: snowPoints.geometry.drawRange.count,
    totalSnowCount,
    bokehVisible: bokehPoints.visible,
    bokehDrawCount: bokehPoints.visible ? bokehPoints.geometry.drawRange.count : 0,
    totalBokehCount,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    programs: renderer.info.programs ? renderer.info.programs.length : 0,
    renderCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles
  }),
  monitor: qualityMonitor
};

// =========================================================================
// 7. Logic Vòng lặp Hoạt ảnh & Điều khiển Replay (Click nút hoặc phím R)
// =========================================================================
let animStartTime = performance.now() * 0.001;
let treeRotAngle = 0;
const sceneStartTime = animStartTime;
const growthAnimationEnd = CONFIG.duration + CONFIG.starGrowDuration + 0.6;
let prevNow = animStartTime;

function resetAnimation() {
  animStartTime = performance.now() * 0.001;
  treeRotAngle = 0;
  resetCometTrail();

  for (let i = 0; i < instancedBranches.length; i++) {
    instancedBranches[i].lastS = -1;
  }
  for (let i = 0; i < instancedLights.length; i++) {
    instancedLights[i].lastS = -1;
  }
  for (let i = 0; i < instancedOrnaments.length; i++) {
    instancedOrnaments[i].lastS = -1;
  }

  lastGreetingOpacity = -1;
  updateGreetingOverlay(0);
}

const musicController = createMusicController();

// Spatial camera mix anchor for fireplace sound only (3D snow windDir is separate and untouched)
const FIREPLACE_SOUND_POS = new THREE.Vector3(-8.55, 0.95, 2.45);
const _ambCamDir = new THREE.Vector3();
const _ambToFire = new THREE.Vector3();
let lastSpatialAudioMs = -1000;
let lastSentFireMix = -1;

function computeAmbientSpatialMix(camPos, camDir, focusId) {
  _ambToFire.subVectors(FIREPLACE_SOUND_POS, camPos);
  const fireDist = Math.max(0.001, _ambToFire.length());
  _ambToFire.multiplyScalar(1 / fireDist);
  const fireDot = camDir.dot(_ambToFire);

  // originView: fireDist ≈ 9.4, fireDot ≈ 0.45 -> fireMix ≈ 1.00
  // fireplace zoom / close -> fireMix ≈ 1.25-1.35
  // facing away toward side door / bookshelf -> fireMix ≈ 0.72-0.85
  const fireProx = clamp((9.4 - fireDist) / 5.4, -1.0, 1.0);
  const fireLook = clamp((fireDot - 0.45) / 0.55, -1.0, 1.0);
  let fireScore = fireProx * 0.58 + fireLook * 0.42;
  if (focusId === 'fireplace') fireScore = Math.max(fireScore, 0.92);

  const fireMix = clamp(
    1.0 + Math.max(0, fireScore) * 0.34 - Math.max(0, -fireScore) * 0.28,
    0.72,
    1.35
  );
  return { fireMix };
}

function updateAmbientSpatialMix(nowMs, force = false) {
  if (!force && nowMs - lastSpatialAudioMs < 130) return;
  lastSpatialAudioMs = nowMs;
  camera.getWorldDirection(_ambCamDir);
  const { fireMix } = computeAmbientSpatialMix(camera.position, _ambCamDir, currentFocus);
  if (force || Math.abs(fireMix - lastSentFireMix) > 0.02) {
    lastSentFireMix = fireMix;
    musicController.updateSpatialMix({ fireMix });
  }
}

updateAmbientSpatialMix(0, true);

window.__ambienceDebug = {
  getState: () => musicController.getDebugState(),
  forceSpatial: () => {
    updateAmbientSpatialMix(performance.now(), true);
    return musicController.getDebugState();
  },
  previewSpatialAt: (px, py, pz, tx, ty, tz, focusId = null) => {
    const pos = new THREE.Vector3(px, py, pz);
    const dir = new THREE.Vector3(tx - px, ty - py, tz - pz).normalize();
    const { fireMix } = computeAmbientSpatialMix(pos, dir, focusId);
    return {
      fireMix: Number(fireMix.toFixed(3)),
      fireGain: Number((CONFIG.ambience.baseFireWeight * fireMix).toFixed(3)),
      crackleFactor: Number(clamp(fireMix, 0.72, 1.38).toFixed(3))
    };
  },
  setPoseAndMeasure: (px, py, pz, tx, ty, tz) => {
    camera.position.set(px, py, pz);
    controls.target.set(tx, ty, tz);
    camera.lookAt(controls.target);
    controls.update();
    updateAmbientSpatialMix(performance.now(), true);
    return musicController.getDebugState();
  },
  measureOffline: (fireMix = 1.0, durationSec = 4.0) => musicController.measureOffline(fireMix, durationSec)
};

const replayBtn = document.getElementById('replay-btn');
replayBtn.addEventListener('click', () => {
  resetAnimation();
  replayBtn.blur();
});

window.addEventListener('keydown', (e) => {
  const target = e.target;
  if (target instanceof Element && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
    return;
  }
  if (e.key === 'Escape' && !letterFeature.isLetterOpen() && !albumFeature.isAlbumOpen() &&
      !safeFeature.isSafeLockFocused() && !safeFeature.isSafeOpenFocused() &&
      !safeFeature.hasSafeCameraTransition() && currentFocus !== null) {
    e.preventDefault();
    exitFocus();
    return;
  }
  if ((e.code === 'KeyR' || e.key === 'r' || e.key === 'R') &&
      !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
    resetAnimation();
  }
});

// =========================================================================
// Click / Tap 1 chạm vào bé Poodle hoặc Cặp đôi -> bay camera mượt lại gần
// =========================================================================
const focusRaycaster = new THREE.Raycaster();
const focusPointer = new THREE.Vector2();

const femaleAnimEntry = sofaCoupleAnim.find((c) => c.poodle) || null;
const poodleFocusRoot = femaleAnimEntry?.poodle?.group || null;
const coupleFocusRoots = sofaCoupleAnim.map((c) => c.person).filter(Boolean);
const dogBedFocusRoot = dogBed.group;
const catFocusRoot = walkingCat.group;
function resolveBookshelfRoot() {
  if (bookcase) return bookcase;
  let found = null;
  if (cabinRoom) {
    cabinRoom.traverse((obj) => {
      if (found || !obj.isGroup) return;
      if (Math.abs(obj.position.x - 9.42) < 0.25 && Math.abs(obj.position.z - 0.45) < 0.25 && obj.children.length >= 6) {
        found = obj;
      }
    });
  }
  return found;
}

const bookshelfFocusRoot = resolveBookshelfRoot();
let bookshelfWorldBox = null;
let bookshelfHitMesh = null;
const _bookshelfHitPt = new THREE.Vector3();

const coatCornerRoots = [coatRackGroup, bootsMatGroup].filter(Boolean);
if (!coatCornerRoots.length && coatCornerGroup) coatCornerRoots.push(coatCornerGroup);
let coatCornerWorldBox = null;
let coatRackHitMesh = null;
let bootsMatHitMesh = null;
let coatRackHitMeshes = [];

function isObjectHierarchyVisible(obj) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

function isDescendantOf(obj, ancestor) {
  let cur = obj;
  while (cur) {
    if (cur === ancestor) return true;
    cur = cur.parent;
  }
  return false;
}

function computeMeshOnlyBox3(roots) {
  const box = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  const list = Array.isArray(roots) ? roots : [roots];
  for (let i = 0; i < list.length; i++) {
    const root = list[i];
    if (!root) continue;
    root.updateWorldMatrix(true, true);
    root.traverse((child) => {
      if (!child.isMesh || child.isSprite || child.userData?.isRaycastProxy || !child.geometry || !isObjectHierarchyVisible(child)) return;
      if (child.isInstancedMesh) {
        if (!child.boundingBox) child.computeBoundingBox();
        if (!child.boundingBox) return;
        tmpBox.copy(child.boundingBox).applyMatrix4(child.matrixWorld);
        box.union(tmpBox);
        return;
      }
      if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
      if (!child.geometry.boundingBox) return;
      tmpBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
      box.union(tmpBox);
    });
  }
  return box;
}

if (bookshelfFocusRoot) {
  bookshelfFocusRoot.updateWorldMatrix(true, true);
  const bInitBox = computeMeshOnlyBox3(bookshelfFocusRoot);
  if (!bInitBox.isEmpty()) {
    bookshelfWorldBox = bInitBox.clone();
    const bInitSize = bInitBox.getSize(new THREE.Vector3());
    const bInitCenter = bInitBox.getCenter(new THREE.Vector3());
    bookshelfHitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bInitSize.x, bInitSize.y, bInitSize.z),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        colorWrite: false,
        side: THREE.DoubleSide
      })
    );
    bookshelfHitMesh.visible = true;
    bookshelfHitMesh.userData.isRaycastProxy = true;
    bookshelfHitMesh.userData.focusId = 'bookshelf';
    bookshelfHitMesh.position.copy(bInitCenter);
    scene.add(bookshelfHitMesh);
    bookshelfHitMesh.updateMatrixWorld(true);
  }
}

function createTightFocusHitMesh(root, focusId) {
  if (!root) return null;
  root.updateWorldMatrix(true, true);
  const box = computeMeshOnlyBox3(root);
  if (box.isEmpty()) return null;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(size.x, size.y, size.z),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
      side: THREE.DoubleSide
    })
  );
  mesh.visible = true;
  mesh.userData.isRaycastProxy = true;
  mesh.userData.focusId = focusId;
  mesh.position.copy(center);
  scene.add(mesh);
  mesh.updateMatrixWorld(true);
  return mesh;
}

if (coatCornerRoots.length) {
  coatCornerRoots.forEach((r) => r.updateWorldMatrix(true, true));
  const cInitBox = computeMeshOnlyBox3(coatCornerRoots);
  if (!cInitBox.isEmpty()) {
    coatCornerWorldBox = cInitBox.clone();
  }
  coatRackHitMesh = createTightFocusHitMesh(coatRackGroup, 'coatRack');
  bootsMatHitMesh = createTightFocusHitMesh(bootsMatGroup, 'coatRack');
  coatRackHitMeshes = [coatRackHitMesh, bootsMatHitMesh].filter(Boolean);
  if (!coatRackHitMeshes.length && coatCornerGroup) {
    const fallbackHit = createTightFocusHitMesh(coatCornerGroup, 'coatRack');
    if (fallbackHit) coatRackHitMeshes.push(fallbackHit);
  }
}

function createBoxHitMeshFromBox3(box, focusId) {
  if (!box || box.isEmpty()) return null;
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(size.x, size.y, size.z),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
      side: THREE.DoubleSide
    })
  );
  mesh.visible = true;
  mesh.userData.isRaycastProxy = true;
  mesh.userData.focusId = focusId;
  mesh.position.copy(center);
  scene.add(mesh);
  mesh.updateMatrixWorld(true);
  return mesh;
}

let fireplaceBodyBox = null;
let fireplaceBasketBox = null;
let fireplaceToolsBox = null;
let fireplaceWorldBox = null;
let fireplaceHitMeshes = [];

if (fireplaceGroup) {
  fireplaceGroup.updateWorldMatrix(true, true);
  const bodyBox = new THREE.Box3();
  const tmpBox = new THREE.Box3();
  fireplaceGroup.traverse((child) => {
    if (!child.isMesh || child.isSprite || child.userData?.isRaycastProxy || !child.geometry || !isObjectHierarchyVisible(child)) return;
    if (fireplaceBasketGroup && isDescendantOf(child, fireplaceBasketGroup)) return;
    if (fireplaceToolStandGroup && isDescendantOf(child, fireplaceToolStandGroup)) return;
    if (!child.geometry.boundingBox) child.geometry.computeBoundingBox();
    if (!child.geometry.boundingBox) return;
    tmpBox.copy(child.geometry.boundingBox).applyMatrix4(child.matrixWorld);
    // Loại trừ thân ống khói cao sát trần (chỉ lấy bệ đá, khoang lửa, kệ gỗ, 2 chiếc tất & đoạn gạch thấp)
    if (tmpBox.min.y > 2.25) return;
    bodyBox.union(tmpBox);
  });
  if (!bodyBox.isEmpty()) {
    bodyBox.max.y = Math.min(bodyBox.max.y, 2.48);
    fireplaceBodyBox = bodyBox.clone();
  }
  if (fireplaceBasketGroup) {
    const bBox = computeMeshOnlyBox3(fireplaceBasketGroup);
    if (!bBox.isEmpty()) fireplaceBasketBox = bBox.clone();
  }
  if (fireplaceToolStandGroup) {
    const tBox = computeMeshOnlyBox3(fireplaceToolStandGroup);
    if (!tBox.isEmpty()) fireplaceToolsBox = tBox.clone();
  }
  fireplaceHitMeshes = [
    createBoxHitMeshFromBox3(fireplaceBodyBox, 'fireplace'),
    createBoxHitMeshFromBox3(fireplaceBasketBox, 'fireplace'),
    createBoxHitMeshFromBox3(fireplaceToolsBox, 'fireplace')
  ].filter(Boolean);

  const combined = new THREE.Box3();
  if (fireplaceBodyBox) {
    const framedBody = fireplaceBodyBox.clone();
    framedBody.max.y = Math.max(framedBody.max.y, 2.65);
    combined.union(framedBody);
  }
  if (fireplaceBasketBox) combined.union(fireplaceBasketBox);
  if (fireplaceToolsBox) combined.union(fireplaceToolsBox);
  if (!combined.isEmpty()) fireplaceWorldBox = combined.clone();
}

// Broadphase Box3 cho các thực thể raycast lưới dày (poodle, couple, dogBed, cat) để pointermove không quét thừa
const poodleBroadBox = poodleFocusRoot ? computeMeshOnlyBox3(poodleFocusRoot).expandByScalar(0.08) : null;
const coupleBroadBox = coupleFocusRoots.length ? computeMeshOnlyBox3(coupleFocusRoots).expandByScalar(0.10) : null;
const dogBedBroadBox = dogBedFocusRoot ? computeMeshOnlyBox3(dogBedFocusRoot).expandByScalar(0.08) : null;
const catBroadBox = catFocusRoot ? computeMeshOnlyBox3(catFocusRoot).expandByScalar(0.10) : new THREE.Box3();

// Gộp an toàn các mesh tĩnh cùng vật liệu trong cabinRoom để giảm mạnh draw calls (không chạm vật thể động/raycast lưới/shader riêng)
function mergeStaticRoomMeshes() {
  if (!cabinRoom) return;
  cabinRoom.updateMatrixWorld(true);
  const invCabinMat = new THREE.Matrix4().copy(cabinRoom.matrixWorld).invert();
  const excludedRoots = new Set([
    safeRoot,
    doorPivot,
    scrollGroup,
    floorPlantGroup,
    poodleFocusRoot,
    dogBedFocusRoot,
    catFocusRoot,
    ...coupleFocusRoots,
    wallSwitchRefs?.ceilingPivot?.parent,
    wallSwitchRefs?.floorPivot?.parent,
    fireplaceSparks?.points,
    sofaLampRefs?.bulbGlow,
    sofaLampRefs?.floorGlow,
    sofaLampRefs?.wallGlow,
    ...(Array.isArray(steamMeshes) ? steamMeshes : []),
    ...(Array.isArray(fireplaceFlames) ? fireplaceFlames.map((f) => f.mesh) : []),
    ...(Array.isArray(wallSwitchRefs?.hitboxes) ? wallSwitchRefs.hitboxes : []),
    ...(Array.isArray(fireplaceHitMeshes) ? fireplaceHitMeshes : []),
    ...(Array.isArray(coatRackHitMeshes) ? coatRackHitMeshes : []),
    bookshelfHitMesh,
    doorHitbox,
    safeDoorHitbox,
    upperShelfHitbox,
    lowerShelfHitbox
  ].filter(Boolean));
  const excludedMats = new Set([
    chandelierBulbMat,
    sofaLampRefs?.shadeMat,
    sofaLampRefs?.bulbMat,
    fireplaceEmberMat
  ].filter(Boolean));
  const isExcluded = (obj) => {
    let cur = obj;
    while (cur && cur !== cabinRoom) {
      if (excludedRoots.has(cur)) return true;
      cur = cur.parent;
    }
    return false;
  };
  const buckets = new Map();
  const relMat = new THREE.Matrix4();
  cabinRoom.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh || obj.isSprite) return;
    if (!isObjectHierarchyVisible(obj) || obj.userData?.isRaycastProxy) return;
    if (isExcluded(obj)) return;
    const mat = obj.material;
    if (!mat || Array.isArray(mat) || mat.transparent || mat.alphaTest > 0 || mat.isShaderMaterial) return;
    if (excludedMats.has(mat)) return;
    const geo = obj.geometry;
    if (!geo || !geo.attributes?.position || !geo.attributes?.normal) return;
    if (geo.morphAttributes && Object.keys(geo.morphAttributes).length > 0) return;
    const hasUv = Boolean(geo.attributes.uv);
    const hasColor = Boolean(geo.attributes.color);
    const key = `${mat.uuid}|${hasUv ? 1 : 0}|${hasColor ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { mat, hasUv, hasColor, meshes: [] });
    buckets.get(key).meshes.push(obj);
  });
  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;
    const geos = [];
    let ok = true;
    for (let i = 0; i < bucket.meshes.length; i++) {
      const m = bucket.meshes[i];
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName === 'position' || attrName === 'normal') continue;
        if (attrName === 'uv' && bucket.hasUv) continue;
        if (attrName === 'color' && bucket.hasColor) continue;
        g.deleteAttribute(attrName);
      }
      relMat.multiplyMatrices(invCabinMat, m.matrixWorld);
      g.applyMatrix4(relMat);
      geos.push(g);
    }
    const merged = ok ? mergeGeometries(geos, false) : null;
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!merged) continue;
    const batchedMesh = new THREE.Mesh(merged, bucket.mat);
    batchedMesh.userData.isMergedStaticBatch = true;
    cabinRoom.add(batchedMesh);
    for (let i = 0; i < bucket.meshes.length; i++) {
      const orig = bucket.meshes[i];
      if (orig.parent) orig.parent.remove(orig);
    }
  }
}
mergeStaticRoomMeshes();

function isRayOccludedByTreeCore(ray, maxDist) {
  // Kiểm tra nhanh tia có xuyên qua lõi đặc của cây thông Noel tại (0, 0) trước khi tới kệ sách hay không
  const o = ray.origin;
  const d = ray.direction;
  const horizSq = d.x * d.x + d.z * d.z;
  if (horizSq < 1e-6) return false;
  const tClosest = clamp(-(o.x * d.x + o.z * d.z) / horizSq, 0.05, Math.max(0.05, maxDist - 0.15));
  const px = o.x + d.x * tClosest;
  const py = o.y + d.y * tClosest;
  const pz = o.z + d.z * tClosest;
  if (py < CONFIG.foliageStartY || py > CONFIG.treeHeight) return false;
  const frac = (py - CONFIG.foliageStartY) / Math.max(CONFIG.treeHeight - CONFIG.foliageStartY, 0.01);
  const coreRadius = CONFIG.baseRadius * 0.72 * (1 - frac);
  return Math.hypot(px, pz) < coreRadius;
}

function distPointToSegment2D(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > 1e-6 ? clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1) : 0;
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function getLegacyInteractiveObjects() {
  const objs = [];
  if (wallSwitchRefs && wallSwitchRefs.hitboxes) objs.push(...wallSwitchRefs.hitboxes);
  if (doorHitbox) objs.push(doorHitbox);
  if (safeDoorHitbox) objs.push(safeDoorHitbox);
  if (safeHandlePivot) objs.push(safeHandlePivot);
  if (safeState.doorOpen) {
    if (upperShelfHitbox) objs.push(upperShelfHitbox);
    if (lowerShelfHitbox) objs.push(lowerShelfHitbox);
    if (scrollGroup) objs.push(scrollGroup);
    const closedAlbumHit = albumFeature.getAlbumClosedHitbox();
    if (closedAlbumHit && !safeState.doorTransition) objs.push(closedAlbumHit);
  }
  return objs;
}

function clampFocusCameraPos(pos) {
  pos.y = Math.max(MIN_CAMERA_FLOOR_Y, pos.y);
  pos.x = clamp(pos.x, ROOM_CAM_MIN_X, ROOM_CAM_MAX_X);
  pos.z = clamp(pos.z, ROOM_CAM_MIN_Z, ROOM_CAM_MAX_Z);
  return pos;
}

function pickInteractive(event) {
  if (!poodleFocusRoot && !coupleFocusRoots.length && !dogBedFocusRoot && !catFocusRoot && !bookshelfFocusRoot && !bookshelfHitMesh && !coatRackHitMeshes.length && !fireplaceHitMeshes.length) {
    return { kind: 'outside' };
  }
  const rect = renderer.domElement.getBoundingClientRect();
  focusPointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  focusPointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  focusRaycaster.setFromCamera(focusPointer, camera);

  // 1. Ưu tiên tuyệt đối các vật thể tương tác cũ (công tắc, két sắt, cửa vòm, album, cuộn thư)
  const legacyHits = focusRaycaster.intersectObjects(getLegacyInteractiveObjects(), true);
  const nearestLegacyDist = legacyHits.length ? legacyHits[0].distance : Infinity;

  // 2. Kiểm tra bé Poodle (lọc broadphase Box3 & bỏ THREE.Sprite như 3 chữ z Z z)
  let poodleHit = null;
  let poodleSpriteHit = null;
  if (poodleFocusRoot && (!poodleBroadBox || focusRaycaster.ray.intersectsBox(poodleBroadBox))) {
    const pHits = focusRaycaster.intersectObject(poodleFocusRoot, true);
    poodleHit = pHits.find((h) => h.object && h.object.isMesh && !h.object.isSprite && isObjectHierarchyVisible(h.object)) || null;
    poodleSpriteHit = pHits.find((h) => h.object && h.object.isSprite && isObjectHierarchyVisible(h.object)) || null;
  }

  // 3. Kiểm tra Cặp đôi (broadphase Box3, loại trừ phần thuộc Poodle và Sprite)
  let coupleHit = null;
  if (coupleFocusRoots.length && (!coupleBroadBox || focusRaycaster.ray.intersectsBox(coupleBroadBox))) {
    const cHits = focusRaycaster.intersectObjects(coupleFocusRoots, true);
    coupleHit = cHits.find((h) =>
      h.object && h.object.isMesh && !h.object.isSprite &&
      isObjectHierarchyVisible(h.object) &&
      (!poodleFocusRoot || !isDescendantOf(h.object, poodleFocusRoot))
    ) || null;
  }

  // 4. Kiểm tra ổ ngủ Teacup Poodle cạnh lò sưởi (broadphase Box3, lọc bỏ Sprite)
  let dogBedHit = null;
  if (dogBedFocusRoot && (!dogBedBroadBox || focusRaycaster.ray.intersectsBox(dogBedBroadBox))) {
    const bHits = focusRaycaster.intersectObject(dogBedFocusRoot, true);
    dogBedHit = bHits.find((h) => h.object && h.object.isMesh && !h.object.isSprite && isObjectHierarchyVisible(h.object)) || null;
  }

  // 5. Kiểm tra bé mèo Tuxedo đi dạo quanh cây thông (broadphase Box3, lọc bỏ Sprite)
  let catHit = null;
  if (catFocusRoot && focusRaycaster.ray.intersectsBox(catBroadBox)) {
    const kHits = focusRaycaster.intersectObject(catFocusRoot, true);
    catHit = kHits.find((h) => h.object && h.object.isMesh && !h.object.isSprite && isObjectHierarchyVisible(h.object)) || null;
  }

  // 6. Kiểm tra kệ sách 4 tầng bên tường phải (bookshelfHitMesh -> intersectBox -> mesh fallback, chặn xuyên lõi cây thông)
  let bookshelfHit = null;
  if (bookshelfHitMesh) {
    const sHits = focusRaycaster.intersectObject(bookshelfHitMesh, false);
    bookshelfHit = sHits.length ? sHits[0] : null;
  }
  if (!bookshelfHit && bookshelfWorldBox) {
    const pt = focusRaycaster.ray.intersectBox(bookshelfWorldBox, _bookshelfHitPt);
    if (pt) {
      bookshelfHit = { distance: focusRaycaster.ray.origin.distanceTo(pt), point: pt };
    }
  }
  if (!bookshelfHit && bookshelfFocusRoot) {
    const sHits = focusRaycaster.intersectObject(bookshelfFocusRoot, true);
    bookshelfHit = sHits.find((h) => h.object && h.object.isMesh && !h.object.isSprite && isObjectHierarchyVisible(h.object)) || null;
  }
  if (bookshelfHit && isRayOccludedByTreeCore(focusRaycaster.ray, bookshelfHit.distance)) {
    bookshelfHit = null;
  }

  // 7. Kiểm tra cụm cây treo đồ + thảm & 2 đôi bốt (2 hộp con dáng chữ L, tránh hoàn toàn công tắc/cửa gỗ/bảng móc nhỏ)
  let coatRackHit = null;
  if (coatRackHitMeshes.length) {
    const rHits = focusRaycaster.intersectObjects(coatRackHitMeshes, false);
    coatRackHit = rHits.length ? rHits[0] : null;
  }
  if (!coatRackHit && coatCornerRoots.length) {
    const rHits = focusRaycaster.intersectObjects(coatCornerRoots, true);
    coatRackHit = rHits.find((h) => h.object && h.object.isMesh && !h.object.isSprite && isObjectHierarchyVisible(h.object)) || null;
  }
  if (coatRackHit && isRayOccludedByTreeCore(focusRaycaster.ray, coatRackHit.distance)) {
    coatRackHit = null;
  }

  // 8. Kiểm tra cụm lò sưởi (3 hộp con khít sát: thân lò/kệ/2 tất, giá củi trái, bộ dụng cụ đồng phải)
  let fireplaceHit = null;
  if (fireplaceHitMeshes.length) {
    const fHits = focusRaycaster.intersectObjects(fireplaceHitMeshes, false);
    fireplaceHit = fHits.length ? fHits[0] : null;
  }
  if (fireplaceHit && isRayOccludedByTreeCore(focusRaycaster.ray, fireplaceHit.distance)) {
    fireplaceHit = null;
  }
  if (fireplaceHit && floorPlantGroup) {
    const plHits = focusRaycaster.intersectObject(floorPlantGroup, true);
    const nearestPlant = plHits.find((h) => h.object && h.object.isMesh && !h.object.isSprite && isObjectHierarchyVisible(h.object));
    if (nearestPlant && nearestPlant.distance <= fireplaceHit.distance + 0.05) {
      fireplaceHit = null;
    }
  }

  const candidates = [];
  if (poodleHit) candidates.push({ kind: 'poodle', hit: poodleHit });
  if (coupleHit) candidates.push({ kind: 'couple', hit: coupleHit });
  if (dogBedHit) candidates.push({ kind: 'dogBed', hit: dogBedHit });
  if (catHit) candidates.push({ kind: 'cat', hit: catHit });
  if (bookshelfHit) candidates.push({ kind: 'bookshelf', hit: bookshelfHit });
  if (coatRackHit) candidates.push({ kind: 'coatRack', hit: coatRackHit });
  if (fireplaceHit) candidates.push({ kind: 'fireplace', hit: fireplaceHit });
  candidates.sort((a, b) => a.hit.distance - b.hit.distance);
  let candidate = candidates[0] || null;
  if (poodleHit && coupleHit && poodleHit.distance <= coupleHit.distance + 0.35 &&
      (!candidate || candidate.kind === 'couple')) {
    candidate = { kind: 'poodle', hit: poodleHit };
  }
  if (candidate) {
    if (nearestLegacyDist <= candidate.hit.distance) return { kind: 'legacy' };
    return { kind: candidate.kind };
  }
  if (nearestLegacyDist < Infinity) return { kind: 'legacy' };
  if (poodleSpriteHit) return { kind: 'ignore' };
  return { kind: 'outside' };
}

function enterOrSwitchFocus(nextId) {
  safeFeature.clearSafeOpenFocus();
  const isPoodle = nextId === 'poodle' && poodleFocusRoot;
  const isDogBed = nextId === 'dogBed' && dogBedFocusRoot;
  const isCat = nextId === 'cat' && catFocusRoot;
  const isBookshelf = nextId === 'bookshelf' && bookshelfFocusRoot;
  const isCoatRack = nextId === 'coatRack' && coatCornerRoots.length > 0;
  const isFireplace = nextId === 'fireplace' && fireplaceWorldBox && !fireplaceWorldBox.isEmpty();
  const box = isFireplace
    ? fireplaceWorldBox.clone()
    : computeMeshOnlyBox3(
      isPoodle
        ? poodleFocusRoot
        : (isDogBed
          ? dogBedFocusRoot
          : (isCat
            ? catFocusRoot
            : (isBookshelf
              ? bookshelfFocusRoot
              : (isCoatRack ? coatCornerRoots : coupleFocusRoots))))
    );
  if (box.isEmpty()) return;

  // Luôn khôi phục giới hạn OrbitControls gốc trước khi bay để transition không bị kẹp giữa đường
  pendingFrontOrbit = null;
  restoreDefaultOrbitLimits();

  // Chỉ chụp originView đúng 1 lần khi đi từ góc tự do (không ghi đè khi chuyển giữa couple/poodle/dogBed/cat/bookshelf hoặc bấm lúc đang bay dở)
  if (originView === null) {
    if (pendingReturnOrigin && performance.now() - pendingReturnOrigin.time <= 400) {
      originView = {
        camPos: pendingReturnOrigin.camPos.clone(),
        target: pendingReturnOrigin.target.clone()
      };
    } else {
      originView = {
        camPos: camera.position.clone(),
        target: controls.target.clone()
      };
    }
  }
  pendingReturnOrigin = null;

  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());

  // Hướng mặt phía trước (world forward) của cô gái / sofa hoặc lối vào ổ ngủ
  const refObj = isDogBed ? dogBedFocusRoot : (femaleAnimEntry?.person || coupleFocusRoots[0]);
  const forward = new THREE.Vector3(0, 0, -1);
  if (refObj) {
    refObj.getWorldDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
    forward.normalize();
  }

  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const tanHalfV = Math.tan(vFov * 0.5);
  const tanHalfH = tanHalfV * Math.max(camera.aspect, 0.35);

  const endTarget = center.clone();
  let dist;
  let yawOffsetRad;
  let endPos;

  if (isPoodle) {
    // Khung hình cận bé Poodle (~45–55% khung hình): rõ mắt nhắm u u, mũi đen, chỏm lông & tay vuốt
    endTarget.y += size.y * 0.08;
    const distV = (size.y * 0.5) / (tanHalfV * 0.24);
    const distH = (size.x * 0.5) / (tanHalfH * 0.28);
    dist = clamp(Math.max(distV, distH), controls.minDistance + 0.12, 1.15);
    yawOffsetRad = THREE.MathUtils.degToRad(-14); // Chếch nhẹ về phía đầu bé Poodle (bên trái màn hình)
    const viewDir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOffsetRad).normalize();
    endPos = endTarget.clone().addScaledVector(viewDir, dist);
    endPos.y = endTarget.y + 0.20;
  } else if (isDogBed) {
    // Khung hình chéo từ trên xuống (~34°) nhìn gọn trọn lòng nệm kem ấm, xương bông, bóng len, chăn đỏ đô & bát sứ
    endTarget.y += size.y * 0.12;
    const spanXZ = Math.max(size.x, size.z);
    const distV = (size.y * 0.5) / (tanHalfV * 0.22);
    const distH = (spanXZ * 0.5) / (tanHalfH * 0.30);
    dist = clamp(Math.max(distV, distH), controls.minDistance + 0.22, 1.55);
    yawOffsetRad = THREE.MathUtils.degToRad(-8);
    const elevRad = THREE.MathUtils.degToRad(34);
    const viewDir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOffsetRad).normalize();
    endPos = endTarget.clone().addScaledVector(viewDir, dist * Math.cos(elevRad));
    endPos.y = endTarget.y + dist * Math.sin(elevRad);
  } else if (isCat) {
    // Bé mèo đứng yên ở (-2.15, 0, 2.15) hướng về lò sưởi: đặt góc chéo trước-phía lối đi thoáng, thấy rõ mặt, mắt vàng & lò sưởi phía sau
    endTarget.y += size.y * 0.14;
    const spanXZ = Math.max(size.x, size.z);
    const distV = (size.y * 0.5) / (tanHalfV * 0.24);
    const distH = (spanXZ * 0.5) / (tanHalfH * 0.28);
    dist = clamp(Math.max(distV, distH), controls.minDistance + 0.16, 1.18);
    walkingCat.getForward(_catTmpFwd);
    const sideOffset = new THREE.Vector3(0.45, 0, 0.89).normalize();
    const viewDir = _catTmpFwd.clone().multiplyScalar(0.68).addScaledVector(sideOffset, 0.55).normalize();
    const elevRad = THREE.MathUtils.degToRad(19);
    endPos = endTarget.clone().addScaledVector(viewDir, dist * Math.cos(elevRad));
    endPos.y = Math.max(0.35, endTarget.y + dist * Math.sin(elevRad));
    clampFocusCameraPos(endPos);
  } else if (isBookshelf) {
    // Khung hình chính diện kệ sách 4 tầng (cả chậu cây & chồng sách nóc xuống tận chân kệ) — tự tương thích desktop 16:9 & mobile dọc
    const W = size.z;
    const H = size.y;
    const D = size.x;
    const fillV = 0.78;
    const fillH = 0.80;
    const distV = (H * 0.5) / (tanHalfV * fillV);
    const distH = (W * 0.5) / (tanHalfH * fillH);
    dist = Math.max(controls.minDistance + 0.2, Math.max(distV, distH) + D * 0.5);

    const frontDir = new THREE.Vector3(-1, 0, 0);
    const leftCornerX = box.min.x;
    const leftCornerZ = box.min.z;
    let bestDir = frontDir.clone();
    let bestPos = endTarget.clone().addScaledVector(bestDir, dist);
    bestPos.y = endTarget.y + 0.04 * H;
    clampFocusCameraPos(bestPos);

    // Né tán cây thông Noel (tại (0, 0), bán kính ~2.24) nếu góc nhìn bị chắn mép/chân trái kệ (đặc biệt trên viewport dọc)
    const maxAvoidRad = THREE.MathUtils.degToRad(40);
    const stepRad = THREE.MathUtils.degToRad(4);
    for (let yawAvoid = 0; yawAvoid <= maxAvoidRad + 1e-4; yawAvoid += stepRad) {
      const tryDir = new THREE.Vector3(-Math.cos(yawAvoid), 0, Math.sin(yawAvoid)).normalize();
      const tryPos = endTarget.clone().addScaledVector(tryDir, dist);
      tryPos.y = endTarget.y + 0.04 * H;
      clampFocusCameraPos(tryPos);
      const treeCamDist = Math.hypot(tryPos.x, tryPos.z);
      const sightDistToTree = distPointToSegment2D(0, 0, tryPos.x, tryPos.z, leftCornerX, leftCornerZ);
      bestDir = tryDir;
      bestPos = tryPos;
      if (treeCamDist >= 2.65 && sightDistToTree >= 2.40) break;
    }
    endPos = bestPos;
    pendingFrontOrbit = {
      focusId: 'bookshelf',
      camPos: endPos.clone(),
      target: endTarget.clone(),
      dist: endPos.distanceTo(endTarget),
      halfSpanRad: BOOKSHELF_AZIMUTH_HALF_SPAN,
      minPolar: BOOKSHELF_MIN_POLAR,
      maxPolar: BOOKSHELF_MAX_POLAR
    };
  } else if (isCoatRack) {
    // Khung hình hơi chếch ~19° nhìn vào mặt trước & chiều sâu cụm cây treo đồ + thảm & 2 đôi bốt (tự né bàn trà nếu quá sát)
    const fillV = 0.78;
    const fillH = 0.78;
    const computeObliquePose = (yawDeg) => {
      const yawRad = THREE.MathUtils.degToRad(yawDeg);
      const viewDir = new THREE.Vector3(-Math.cos(yawRad), 0, Math.sin(yawRad)).normalize();
      const projW = Math.abs(viewDir.x) * size.z + Math.abs(viewDir.z) * size.x;
      const projD = Math.abs(viewDir.x) * size.x + Math.abs(viewDir.z) * size.z;
      const distV = (size.y * 0.5) / (tanHalfV * fillV);
      const distH = (projW * 0.5) / (tanHalfH * fillH);
      const d = Math.max(controls.minDistance + 0.2, Math.max(distV, distH) + projD * 0.5);
      const pos = endTarget.clone().addScaledVector(viewDir, d);
      pos.y = endTarget.y + 0.04 * size.y;
      clampFocusCameraPos(pos);
      return { viewDir, dist: d, pos };
    };
    let pose = computeObliquePose(19);
    // Né bàn trà / đèn bàn tại (1.88, 0, 9.56) nếu màn hình dọc kéo camera lùi quá sát
    if (Math.hypot(pose.pos.x - 1.88, pose.pos.z - 9.56) < 1.35) {
      pose = computeObliquePose(-18);
    }
    dist = pose.dist;
    endPos = pose.pos;
    pendingFrontOrbit = {
      focusId: 'coatRack',
      camPos: endPos.clone(),
      target: endTarget.clone(),
      dist: endPos.distanceTo(endTarget),
      halfSpanRad: COAT_RACK_AZIMUTH_HALF_SPAN,
      minPolar: COAT_RACK_MIN_POLAR,
      maxPolar: COAT_RACK_MAX_POLAR
    };
  } else if (isFireplace) {
    // Khung hình lệch nhẹ sang trái (+Z) để né tán cây thông bên phải (-Z) & thấy trọn giá củi trái -> bộ dụng cụ đồng phải
    const isPortrait = camera.aspect < 1;
    endTarget.set(
      (fireplaceBodyBox ? fireplaceBodyBox.max.x : box.max.x) - 0.50,
      isPortrait ? 1.16 : 1.24,
      (box.min.z + box.max.z) * 0.5
    );
    const W = box.max.z - box.min.z;
    const H = box.max.y - box.min.y;
    const effD = 1.15;
    const fillV = isPortrait ? 0.72 : 0.78;
    const fillH = isPortrait ? 0.88 : 0.84;
    const toolCornerX = fireplaceToolsBox ? fireplaceToolsBox.max.x : box.max.x;
    const toolCornerZ = fireplaceToolsBox ? fireplaceToolsBox.min.z : box.min.z;
    const computeFireplacePose = (yawDeg) => {
      const yawRad = THREE.MathUtils.degToRad(yawDeg);
      const viewDir = new THREE.Vector3(Math.cos(yawRad), 0, Math.sin(yawRad)).normalize();
      const projW = Math.abs(viewDir.x) * W + Math.abs(viewDir.z) * effD;
      const distV = (H * 0.5) / (tanHalfV * fillV);
      const distH = (projW * 0.5) / (tanHalfH * fillH);
      const d = Math.max(controls.minDistance + 0.25, Math.max(distV, distH) + 0.55);
      const pos = endTarget.clone().addScaledVector(viewDir, d);
      pos.y = endTarget.y + (isPortrait ? 0.32 : 0.24);
      clampFocusCameraPos(pos);
      return { viewDir, dist: d, pos };
    };
    let chosenPose = computeFireplacePose(15);
    for (let yawDeg = 15; yawDeg <= 34; yawDeg += 2) {
      const pose = computeFireplacePose(yawDeg);
      const rightExtRad = THREE.MathUtils.degToRad(yawDeg - 21);
      const rightExtDir = new THREE.Vector3(Math.cos(rightExtRad), 0, Math.sin(rightExtRad)).normalize();
      const rightExtPos = endTarget.clone().addScaledVector(rightExtDir, pose.dist);
      clampFocusCameraPos(rightExtPos);
      const leftExtRad = THREE.MathUtils.degToRad(yawDeg + 21);
      const leftExtDir = new THREE.Vector3(Math.cos(leftExtRad), 0, Math.sin(leftExtRad)).normalize();
      const leftExtPos = endTarget.clone().addScaledVector(leftExtDir, pose.dist);
      const baseTreeDist = Math.hypot(pose.pos.x, pose.pos.z);
      const baseSightTree = distPointToSegment2D(0, 0, pose.pos.x, pose.pos.z, toolCornerX, toolCornerZ);
      const rightTreeDist = Math.hypot(rightExtPos.x, rightExtPos.z);
      const rightSightTree = distPointToSegment2D(0, 0, rightExtPos.x, rightExtPos.z, toolCornerX, toolCornerZ);
      const leftInRoom = leftExtPos.z <= ROOM_CAM_MAX_Z - 0.15 && leftExtPos.x >= ROOM_CAM_MIN_X + 0.15;
      chosenPose = pose;
      if (baseTreeDist >= 2.80 && baseSightTree >= 2.65 && rightTreeDist >= 2.75 && rightSightTree >= 2.45 && leftInRoom) {
        break;
      }
    }
    dist = chosenPose.dist;
    endPos = chosenPose.pos;
    pendingFrontOrbit = {
      focusId: 'fireplace',
      camPos: endPos.clone(),
      target: endTarget.clone(),
      dist: endPos.distanceTo(endTarget),
      halfSpanRad: FIREPLACE_AZIMUTH_HALF_SPAN,
      minPolar: FIREPLACE_MIN_POLAR,
      maxPolar: FIREPLACE_MAX_POLAR
    };
  } else {
    // Khung hình chân dung ấm áp bao trọn cặp đôi + bé Poodle trên đùi
    endTarget.y += size.y * 0.06;
    const distV = (size.y * 0.5) / (tanHalfV * 0.37);
    const distH = (size.x * 0.5) / (tanHalfH * 0.36);
    dist = clamp(Math.max(distV, distH), 1.95, 2.75);
    yawOffsetRad = THREE.MathUtils.degToRad(-10);
    const viewDir = forward.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOffsetRad).normalize();
    endPos = endTarget.clone().addScaledVector(viewDir, dist);
    endPos.y = endTarget.y + 0.24;
  }
  clampFocusCameraPos(endPos);

  isReturningToOrigin = false;
  currentFocus = nextId;
  focusArrived = false;
  focusAnchor = { camPos: endPos.clone(), target: endTarget.clone() };

  focusTransition = {
    startTime: performance.now(),
    duration: 760,
    startPos: camera.position.clone(),
    endPos,
    startTarget: controls.target.clone(),
    endTarget
  };
}

function exitFocus() {
  if (originView === null || isReturningToOrigin) return false;
  pendingReturnOrigin = null;
  pendingFrontOrbit = null;
  restoreDefaultOrbitLimits();
  const endPos = clampFocusCameraPos(originView.camPos.clone());
  const endTarget = originView.target.clone();

  currentFocus = null;
  focusAnchor = null;
  focusArrived = false;
  isReturningToOrigin = true;

  focusTransition = {
    startTime: performance.now(),
    duration: 680,
    startPos: camera.position.clone(),
    endPos,
    startTarget: controls.target.clone(),
    endTarget
  };
  return true;
}

renderer.domElement.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  activeFocusPointers.set(event.pointerId, true);
  if (activeFocusPointers.size >= 2 || event.button !== 0 ||
      albumFeature.isAlbumOpen() || letterFeature.isLetterOpen() ||
      safeFeature.isSafeLockFocused() || safeFeature.hasSafeCameraTransition() ||
      (event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
    focusPointerDown = null;
    return;
  }
  focusPointerDown = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    time: performance.now()
  };
});

renderer.domElement.addEventListener('pointerup', (event) => {
  activeFocusPointers.delete(event.pointerId);
  if (!focusPointerDown || event.pointerId !== focusPointerDown.pointerId) return;
  const start = focusPointerDown;
  focusPointerDown = null;
  if (activeFocusPointers.size > 0) return;

  const moveDist = Math.hypot(event.clientX - start.x, event.clientY - start.y);
  const elapsedMs = performance.now() - start.time;
  if (moveDist > 10 || elapsedMs > 500) {
    pendingReturnOrigin = null;
    return;
  }
  if (albumFeature.isAlbumOpen() || letterFeature.isLetterOpen() ||
      safeFeature.isSafeLockFocused() || safeFeature.isSafeOpenFocused() || safeFeature.hasSafeCameraTransition() ||
      (event.target instanceof Element && event.target.closest('#music-btn, #replay-btn, #album-controls, #vault-extra, #letter-overlay'))) {
    return;
  }

  const res = pickInteractive(event);
  if (res.kind === 'legacy' || res.kind === 'ignore') return;
  if (res.kind === 'poodle' || res.kind === 'couple' || res.kind === 'dogBed' || res.kind === 'cat' || res.kind === 'bookshelf' || res.kind === 'coatRack' || res.kind === 'fireplace') {
    // Điểm mở rộng về sau: tương tác chọn riêng từng cuốn sách (3 để sau)
    if (res.kind === currentFocus) {
      exitFocus();
    } else {
      enterOrSwitchFocus(res.kind);
    }
  } else if (res.kind === 'outside') {
    pendingReturnOrigin = null;
    if (currentFocus !== null) {
      exitFocus();
    }
  }
});

renderer.domElement.addEventListener('pointercancel', (event) => {
  activeFocusPointers.delete(event.pointerId);
  focusPointerDown = null;
});

window.addEventListener('pointerup', (e) => { activeFocusPointers.delete(e.pointerId); });
window.addEventListener('pointercancel', (e) => { activeFocusPointers.delete(e.pointerId); });
window.addEventListener('blur', () => { activeFocusPointers.clear(); focusPointerDown = null; });
window.addEventListener('contextmenu', () => { activeFocusPointers.clear(); focusPointerDown = null; });

let lastHoverCheckTime = 0;
renderer.domElement.addEventListener('pointermove', (event) => {
  if (isUserDraggingControls || event.buttons !== 0 || activeFocusPointers.size > 0 ||
      albumFeature.isAlbumOpen() || letterFeature.isLetterOpen() ||
      safeFeature.isSafeLockFocused() || safeFeature.hasSafeCameraTransition()) {
    return;
  }
  const nowMs = performance.now();
  if (nowMs - lastHoverCheckTime < 45) return;
  lastHoverCheckTime = nowMs;
  if (renderer.domElement.style.cursor === '') {
    const res = pickInteractive(event);
    if (res.kind === 'poodle' || res.kind === 'couple' || res.kind === 'dogBed' || res.kind === 'cat' || res.kind === 'bookshelf' || res.kind === 'coatRack' || res.kind === 'fireplace') {
      if (renderer.domElement.style.cursor !== 'pointer') {
        renderer.domElement.style.cursor = 'pointer';
      }
    }
  }
});

let resizeTimer = 0;
function applyResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const pixelRatio = getRenderPixelRatio();
  if (w === lastResizeW && h === lastResizeH && pixelRatio === lastResizeDpr) return;

  applyQualityTier(activeQualityTier, true);
  qualityMonitor.resetSampleWindow();

  if (albumFeature.isAlbumOpen()) {
    const aspect = w / Math.max(h, 1);
    camera.fov = aspect < 1 ? 58 : 54;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (!albumFeature.hasAlbumCameraTransition()) {
      const pose = albumFeature.getAlbumCameraPose();
      camera.position.copy(pose.position);
      controls.target.copy(pose.target);
      camera.up.copy(pose.up);
      camera.lookAt(pose.target);
    }
  } else {
    updateCameraFraming(false);
  }
  albumFeature.updateAlbumBackdrop();
}
window.addEventListener('resize', () => {
  if (resizeTimer) clearTimeout(resizeTimer);
  resizeTimer = setTimeout(applyResize, 90);
});

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    const nowMs = performance.now();
    prevNow = nowMs * 0.001;
    qualityMonitor.resetSampleWindow(nowMs);
  }
});

const _zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
const _touchedMeshes = new Set();

function frame() {
  requestAnimationFrame(frame);
  if (document.hidden) return;

  const nowMs = performance.now();
  const now = nowMs * 0.001;
  const rawDt = Math.max(0, now - prevNow);
  const dt = Math.min(rawDt, 0.05);
  prevNow = now;
  qualityMonitor.recordFrame(rawDt, nowMs);

  const time = Math.max(now - animStartTime, 0);
  const sceneTime = Math.max(now - sceneStartTime, 0);
  treeRotAngle += dt * CONFIG.rotationSpeed;
  const angle = treeRotAngle;

  // 1. Toàn bộ cây xoay tròn mượt quanh trục Y (GIỮ NGUYÊN)
  tree.rotation.y = angle;
  if (time <= growthAnimationEnd) {
    tree.updateMatrixWorld();
  }

  // 2. Truyền biến thời gian cho các ShaderMaterial (dây đèn, cực quang, mặt kính, mặt sàn)
  lightBulbMat.uniforms.clock.value = time;
  foliageLightUniforms.uClock.value = time;
  groundUniforms.uTime.value = time;
  if (skyPlaneMatRef) {
    skyPlaneMatRef.uniforms.uTime.value = sceneTime;
    skyPlaneMatRef.uniforms.uEnableAurora.value = CONFIG.enableAurora ? 1.0 : 0.0;
  }
  if (windowGlassMatRef) {
    windowGlassMatRef.uniforms.uTime.value = sceneTime;
    windowGlassMatRef.uniforms.uTreeWarmth.value = smoothstepJS(0.5, 6.8, time);
  }

  // 3. Mọc tuần tự các cụm cành thông (GIỮ NGUYÊN)
  if (time <= growthAnimationEnd) {
    _touchedMeshes.clear();
    const touchedMeshes = _touchedMeshes;
    for (let i = 0; i < instancedBranches.length; i++) {
      const item = instancedBranches[i];
      const age = Math.max(time - item.delay, 0);
      const s = age > 0 ? easeOutCubic(age / item.duration) : 0;

      if (s !== item.lastS) {
        item.lastS = s;
        const obj = item.obj;
        obj.visible = s > 0;
        if (obj.visible) {
          obj.scale.copy(item.targetScale).multiplyScalar(s);
          obj.updateMatrix();
          item.mesh.setMatrixAt(item.index, obj.matrix);
        } else {
          item.mesh.setMatrixAt(item.index, _zeroMatrix);
        }
        touchedMeshes.add(item.mesh);
      }
    }

    // 4. Mọc tuần tự các bóng đèn xoắn ốc (GIỮ NGUYÊN)
    for (let i = 0; i < instancedLights.length; i++) {
      const item = instancedLights[i];
      const age = Math.max(time - item.delay, 0);
      const s = age > 0 ? easeOutCubic(age / item.duration) : 0;

      if (s !== item.lastS) {
        item.lastS = s;
        const obj = item.obj;
        obj.visible = s > 0;
        if (obj.visible) {
          obj.scale.setScalar(s * item.baseScale);
          obj.updateMatrix();
          item.mesh.setMatrixAt(item.index, obj.matrix);
        } else {
          item.mesh.setMatrixAt(item.index, _zeroMatrix);
        }
        touchedMeshes.add(item.mesh);
      }
    }

    // 5. Mọc tuần tự quả châu trang trí (GIỮ NGUYÊN)
    for (let i = 0; i < instancedOrnaments.length; i++) {
      const item = instancedOrnaments[i];
      const age = Math.max(time - item.delay, 0);
      const s = age > 0 ? easeOutBack(age / item.duration, 1.55) : 0;

      if (s !== item.lastS) {
        item.lastS = s;
        const obj = item.obj;
        obj.visible = s > 0;
        if (obj.visible) {
          obj.scale.setScalar(s * item.baseScale);
          obj.updateMatrix();
          item.ballMesh.setMatrixAt(item.ballIndex, obj.matrix);
          item.capMesh.setMatrixAt(item.capIndex, obj.matrix);
        } else {
          item.ballMesh.setMatrixAt(item.ballIndex, _zeroMatrix);
          item.capMesh.setMatrixAt(item.capIndex, _zeroMatrix);
        }
        touchedMeshes.add(item.ballMesh);
        touchedMeshes.add(item.capMesh);
      }
    }

    touchedMeshes.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });

    // 6. Mọc tuần tự lõi thân trên & ngôi sao đỉnh (GIỮ NGUYÊN)
    for (let i = 0; i < animatedItems.length; i++) {
      const item = animatedItems[i];
      const obj = item.obj;
      const age = Math.max(time - item.delay, 0);
      const s = age > 0 ? item.ease(age / item.duration) : 0;
      obj.visible = s > 0;
      obj.scale.setScalar(s * item.baseScale);
    }

    // 6B. Xuất hiện êm (nảy nhẹ) các hộp quà 3D quanh gốc cây trên thảm
    for (let i = 0; i < giftBoxesAnimated.length; i++) {
      const item = giftBoxesAnimated[i];
      const obj = item.obj;
      const age = Math.max(time - item.delay, 0);
      const s = age > 0 ? item.ease(age / item.duration) : 0;
      obj.visible = s > 0;
      obj.scale.setScalar(s * item.baseScale);
    }
  }

  // 7. Ngôi sao đỉnh xuất hiện ở ~7.5s và xoay/đung đưa độc lập (GIỮ NGUYÊN)
  star.rotation.y = -angle + CONFIG.starSwayAmp * Math.sin(time * CONFIG.starSwaySpeed);
  star.rotation.z = 0.045 * Math.cos(time * 1.25);

  const starProgress = clamp((time - CONFIG.starAppearTime) / CONFIG.starGrowDuration, 0, 1);
  const starEase = easeOutCubic(starProgress);
  starPointLight.intensity = starEase * 1.8;
  starFakeGlowMat.opacity = starEase * 0.58;

  // 8. Ánh sáng phản chiếu vàng ấm và bóng đổ mềm trên mặt thảm & sàn gỗ
  const lowerTierReady = smoothstepJS(CONFIG.introPause + 0.25, CONFIG.introPause + 2.0, time);
  groundUniforms.uLowerGlow.value = lowerTierReady;
  groundUniforms.uTreeCoverage.value = smoothstepJS(CONFIG.introPause + 0.15, CONFIG.introPause + 1.8, time);
  baseWarmLight.intensity = lowerTierReady * 1.65 * (0.94 + 0.06 * Math.sin(time * 3.1));
  treeFakeGlowMat.opacity = lowerTierReady * 0.16;
  fireplaceFakeGlowMat.opacity = 0.18 + 0.04 * Math.sin(sceneTime * 7.2) + 0.02 * Math.sin(sceneTime * 11.7);

  // 9. Cập nhật vệt sáng dẫn đường, tuyết ngoài trời, bokeh & chữ chúc mừng
  updateCometTrail(time, dt);
  updateSnow(sceneTime);
  if (bokehPoints.visible) updateBokeh(sceneTime, time);
  updateGreetingOverlay(time);
  updateCabinAccents(sceneTime);

  // Bé mèo Tuxedo đứng yên nhìn về lò sưởi (thở nhẹ & đuôi đung đưa chậm, không còn tracking catDelta)
  walkingCat.update(sceneTime, dt);

  if (!albumFeature.isAlbumOpen() && !safeFeature.isSafeLockFocused() && !safeFeature.hasSafeCameraTransition()) {
    if (focusTransition) {
      const elapsed = performance.now() - focusTransition.startTime;
      const t = clamp(elapsed / focusTransition.duration, 0, 1);
      const e = easeOutCubic(t);
      camera.position.lerpVectors(focusTransition.startPos, focusTransition.endPos, e);
      controls.target.lerpVectors(focusTransition.startTarget, focusTransition.endTarget, e);
      syncSafeOrbitPolarLimit();
      camera.lookAt(controls.target);
      if (t >= 1) {
        focusTransition = null;
        if (isReturningToOrigin) {
          isReturningToOrigin = false;
          originView = null;
          focusArrived = false;
          pendingFrontOrbit = null;
          restoreDefaultOrbitLimits();
        } else if (currentFocus !== null) {
          focusArrived = true;
          if (pendingFrontOrbit && currentFocus === pendingFrontOrbit.focusId) {
            applyFrontOrbitLimits(pendingFrontOrbit.camPos, pendingFrontOrbit.target, pendingFrontOrbit.dist, pendingFrontOrbit);
            pendingFrontOrbit = null;
          }
        }
        controls.update();
      }
    } else {
      syncSafeOrbitPolarLimit();
      controls.update();
      clampCameraInRoom();
      checkFocusDrift();
    }
  } else if (focusTransition) {
    resetFocusState();
  }
  albumFeature.updateAlbumMotion(performance.now());
  safeFeature.updateDoorMotion(performance.now());
  safeFeature.updateSafeMotion(performance.now());
  updateAmbientSpatialMix(nowMs);
  if (composer && bloomPass) {
    composer.render();
  } else {
    renderer.render(scene, camera);
  }
}

// Pre-compile all visible scene shaders once before frame 1 to avoid mid-orbit / Replay stalls
const _compileRestore = [];
function _markCompileVisible(obj) {
  if (!obj) return;
  _compileRestore.push([obj, obj.visible]);
  obj.visible = true;
}
try {
  _markCompileVisible(cometRibbonMesh);
  _markCompileVisible(cometHeadSprite);
  _markCompileVisible(star);
  for (let i = 0; i < animatedItems.length; i++) _markCompileVisible(animatedItems[i].obj);
  for (let i = 0; i < giftBoxesAnimated.length; i++) _markCompileVisible(giftBoxesAnimated[i].obj);
  renderer.compile(scene, camera);
} finally {
  for (let i = 0; i < _compileRestore.length; i++) {
    _compileRestore[i][0].visible = _compileRestore[i][1];
  }
}
prevNow = performance.now() * 0.001;
animStartTime = prevNow;

requestAnimationFrame(frame);
