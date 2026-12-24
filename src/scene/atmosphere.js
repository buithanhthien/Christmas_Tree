import * as THREE from 'three';
import { CONFIG, TWO_PI } from '../config.js?v=perf-lite-1';
import { smoothstepJS, createSeededRandom } from '../utils/math.js';

export function buildAtmosphere(ctx) {
  const { renderer, scene } = ctx;

  // =========================================================================
  // 4A. Tuyết rơi chậm ngoài cửa sổ kính & Bụi sáng ấm cực nhẹ trong phòng
  // =========================================================================
  const totalSnowCount = CONFIG.outdoorSnowCount + CONFIG.snowCount;
  const snowGeo = new THREE.BufferGeometry();
  const snowPositions = new Float32Array(totalSnowCount * 3);
  const snowSizes = new Float32Array(totalSnowCount);
  const snowOpacities = new Float32Array(totalSnowCount);
  const snowTints = new Float32Array(totalSnowCount);
  const snowMeta = [];

  const OUTDOOR_SNOW_BOX = {
    halfW: 3.6,
    minY: 0.5,
    maxY: 8.2,
    minZ: CONFIG.livingRoom.frontWallZ - 1.5,
    maxZ: CONFIG.livingRoom.frontWallZ - 0.15
  };
  const INDOOR_DUST_BOUNDS = {
    minX: -9.4,
    maxX: 9.4,
    minY: 0.1,
    maxY: 7.5,
    minZ: -6.4,
    maxZ: 11.8
  };

  {
    const rand = createSeededRandom(9999);
    for (let i = 0; i < totalSnowCount; i++) {
      const isOutdoor = i < CONFIG.outdoorSnowCount;

      if (isOutdoor) {
        // Lớp tuyết rơi chậm bên ngoài mặt kính cửa sổ
        snowPositions[i * 3 + 0] = (rand() - 0.5) * 2 * OUTDOOR_SNOW_BOX.halfW;
        snowPositions[i * 3 + 1] = OUTDOOR_SNOW_BOX.minY + rand() * (OUTDOOR_SNOW_BOX.maxY - OUTDOOR_SNOW_BOX.minY);
        snowPositions[i * 3 + 2] = OUTDOOR_SNOW_BOX.minZ + rand() * (OUTDOOR_SNOW_BOX.maxZ - OUTDOOR_SNOW_BOX.minZ);

        const sizeRoll = Math.pow(rand(), 1.6);
        snowSizes[i] = 3.2 + sizeRoll * 6.8;
        snowOpacities[i] = 0.38 + rand() * 0.52;
        snowTints[i] = 0.10 + rand() * 0.30; // Tông trắng lạnh / xanh băng ngoài trời

        snowMeta.push({
          isOutdoor: true,
          fallSpeed: 0.22 + rand() * 0.34,
          swayAmp: 0.14 + rand() * 0.22,
          swayFreq: 0.55 + rand() * 0.75,
          phase: rand() * TWO_PI,
          driftX: (rand() - 0.5) * 0.08,
          driftZ: 0,
          seed: rand() * 1000
        });
      } else {
        // Hạt bụi sáng / tuyết mờ cực nhẹ lơ lửng hợp lý trong không gian phòng ấm
        snowPositions[i * 3 + 0] = INDOOR_DUST_BOUNDS.minX
          + rand() * (INDOOR_DUST_BOUNDS.maxX - INDOOR_DUST_BOUNDS.minX);
        snowPositions[i * 3 + 1] = INDOOR_DUST_BOUNDS.minY + rand() * (INDOOR_DUST_BOUNDS.maxY - INDOOR_DUST_BOUNDS.minY);
        snowPositions[i * 3 + 2] = INDOOR_DUST_BOUNDS.minZ
          + rand() * (INDOOR_DUST_BOUNDS.maxZ - INDOOR_DUST_BOUNDS.minZ);

        snowSizes[i] = 1.6 + Math.pow(rand(), 2.2) * 3.4;
        snowOpacities[i] = 0.07 + rand() * 0.18;
        snowTints[i] = 0.75 + rand() * 0.25; // Tông kem ấm dịu

        snowMeta.push({
          isOutdoor: false,
          fallSpeed: 0.06 + rand() * 0.12,
          swayAmp: 0.10 + rand() * 0.18,
          swayFreq: 0.45 + rand() * 0.65,
          phase: rand() * TWO_PI,
          driftX: (rand() - 0.5) * 0.05,
          driftZ: (rand() - 0.5) * 0.05,
          seed: rand() * 1000
        });
      }
    }
  }

  const snowFallSpeed = new Float32Array(totalSnowCount);
  const snowSway = new Float32Array(totalSnowCount);
  const snowSwayFreq = new Float32Array(totalSnowCount);
  const snowPhase = new Float32Array(totalSnowCount);
  const snowDrift = new Float32Array(totalSnowCount * 2);
  const snowIsOutdoor = new Float32Array(totalSnowCount);
  const snowSeed = new Float32Array(totalSnowCount);
  for (let i = 0; i < totalSnowCount; i++) {
    const meta = snowMeta[i];
    snowFallSpeed[i] = meta.fallSpeed;
    snowSway[i] = meta.swayAmp;
    snowSwayFreq[i] = meta.swayFreq;
    snowPhase[i] = meta.phase;
    snowDrift[i * 2] = meta.driftX;
    snowDrift[i * 2 + 1] = meta.driftZ;
    snowIsOutdoor[i] = meta.isOutdoor ? 1 : 0;
    snowSeed[i] = meta.seed;
  }
  snowMeta.length = 0;

  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSizes, 1));
  snowGeo.setAttribute('aOpacity', new THREE.BufferAttribute(snowOpacities, 1));
  snowGeo.setAttribute('aTint', new THREE.BufferAttribute(snowTints, 1));
  snowGeo.setAttribute('aFallSpeed', new THREE.BufferAttribute(snowFallSpeed, 1));
  snowGeo.setAttribute('aSway', new THREE.BufferAttribute(snowSway, 1));
  snowGeo.setAttribute('aSwayFreq', new THREE.BufferAttribute(snowSwayFreq, 1));
  snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snowPhase, 1));
  snowGeo.setAttribute('aDrift', new THREE.BufferAttribute(snowDrift, 2));
  snowGeo.setAttribute('aIsOutdoor', new THREE.BufferAttribute(snowIsOutdoor, 1));
  snowGeo.setAttribute('aSeed', new THREE.BufferAttribute(snowSeed, 1));

  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTime: { value: 0 },
      uWarmCream: { value: new THREE.Color('#fff4db') },
      uIceBlue: { value: new THREE.Color('#c2e8f5') },
      uOutdoorYBounds: { value: new THREE.Vector2(OUTDOOR_SNOW_BOX.minY, OUTDOOR_SNOW_BOX.maxY) },
      uOutdoorXZBounds: { value: new THREE.Vector4(-OUTDOOR_SNOW_BOX.halfW, OUTDOOR_SNOW_BOX.halfW, OUTDOOR_SNOW_BOX.minZ, OUTDOOR_SNOW_BOX.maxZ) },
      uIndoorXBounds: { value: new THREE.Vector2(INDOOR_DUST_BOUNDS.minX, INDOOR_DUST_BOUNDS.maxX) },
      uIndoorYBounds: { value: new THREE.Vector2(INDOOR_DUST_BOUNDS.minY, INDOOR_DUST_BOUNDS.maxY) },
      uIndoorZBounds: { value: new THREE.Vector2(INDOOR_DUST_BOUNDS.minZ, INDOOR_DUST_BOUNDS.maxZ) }
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aOpacity;
      attribute float aTint;
      attribute float aFallSpeed;
      attribute float aSway;
      attribute float aSwayFreq;
      attribute float aPhase;
      attribute vec2 aDrift;
      attribute float aIsOutdoor;
      attribute float aSeed;

      varying float vOpacity;
      varying float vTint;

      uniform float uPixelRatio;
      uniform float uTime;
      uniform vec2 uOutdoorYBounds;
      uniform vec4 uOutdoorXZBounds;
      uniform vec2 uIndoorXBounds;
      uniform vec2 uIndoorYBounds;
      uniform vec2 uIndoorZBounds;

      float snowHash(float value) {
        return fract(sin(value) * 43758.5453);
      }

      void main() {
        vOpacity = aOpacity;
        vTint = aTint;
        vec3 animatedPosition = position;
        if (aIsOutdoor > 0.5) {
          float spanY = max(uOutdoorYBounds.y - uOutdoorYBounds.x, 0.001);
          float travel = uOutdoorYBounds.y - position.y + aFallSpeed * uTime;
          float cycle = floor(travel / spanY);
          animatedPosition.y = uOutdoorYBounds.y - mod(travel, spanY);
          float respawnX = mix(position.x, mix(uOutdoorXZBounds.x, uOutdoorXZBounds.y, snowHash(aSeed + cycle * 17.13)), step(0.5, cycle));
          float respawnZ = mix(position.z, mix(uOutdoorXZBounds.z, uOutdoorXZBounds.w, snowHash(aSeed + cycle * 31.71)), step(0.5, cycle));
          animatedPosition.x = clamp(respawnX + sin(uTime * aSwayFreq + aPhase) * aSway + sin(uTime * 0.06 + aPhase) * aDrift.x, uOutdoorXZBounds.x, uOutdoorXZBounds.y);
          animatedPosition.z = clamp(respawnZ + cos(uTime * (aSwayFreq * 0.85) + aPhase) * aSway * 0.35 + sin(uTime * 0.05 + aPhase) * aDrift.y, uOutdoorXZBounds.z, uOutdoorXZBounds.w);
        } else {
          float spanY = max(uIndoorYBounds.y - uIndoorYBounds.x, 0.001);
          float travel = position.y - uIndoorYBounds.x + aFallSpeed * uTime;
          float cycle = floor(travel / spanY);
          animatedPosition.y = uIndoorYBounds.x + mod(travel, spanY);
          float respawnX = mix(position.x, mix(uIndoorXBounds.x, uIndoorXBounds.y, snowHash(aSeed + cycle * 13.31)), step(0.5, cycle));
          float respawnZ = mix(position.z, mix(uIndoorZBounds.x, uIndoorZBounds.y, snowHash(aSeed + cycle * 29.17)), step(0.5, cycle));
          animatedPosition.x = clamp(respawnX + sin(uTime * aSwayFreq + aPhase) * aSway + sin(uTime * 0.06 + aPhase) * aDrift.x, uIndoorXBounds.x, uIndoorXBounds.y);
          animatedPosition.z = clamp(respawnZ + cos(uTime * (aSwayFreq * 0.85) + aPhase) * aSway * 0.35 + sin(uTime * 0.05 + aPhase) * aDrift.y, uIndoorZBounds.x, uIndoorZBounds.y);
        }
        vec4 mvPosition = modelViewMatrix * vec4(animatedPosition, 1.0);
        float dist = max(-mvPosition.z, 1.0);
        gl_PointSize = clamp(aSize * uPixelRatio * (8.5 / dist), 1.1, 15.0);

        float depthFade = smoothstep(24.0, 7.0, dist) * smoothstep(1.4, 3.4, dist);
        vOpacity *= depthFade;

        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uWarmCream;
      uniform vec3 uIceBlue;
      varying float vOpacity;
      varying float vTint;

      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float softCircle = pow(max(0.0, 1.0 - r * r), 1.85);
        vec3 col = mix(uIceBlue, uWarmCream, vTint);
        gl_FragColor = vec4(col, softCircle * vOpacity);
      }
    `
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  function updateSnow(time) {
    snowMat.uniforms.uTime.value = time;
  }

  // =========================================================================
  // 4B. Hạt Bokeh Ánh sáng điện ảnh (CanvasTexture radial gradient sprite nhẹ GPU)
  // =========================================================================
  function createBokehSpriteTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const c = size / 2;

    // Đĩa bokeh khẩu độ lớn: tâm mịn màng + vành sáng mờ cực êm ở rìa ống kính
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.52)');
    grad.addColorStop(0.76, 'rgba(255, 255, 255, 0.62)');
    grad.addColorStop(0.88, 'rgba(255, 255, 255, 0.22)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(canvas);
    return tex;
  }

  const bokehGeo = new THREE.BufferGeometry();
  const bokehCount = CONFIG.bokehCount;
  const bokehPos = new Float32Array(bokehCount * 3);
  const bokehSize = new Float32Array(bokehCount);
  const bokehColor = new Float32Array(bokehCount * 3);
  const bokehAlpha = new Float32Array(bokehCount);
  const bokehPhase = new Float32Array(bokehCount);
  const bokehMotion = new Float32Array(bokehCount * 3);
  const bokehMotionPhase = new Float32Array(bokehCount);

  {
    const rand = createSeededRandom(5150);
    const palette = [
      new THREE.Color('#ffbe58'), // Vàng ấm
      new THREE.Color('#ffe8bf'), // Kem dịu
      new THREE.Color('#4cc9bd'), // Xanh ngọc cực quang dịu
      new THREE.Color('#ff9e44')  // Hổ phách ấm
    ];

    for (let i = 0; i < bokehCount; i++) {
      const isForeground = i < Math.floor(bokehCount * 0.36);
      let x, y, z, sz, alpha;

      if (isForeground) {
        // Bokeh tiền cảnh lớn mờ, dạt sang hai rìa khung hình để tạo chiều sâu mà không che cây thông
        const side = i % 2 === 0 ? -1 : 1;
        x = side * (2.25 + rand() * 3.2);
        y = 0.35 + rand() * 5.5;
        z = 3.0 + rand() * 4.2;
        sz = 48 + rand() * 54;
        alpha = 0.095 + rand() * 0.11;
      } else {
        // Bokeh trung/hậu cảnh trôi chậm quanh phòng và gần khung cửa sổ
        x = -9.4 + rand() * 18.8;
        y = 0.55 + rand() * 6.3;
        z = -6.4 + rand() * 18.2;
        if (Math.abs(x) < 1.65) x += (x >= 0 ? 1.55 : -1.55);
        sz = 28 + rand() * 38;
        alpha = 0.11 + rand() * 0.14;
      }

      bokehPos[i * 3 + 0] = x;
      bokehPos[i * 3 + 1] = y;
      bokehPos[i * 3 + 2] = z;
      bokehSize[i] = sz;
      bokehAlpha[i] = alpha;
      bokehPhase[i] = rand() * TWO_PI;

      // Hậu cảnh gần cửa sổ điểm xuyết vài hạt xanh ngọc dịu, còn lại vàng ấm/kem
      const cIdx = (!isForeground && i % 4 === 2) ? 2 : (i % 3 === 0 ? 0 : (i % 3 === 1 ? 1 : 3));
      const col = palette[cIdx];
      bokehColor[i * 3 + 0] = col.r;
      bokehColor[i * 3 + 1] = col.g;
      bokehColor[i * 3 + 2] = col.b;

      bokehMotion[i * 3] = 0.18 + rand() * 0.32;
      bokehMotion[i * 3 + 1] = 0.16 + rand() * 0.28;
      bokehMotion[i * 3 + 2] = 0.18 + rand() * 0.26;
      bokehMotionPhase[i] = rand() * TWO_PI;
    }
  }

  bokehGeo.setAttribute('position', new THREE.BufferAttribute(bokehPos, 3));
  bokehGeo.setAttribute('aSize', new THREE.BufferAttribute(bokehSize, 1));
  bokehGeo.setAttribute('aColor', new THREE.BufferAttribute(bokehColor, 3));
  bokehGeo.setAttribute('aAlpha', new THREE.BufferAttribute(bokehAlpha, 1));
  bokehGeo.setAttribute('aPhase', new THREE.BufferAttribute(bokehPhase, 1));
  bokehGeo.setAttribute('aMotion', new THREE.BufferAttribute(bokehMotion, 3));
  bokehGeo.setAttribute('aMotionPhase', new THREE.BufferAttribute(bokehMotionPhase, 1));

  const bokehMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: createBokehSpriteTexture() },
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTime: { value: 0.0 },
      uWarmFactor: { value: 0.35 }
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 aColor;
      attribute float aAlpha;
      attribute float aPhase;
      attribute vec3 aMotion;
      attribute float aMotionPhase;

      varying vec3 vColor;
      varying float vAlpha;

      uniform float uPixelRatio;
      uniform float uTime;
      uniform float uWarmFactor;

      void main() {
        vColor = aColor;
        float pulse = 0.72 + 0.28 * sin(uTime * 0.75 + aPhase);
        vAlpha = aAlpha * pulse * uWarmFactor;

        vec3 animatedPosition = position;
        animatedPosition.x = clamp(
          position.x + sin(uTime * aMotion.z + aMotionPhase) * aMotion.x,
          -9.4,
          9.4
        );
        animatedPosition.y = position.y
          + cos(uTime * (aMotion.z * 0.82) + aMotionPhase) * aMotion.y;
        vec4 mv = modelViewMatrix * vec4(animatedPosition, 1.0);
        float dist = max(-mv.z, 1.2);
        gl_PointSize = clamp(aSize * uPixelRatio * (8.0 / dist), 6.0, 96.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        if (tex.a <= 0.01) discard;
        gl_FragColor = vec4(vColor * tex.rgb * vAlpha, tex.a * vAlpha);
      }
    `
  });

  const bokehPoints = new THREE.Points(bokehGeo, bokehMat);
  bokehPoints.frustumCulled = false;
  scene.add(bokehPoints);

  function updateBokeh(time, animationTime) {
    if (bokehCount <= 0) return;
    bokehMat.uniforms.uTime.value = time;
    // Bokeh sáng đầy dần theo độ thắp sáng của cây thông
    bokehMat.uniforms.uWarmFactor.value =
      0.35 + 0.65 * smoothstepJS(0.4, 5.5, animationTime);
  }


  return {
    snowPoints,
    snowMat,
    updateSnow,
    bokehPoints,
    bokehMat,
    updateBokeh
  };
}
