import * as THREE from 'three';
import { CONFIG, TWO_PI } from '../config.js?v=fire-only-1';
import { smoothstepJS, createSeededRandom } from '../utils/math.js';

export function buildAtmosphere(ctx) {
  const { renderer, scene } = ctx;

  // =========================================================================
  // 4A. Hệ tuyết 3D GPU dùng chung cho cả Cửa sổ vòm & Cửa chính (1 draw call)
  //     Gộp 3 vùng ngoài trời + trộn xen kẽ deterministic cho quality.js drawRange
  // =========================================================================
  const nWindow = new THREE.Vector3(0, 0, -1); // từ trong phòng chỉ ra ngoài cửa sổ
  const nDoor = new THREE.Vector3(1, 0, 0);    // từ trong phòng chỉ ra ngoài cửa chính
  const windRaw = new THREE.Vector3()
    .addScaledVector(nWindow, 0.42)
    .addScaledVector(nDoor, 0.91)
    .normalize();
  const WIND_TILT_DEG = 12.5;
  const WIND_TAN = Math.tan(THREE.MathUtils.degToRad(WIND_TILT_DEG));

  const SNOW_ZONES = [
    {
      name: 'window',
      count: 170,
      boxMin: [-3.65, 0.55, -8.22],
      boxSize: [7.30, 7.60, 1.32],
      sizeRange: [3.2, 8.2],
      speedRange: [0.34, 0.62],
      alphaRange: [0.42, 0.88],
      swayMax: 0.042,
      tintRange: [0.15, 0.68]
    },
    {
      name: 'doorMain',
      count: 114,
      boxMin: [10.02, 0.14, 2.66],
      boxSize: [2.74, 4.06, 3.48],
      sizeRange: [2.8, 6.8],
      speedRange: [0.30, 0.56],
      alphaRange: [0.38, 0.82],
      swayMax: 0.036,
      tintRange: [0.10, 0.55]
    },
    {
      name: 'doorRim',
      count: 16,
      boxMin: [9.89, 0.20, 3.60],
      boxSize: [0.14, 3.05, 1.60],
      sizeRange: [2.2, 4.8],
      speedRange: [0.28, 0.50],
      alphaRange: [0.22, 0.50],
      swayMax: 0.010,
      tintRange: [0.15, 0.52]
    }
  ];

  const records = [];
  const rand = createSeededRandom(202612);
  for (let zIdx = 0; zIdx < SNOW_ZONES.length; zIdx++) {
    const z = SNOW_ZONES[zIdx];
    for (let i = 0; i < z.count; i++) {
      const sizeRoll = Math.pow(rand(), 1.45);
      const sx = rand() * z.boxSize[0];
      const sy = rand() * z.boxSize[1];
      const sz = rand() * z.boxSize[2];
      records.push({
        zone: z.name,
        boxMin: z.boxMin,
        boxSize: z.boxSize,
        seedPos: [sx, sy, sz],
        fallSpeed: z.speedRange[0] + rand() * (z.speedRange[1] - z.speedRange[0]),
        size: z.sizeRange[0] + sizeRoll * (z.sizeRange[1] - z.sizeRange[0]),
        opacity: z.alphaRange[0] + rand() * (z.alphaRange[1] - z.alphaRange[0]),
        phase: rand() * TWO_PI,
        sway: z.swayMax * (0.45 + 0.55 * rand()),
        tint: z.tintRange[0] + rand() * (z.tintRange[1] - z.tintRange[0])
      });
    }
  }

  // Deterministic Fisher-Yates shuffle để drawRange của quality.js giữ mật độ đều cả 2 cửa
  for (let i = records.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = records[i];
    records[i] = records[j];
    records[j] = tmp;
  }

  const totalSnowCount = records.length;
  const snowPositions = new Float32Array(totalSnowCount * 3);
  const snowBoxMin = new Float32Array(totalSnowCount * 3);
  const snowBoxSize = new Float32Array(totalSnowCount * 3);
  const snowFallSpeed = new Float32Array(totalSnowCount);
  const snowSize = new Float32Array(totalSnowCount);
  const snowOpacity = new Float32Array(totalSnowCount);
  const snowPhase = new Float32Array(totalSnowCount);
  const snowSway = new Float32Array(totalSnowCount);
  const snowTint = new Float32Array(totalSnowCount);

  for (let i = 0; i < totalSnowCount; i++) {
    const r = records[i];
    const i3 = i * 3;
    snowPositions[i3 + 0] = r.seedPos[0];
    snowPositions[i3 + 1] = r.seedPos[1];
    snowPositions[i3 + 2] = r.seedPos[2];
    snowBoxMin[i3 + 0] = r.boxMin[0];
    snowBoxMin[i3 + 1] = r.boxMin[1];
    snowBoxMin[i3 + 2] = r.boxMin[2];
    snowBoxSize[i3 + 0] = r.boxSize[0];
    snowBoxSize[i3 + 1] = r.boxSize[1];
    snowBoxSize[i3 + 2] = r.boxSize[2];
    snowFallSpeed[i] = r.fallSpeed;
    snowSize[i] = r.size;
    snowOpacity[i] = r.opacity;
    snowPhase[i] = r.phase;
    snowSway[i] = r.sway;
    snowTint[i] = r.tint;
  }

  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPositions, 3));
  snowGeo.setAttribute('aBoxMin', new THREE.BufferAttribute(snowBoxMin, 3));
  snowGeo.setAttribute('aBoxSize', new THREE.BufferAttribute(snowBoxSize, 3));
  snowGeo.setAttribute('aFallSpeed', new THREE.BufferAttribute(snowFallSpeed, 1));
  snowGeo.setAttribute('aSize', new THREE.BufferAttribute(snowSize, 1));
  snowGeo.setAttribute('aOpacity', new THREE.BufferAttribute(snowOpacity, 1));
  snowGeo.setAttribute('aPhase', new THREE.BufferAttribute(snowPhase, 1));
  snowGeo.setAttribute('aSway', new THREE.BufferAttribute(snowSway, 1));
  snowGeo.setAttribute('aTint', new THREE.BufferAttribute(snowTint, 1));
  snowGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(4.55, 4.35, -1.04), 12.2);

  const snowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
      uTime: { value: 0 },
      uWindDir: { value: new THREE.Vector2(windRaw.x, windRaw.z) },
      uWindTan: { value: WIND_TAN },
      uSnowCool: { value: new THREE.Color('#cbe7f8') },
      uSnowWhite: { value: new THREE.Color('#f4f9ff') }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aBoxMin;
      attribute vec3 aBoxSize;
      attribute float aFallSpeed;
      attribute float aSize;
      attribute float aOpacity;
      attribute float aPhase;
      attribute float aSway;
      attribute float aTint;

      varying float vOpacity;
      varying float vTint;

      uniform float uPixelRatio;
      uniform float uTime;
      uniform vec2 uWindDir;
      uniform float uWindTan;

      void main() {
        float fallDist = aFallSpeed * uTime;
        float horizDist = fallDist * uWindTan;

        vec3 wrapped;
        wrapped.x = mod(position.x + horizDist * uWindDir.x, aBoxSize.x);
        wrapped.y = mod(position.y - fallDist, aBoxSize.y);
        wrapped.z = mod(position.z + horizDist * uWindDir.y, aBoxSize.z);

        // Soft gentle flutter clamped strictly inside outdoor bounding box
        float swayX = sin(uTime * 0.72 + aPhase) * aSway;
        float swayZ = cos(uTime * 0.61 + aPhase * 1.3) * aSway * 0.65;
        wrapped.x = clamp(wrapped.x + swayX, 0.01, max(0.01, aBoxSize.x - 0.01));
        wrapped.y = clamp(wrapped.y, 0.01, max(0.01, aBoxSize.y - 0.01));
        wrapped.z = clamp(wrapped.z + swayZ, 0.01, max(0.01, aBoxSize.z - 0.01));

        // Smooth edge fade inside each outdoor volume so wraps never pop abruptly
        vec3 uvw = wrapped / max(aBoxSize, vec3(0.001));
        float fadeY = smoothstep(0.0, 0.08, uvw.y) * smoothstep(1.0, 0.92, uvw.y);
        float fadeX = aBoxSize.x < 0.25 ? 1.0 : smoothstep(0.0, 0.07, uvw.x) * smoothstep(1.0, 0.93, uvw.x);
        float fadeZ = smoothstep(0.0, 0.07, uvw.z) * smoothstep(1.0, 0.93, uvw.z);

        vec3 worldPos = aBoxMin + wrapped;
        vec4 mvPosition = modelViewMatrix * vec4(worldPos, 1.0);
        float dist = max(-mvPosition.z, 0.8);

        float depthFade = smoothstep(26.0, 6.0, dist) * smoothstep(0.6, 1.8, dist);
        vOpacity = aOpacity * fadeX * fadeY * fadeZ * depthFade;
        vTint = aTint;

        gl_PointSize = clamp(aSize * uPixelRatio * (8.2 / dist), 1.4, 11.5);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSnowCool;
      uniform vec3 uSnowWhite;
      varying float vOpacity;
      varying float vTint;

      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float soft = 1.0 - smoothstep(0.25, 1.0, r);
        vec3 col = mix(uSnowCool, uSnowWhite, vTint);
        gl_FragColor = vec4(col, soft * vOpacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.name = 'unifiedOutdoorSnow3D';
  snowPoints.frustumCulled = true;
  scene.add(snowPoints);

  function updateSnow(time) {
    snowMat.uniforms.uTime.value = time;
  }

  const snowInfo = {
    totalCount: totalSnowCount,
    windDir: { x: Number(windRaw.x.toFixed(4)), y: 0, z: Number(windRaw.z.toFixed(4)) },
    windTiltDeg: WIND_TILT_DEG,
    dotWindow: Number(windRaw.dot(nWindow).toFixed(4)),
    dotDoor: Number(windRaw.dot(nDoor).toFixed(4)),
    zones: SNOW_ZONES.map((z) => ({ name: z.name, count: z.count, boxMin: z.boxMin, boxSize: z.boxSize })),
    zoneOrder: records.map((r) => r.zone)
  };
  records.length = 0;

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
    snowInfo,
    bokehPoints,
    bokehMat,
    updateBokeh
  };
}
