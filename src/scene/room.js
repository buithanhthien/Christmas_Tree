import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG, TWO_PI } from '../config.js?v=perf-lite-1';
import { clamp, createSeededRandom } from '../utils/math.js';

export function buildRoomAndDecor(ctx) {
  const { scene, renderer, SAFE_CABINET, SIDE_DOOR } = ctx;

  // =========================================================================
  // 1. KHÔNG GIAN PHÒNG GỖ ẤM ÁP: Sàn gỗ CanvasTexture, Thảm tròn, Tường & Cửa sổ vòm
  // =========================================================================
  const groundUniforms = {
    uLowerGlow: { value: 0.0 },
    uTreeCoverage: { value: 0.0 },
    uCometWorldPos: { value: new THREE.Vector3(0, 0.5, 2) },
    uCometStrength: { value: 0.0 },
    uTime: { value: 0.0 },
    uWarmColor: { value: new THREE.Color(CONFIG.colors.woodWarmBounce) },
    uAuroraTint: { value: new THREE.Color('#2d9e96') }
  };

  // 1A. Tạo CanvasTexture vân ván sàn gỗ nâu trầm ấm tự nhiên
  function createHardwoodFloorTextures() {
    const drawSize = 1024;
    const size = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = size;
    diffCanvas.height = size;
    const ctx = diffCanvas.getContext('2d');
    ctx.scale(size / drawSize, size / drawSize);

    const rand = createSeededRandom(3105);
    const rows = 10;
    const rowH = drawSize / rows;

    ctx.fillStyle = '#20120a';
    ctx.fillRect(0, 0, drawSize, drawSize);

    for (let row = 0; row < rows; row++) {
      const y0 = row * rowH;
      const plankCols = 3;
      const colW = drawSize / plankCols;
      const rowOffset = (row % 2) * (colW * 0.46) + (rand() - 0.5) * 35;

      for (let col = -1; col <= plankCols; col++) {
        const x0 = col * colW + rowOffset;
        const toneShift = (rand() - 0.5) * 16;
        const rBase = clamp(Math.round(52 + toneShift), 28, 76);
        const gBase = clamp(Math.round(30 + toneShift * 0.62), 15, 48);
        const bBase = clamp(Math.round(17 + toneShift * 0.36), 8, 30);

        const grad = ctx.createLinearGradient(x0, y0, x0, y0 + rowH);
        grad.addColorStop(0, `rgb(${rBase - 4}, ${gBase - 3}, ${bBase - 2})`);
        grad.addColorStop(0.5, `rgb(${rBase + 4}, ${gBase + 2}, ${bBase + 1})`);
        grad.addColorStop(1, `rgb(${rBase - 5}, ${gBase - 3}, ${bBase - 2})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x0 + 1.5, y0 + 1.5, colW - 3, rowH - 3);

        // Vẽ các thớ vân gỗ dọc tự nhiên
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 + 2, y0 + 2, colW - 4, rowH - 4);
        ctx.clip();

        for (let g = 0; g < 26; g++) {
          const gy = y0 + (g / 26) * rowH + (rand() - 0.5) * 4;
          const wave = (rand() - 0.5) * 8;
          const darkGrain = g % 2 === 0;
          ctx.strokeStyle = darkGrain
            ? `rgba(14, 7, 3, ${0.12 + rand() * 0.15})`
            : `rgba(112, 68, 38, ${0.08 + rand() * 0.10})`;
          ctx.lineWidth = 0.8 + rand() * 1.8;
          ctx.beginPath();
          ctx.moveTo(x0, gy);
          ctx.bezierCurveTo(
            x0 + colW * 0.33, gy + wave,
            x0 + colW * 0.66, gy - wave,
            x0 + colW, gy + (rand() - 0.5) * 3
          );
          ctx.stroke();
        }

        // Mắt gỗ tự nhiên tinh tế trên một số tấm ván
        if (rand() > 0.58) {
          const kx = x0 + colW * (0.22 + 0.56 * rand());
          const ky = y0 + rowH * (0.28 + 0.44 * rand());
          const kGrad = ctx.createRadialGradient(kx, ky, 1, kx, ky, 14 + rand() * 10);
          kGrad.addColorStop(0, 'rgba(18, 9, 4, 0.48)');
          kGrad.addColorStop(0.55, 'rgba(32, 17, 8, 0.20)');
          kGrad.addColorStop(1, 'rgba(32, 17, 8, 0)');
          ctx.fillStyle = kGrad;
          ctx.beginPath();
          ctx.ellipse(kx, ky, 18, 7, 0, 0, TWO_PI);
          ctx.fill();
        }
        ctx.restore();

        // Đường khe ghép dọc giữa hai tấm ván
        ctx.fillStyle = 'rgba(8, 4, 2, 0.78)';
        ctx.fillRect(x0, y0, 2.2, rowH);
      }

      // Đường khe ghép ngang giữa các hàng ván
      ctx.fillStyle = 'rgba(7, 3, 1, 0.85)';
      ctx.fillRect(0, y0, drawSize, 2.4);
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4.5, 4.5);
    map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    return { map };
  }

  function createWoodFloor() {
    const { map } = createHardwoodFloorTextures();
    const roomDepth = CONFIG.livingRoom.backWallZ - CONFIG.livingRoom.frontWallZ + 0.4;
    const geo = new THREE.PlaneGeometry(CONFIG.livingRoom.width, roomDepth, 1, 1);
    geo.rotateX(-Math.PI / 2);

    // Dùng MeshLambertMaterial + custom warm/aurora bounce shader giúp mượt 60 FPS và phản sáng êm tự nhiên
    const mat = new THREE.MeshLambertMaterial({
      map
    });

    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, groundUniforms);
      shader.uniforms.uAuroraEnabled = { value: CONFIG.enableAurora ? 1.0 : 0.0 };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vFloorWorldPos;
          `
        )
        .replace(
          '#include <worldpos_vertex>',
          /* glsl */ `
          #include <worldpos_vertex>
          vFloorWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uLowerGlow;
          uniform float uTreeCoverage;
          uniform vec3 uCometWorldPos;
          uniform float uCometStrength;
          uniform float uTime;
          uniform vec3 uWarmColor;
          uniform vec3 uAuroraTint;
          uniform float uAuroraEnabled;
          varying vec3 vFloorWorldPos;
          `
        )
        .replace(
          '#include <tonemapping_fragment>',
          /* glsl */ `
          float r = length(vFloorWorldPos.xz);

          // Bóng đổ tiếp xúc mềm quanh mép thảm tròn và gầm tán thông
          float dRug = (r - 2.60) * 5.2;
          float rugEdgeAO = 1.0 - 0.55 * exp(-dRug * dRug);
          float treeSkirtShadow = 1.0 - 0.36 * uTreeCoverage * exp(-r * r * 0.14);
          gl_FragColor.rgb *= rugEdgeAO * treeSkirtShadow;

          // Ánh sáng vàng ấm từ dây đèn và quả châu phản chiếu lấp lánh trên vân sàn gỗ
          float dPool = max(r - 2.35, 0.0) * 0.62;
          float warmPool = exp(-dPool * dPool) * smoothstep(1.8, 2.65, r);
          float angle = atan(vFloorWorldPos.x, vFloorWorldPos.z);
          float shimmer = 0.86 + 0.14 * sin(angle * 9.0 - uTime * 1.7) * cos(angle * 6.0 + uTime * 1.2);
          vec3 bounce = uWarmColor * warmPool * shimmer * uLowerGlow * 0.34;

          // Đốm phản chiếu động trên mặt sàn gỗ khi đầu tia comet lướt qua tầng dưới
          vec3 toComet = uCometWorldPos - vFloorWorldPos;
          float cometDist2 = dot(toComet, toComet);
          float heightAtten = exp(-max(uCometWorldPos.y - 0.35, 0.0) * 0.72);
          bounce += vec3(1.0, 0.68, 0.26) * (uCometStrength * heightAtten * 0.95 / (0.65 + cometDist2 * 1.15));

          // Ánh trăng & cực quang dịu hắt nhẹ từ khung cửa sổ lớn lên phần sàn phía sau cây
          float wx = vFloorWorldPos.x * 0.32;
          float windowBeam = exp(-wx * wx)
                           * (1.0 - smoothstep(-6.45, -2.45, vFloorWorldPos.z))
                           * smoothstep(-7.05, -5.85, vFloorWorldPos.z);
          bounce += mix(vec3(0.16, 0.30, 0.42), uAuroraTint, 0.55 * uAuroraEnabled) * windowBeam * 0.16;

          gl_FragColor.rgb += bounce;

          // Dìm tối tự nhiên (vignette) về phía rìa & góc phòng để cây thông nổi bật tuyệt đối
          float roomVignette = 1.0 - smoothstep(
            ${CONFIG.floorVignetteStart.toFixed(1)},
            ${CONFIG.floorVignetteEnd.toFixed(1)},
            length(vFloorWorldPos.xz * vec2(0.86, 1.05))
          );
          gl_FragColor.rgb *= mix(${CONFIG.floorEdgeBrightness.toFixed(2)}, 1.0, roomVignette);

          #include <tonemapping_fragment>
          `
        );
    };

    const floor = new THREE.Mesh(geo, mat);
    floor.position.z = (CONFIG.livingRoom.frontWallZ + CONFIG.livingRoom.backWallZ) * 0.5;
    return floor;
  }

  scene.add(createWoodFloor());

  // 1B. Thảm tròn mùa đông ấm cúng dưới gốc cây (CanvasTexture dệt họa tiết Bắc Âu dịu)
  function createCozyCircularRug(giftFootprints) {
    const drawSize = 1024;
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.scale(size / drawSize, size / drawSize);
    const cx = drawSize / 2;
    const cy = drawSize / 2;
    const maxR = drawSize * 0.485;

    ctx.fillStyle = '#470e14';
    ctx.fillRect(0, 0, drawSize, drawSize);

    // Nền thảm đỏ rượu trầm chuyển sắc ấm
    const baseGrad = ctx.createRadialGradient(cx, cy, maxR * 0.08, cx, cy, maxR);
    baseGrad.addColorStop(0, '#3a0b10');
    baseGrad.addColorStop(0.55, '#5e141b');
    baseGrad.addColorStop(0.82, '#4d1016');
    baseGrad.addColorStop(0.85, '#cbb089');
    baseGrad.addColorStop(0.93, '#c3a67d');
    baseGrad.addColorStop(0.95, '#3f0d12');
    baseGrad.addColorStop(1.0, '#2c090d');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR, 0, TWO_PI);
    ctx.fill();

    // Vòng chỉ dệt vàng kem & xanh thông trầm tinh tế
    const drawRing = (rFrac, width, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * rFrac, 0, TWO_PI);
      ctx.stroke();
    };

    drawRing(0.28, 3.5, 'rgba(214, 178, 118, 0.32)');
    drawRing(0.77, 4.0, 'rgba(218, 184, 124, 0.55)');
    drawRing(0.80, 7.0, 'rgba(18, 52, 33, 0.72)');
    drawRing(0.83, 3.0, 'rgba(218, 184, 124, 0.65)');
    drawRing(0.945, 5.0, 'rgba(198, 152, 78, 0.65)');

    // Họa tiết thoi Bắc Âu mùa đông chạy quanh vành kem của thảm
    const motifCount = 36;
    const motifR = maxR * 0.89;
    for (let i = 0; i < motifCount; i++) {
      const a = (i / motifCount) * TWO_PI;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * motifR, cy + Math.sin(a) * motifR);
      ctx.rotate(a + Math.PI / 2);

      ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 18, 26, 0.82)' : 'rgba(20, 58, 36, 0.82)';
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(212, 172, 96, 0.85)';
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }

    // Viền bện thừng nhỏ ngoài cùng của tấm thảm
    const braidCount = 120;
    for (let i = 0; i < braidCount; i++) {
      const a = (i / braidCount) * TWO_PI;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(198, 168, 124, 0.52)' : 'rgba(120, 34, 38, 0.52)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (maxR * 0.985), cy + Math.sin(a) * (maxR * 0.985), 5.2, 0, TWO_PI);
      ctx.fill();
    }

    // Sợi vải dệt mịn li ti (fabric micro-grain) giúp mặt thảm có chất liệu len ấm
    const rand = createSeededRandom(7070);
    for (let i = 0; i < 6500; i++) {
      const rr = Math.sqrt(rand()) * maxR;
      const aa = rand() * TWO_PI;
      const px = cx + Math.cos(aa) * rr;
      const py = cy + Math.sin(aa) * rr;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255, 238, 210, 0.045)' : 'rgba(12, 4, 4, 0.065)';
      ctx.fillRect(px, py, 2.2, 2.2);
    }

    // Bóng tiếp xúc mềm dưới đáy các hộp quà đặt trên thảm
    for (let i = 0; i < giftFootprints.length; i++) {
      const g = giftFootprints[i];
      // Đối chiếu hệ tọa độ 3D (x, z) lên UV mặt trên CylinderGeometry của Three.js
      const gx = cx + (g.x / 2.60) * maxR;
      const gy = cy + (g.z / 2.60) * maxR;
      const gr = (Math.max(g.w, g.d) / 2.60) * maxR * 0.92;
      const sGrad = ctx.createRadialGradient(gx, gy, gr * 0.15, gx, gy, gr);
      sGrad.addColorStop(0, 'rgba(6, 2, 3, 0.52)');
      sGrad.addColorStop(0.6, 'rgba(6, 2, 3, 0.22)');
      sGrad.addColorStop(1, 'rgba(6, 2, 3, 0)');
      ctx.fillStyle = sGrad;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, TWO_PI);
      ctx.fill();
    }

    const rugTex = new THREE.CanvasTexture(canvas);
    rugTex.colorSpace = THREE.SRGBColorSpace;
    rugTex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const rugGeo = new THREE.CylinderGeometry(2.56, 2.62, 0.028, 72, 1);
    const rugMat = new THREE.MeshLambertMaterial({
      map: rugTex
    });

    rugMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, groundUniforms);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vRugWorldPos;
          `
        )
        .replace(
          '#include <worldpos_vertex>',
          /* glsl */ `
          #include <worldpos_vertex>
          vRugWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uLowerGlow;
          uniform float uTreeCoverage;
          uniform vec3 uCometWorldPos;
          uniform float uCometStrength;
          uniform float uTime;
          uniform vec3 uWarmColor;
          varying vec3 vRugWorldPos;
          `
        )
        .replace(
          '#include <tonemapping_fragment>',
          /* glsl */ `
          float r = length(vRugWorldPos.xz);

          // Bóng đổ tiếp xúc đậm ngay chân thân cây gỗ và bóng râm mềm dưới tán lá
          float trunkAO = 1.0 - 0.68 * exp(-r * r * 16.0);
          float skirtAO = 1.0 - 0.56 * uTreeCoverage * exp(-r * r * 0.42);
          gl_FragColor.rgb *= trunkAO * skirtAO;

          // Quầng sáng vàng ấm từ dây đèn tầng dưới hắt trực tiếp xuống viền mặt thảm
          float ringDist = abs(r - 2.02);
          float warmRing = exp(-ringDist * ringDist * 1.45);
          float angle = atan(vRugWorldPos.x, vRugWorldPos.z);
          float ripple = 0.85 + 0.15 * sin(angle * 10.0 - uTime * 1.8);
          vec3 warmAdd = uWarmColor * warmRing * ripple * uLowerGlow * 0.36;

          // Đốm sáng quét trên thảm theo đầu tia sáng dẫn đường (comet)
          vec3 toComet = uCometWorldPos - vRugWorldPos;
          float cometDist2 = dot(toComet, toComet);
          float heightAtten = exp(-max(uCometWorldPos.y - 0.35, 0.0) * 0.72);
          warmAdd += vec3(1.0, 0.70, 0.28) * (uCometStrength * heightAtten * 0.90 / (0.55 + cometDist2 * 1.25));

          gl_FragColor.rgb += warmAdd;
          #include <tonemapping_fragment>
          `
        );
    };

    const rugMesh = new THREE.Mesh(rugGeo, rugMat);
    rugMesh.position.y = 0.014;
    return rugMesh;
  }

  // -------------------------------------------------------------------------
  // 1C & 2. Tường phòng gỗ mờ sâu, Khung cửa sổ vòm lớn, Cực quang & Tuyết ngoài trời
  // -------------------------------------------------------------------------
  let skyPlaneMatRef = null;
  let windowGlassMatRef = null;

  function createCozyRoomAndWindow() {
    const roomGroup = new THREE.Group();

    const WALL_Z = CONFIG.livingRoom.frontWallZ;
    const ROOM_BACK_Z = CONFIG.livingRoom.backWallZ;
    const ROOM_W = CONFIG.livingRoom.width;
    const ROOM_D = ROOM_BACK_Z - WALL_Z;
    const ROOM_CEILING_Y = CONFIG.livingRoom.ceilingY;
    const ROOM_CENTER_Z = (ROOM_BACK_Z + WALL_Z) * 0.5;
    const WIN_HALF_W = 3.15;      // Rộng 6.3 đơn vị ôm trọn khung cây thông phía sau
    const WIN_SILL_Y = 0.78;
    const WIN_SPRING_Y = 4.55;    // Điểm bắt đầu vòm cong
    const WIN_ARCH_R = WIN_HALF_W; // Đỉnh vòm đạt y = 7.70 (cao hơn ngôi sao đỉnh một cách cân đối)

    // 1. Bầu trời đêm sâu + Cực quang (Aurora Borealis) uốn lượn bên ngoài cửa sổ
    const skyPlaneGeo = new THREE.PlaneGeometry(11.0, 9.6);
    const skyPlaneMat = new THREE.ShaderMaterial({
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0.0 },
        uEnableAurora: { value: CONFIG.enableAurora ? 1.0 : 0.0 }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uEnableAurora;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise2D(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec2 uv = vUv;

          // Nền trời đêm mùa đông sâu thẳm ngoài cửa sổ (giữ nền đêm tối sâu làm nổi bật ngôi sao vàng đỉnh cây)
          vec3 nightTop = vec3(0.007, 0.016, 0.042);
          vec3 nightMid = vec3(0.013, 0.036, 0.068);
          vec3 nightHorizon = vec3(0.025, 0.068, 0.095);

          vec3 col = mix(nightHorizon, nightMid, smoothstep(0.08, 0.52, uv.y));
          col = mix(col, nightTop, smoothstep(0.46, 0.95, uv.y));

          // Vài chấm sao nhỏ mờ lấp lánh trên bầu trời đêm sâu
          vec2 starGrid = uv * vec2(54.0, 44.0);
          vec2 starId = floor(starGrid);
          vec2 starUv = fract(starGrid) - 0.5;
          float starSeed = hash21(starId);
          if (starSeed > 0.87 && uv.y > 0.20) {
            vec2 offset = (vec2(hash21(starId + 7.1), hash21(starId + 13.7)) - 0.5) * 0.55;
            float d = length(starUv - offset);
            float twinkle = 0.58 + 0.42 * sin(uTime * (1.3 + starSeed * 2.4) + starSeed * 30.0);
            float starDot = smoothstep(0.12, 0.01, d) * twinkle * smoothstep(0.20, 0.48, uv.y);
            col += vec3(0.82, 0.92, 1.0) * starDot * 0.62;
          }

          // Dải Cực quang (Aurora Borealis) uốn lượn mềm mại thành từng dải lụa trên nền trời đêm tối:
          // tông xanh ngọc (teal) - xanh lá dịu - tím nhạt
          if (uEnableAurora > 0.5) {
            float t = uTime * 0.20;

            float sweep1 = 0.45 + 0.11 * sin((uv.x - 0.18) * 5.4 + t * 1.05)
                         + 0.045 * cos(uv.x * 9.5 - t * 0.80)
                         + (noise2D(vec2(uv.x * 3.8 + t * 0.32, t * 0.22)) - 0.5) * 0.08;
            float curtain1 = smoothstep(sweep1 - 0.06, sweep1 + 0.02, uv.y)
                           * exp(-max(uv.y - sweep1, 0.0) * 5.4);
            float rays1 = pow(0.32 + 0.68 * noise2D(vec2(uv.x * 24.0 + sweep1 * 5.0 - t * 0.42, uv.y * 2.8)), 1.65);
            curtain1 *= rays1;

            float sweep2 = 0.62 - 0.09 * cos((uv.x - 0.52) * 5.8 - t * 0.88)
                         + 0.04 * sin(uv.x * 10.5 + t * 0.68);
            float curtain2 = smoothstep(sweep2 - 0.07, sweep2 + 0.025, uv.y)
                           * exp(-max(uv.y - sweep2, 0.0) * 5.0);
            float rays2 = pow(0.35 + 0.65 * noise2D(vec2(uv.x * 17.0 - sweep2 * 4.0 + t * 0.30, uv.y * 2.4 + 3.7)), 1.55);
            curtain2 *= rays2;

            float sweep3 = 0.30 + 0.06 * sin(uv.x * 6.4 - t * 0.72 + 2.1);
            float curtain3 = smoothstep(sweep3 - 0.06, sweep3 + 0.02, uv.y)
                           * exp(-max(uv.y - sweep3, 0.0) * 6.0)
                           * (0.4 + 0.6 * noise2D(vec2(uv.x * 18.0 + t * 0.25, uv.y * 3.0)));

            vec3 cTeal = vec3(0.05, 0.52, 0.54);
            vec3 cSoftGreen = vec3(0.12, 0.66, 0.40);
            vec3 cSoftViolet = vec3(0.42, 0.20, 0.68);

            float h1 = clamp((uv.y - sweep1) * 3.6, 0.0, 1.0);
            vec3 col1 = mix(cSoftGreen, cTeal, smoothstep(0.0, 0.38, h1));
            col1 = mix(col1, cSoftViolet, smoothstep(0.32, 0.88, h1));

            float h2 = clamp((uv.y - sweep2) * 3.4, 0.0, 1.0);
            vec3 col2 = mix(cTeal, cSoftViolet, smoothstep(0.08, 0.78, h2));

            vec3 aurora = col1 * curtain1 * 0.52
                        + col2 * curtain2 * 0.42
                        + mix(cTeal, cSoftGreen, 0.5) * curtain3 * 0.34;
            aurora *= smoothstep(0.14, 0.26, uv.y) * smoothstep(0.98, 0.82, uv.y);
            col += aurora;
          }

          // Bóng đồi tuyết & rặng thông xa mờ ảo phía chân trời ngoài cửa sổ
          float hill = 0.14 + 0.035 * sin(uv.x * 5.2 + 0.6) + 0.018 * cos(uv.x * 11.0);
          float distantTrees = hill + 0.024 * noise2D(vec2(uv.x * 48.0, 1.0));
          float treeMask = smoothstep(distantTrees + 0.012, distantTrees - 0.008, uv.y);
          vec3 silhouetteCol = vec3(0.014, 0.030, 0.044);
          col = mix(col, silhouetteCol, treeMask * 0.88);

          // Sương mờ nhẹ ở chân trời ngoài trời giúp hậu cảnh có chiều sâu êm mắt
          float dHill = (uv.y - hill) * 8.5;
          float mist = exp(-dHill * dHill) * 0.12;
          col += vec3(0.12, 0.28, 0.34) * mist;

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });

    skyPlaneMatRef = skyPlaneMat;
    const skyPlane = new THREE.Mesh(skyPlaneGeo, skyPlaneMat);
    skyPlane.position.set(0, 4.35, WALL_Z - 1.5);
    roomGroup.add(skyPlane);

    // 2. Bức tường phòng gỗ tối trầm ấm (làm mờ sâu mềm mại bằng CanvasTexture pre-blurred)
    //    khoét đúng ô cửa sổ kính vòm ở chính giữa phía sau cây thông
    const WALL_W = ROOM_W;
    const WALL_H = ROOM_CEILING_Y;
    const wallCanvas = document.createElement('canvas');
    wallCanvas.width = 512;
    wallCanvas.height = 256;
    const wCtx = wallCanvas.getContext('2d');

    const mapX = (wx) => ((wx + WALL_W / 2) / WALL_W) * wallCanvas.width;
    const mapY = (wy) => (1 - wy / WALL_H) * wallCanvas.height;

    // Vẽ lên buffer phụ rồi áp blur quang học nhẹ 1 lần duy nhất lúc khởi tạo (0ms tốn GPU mỗi frame!)
    const rawWall = document.createElement('canvas');
    rawWall.width = 512;
    rawWall.height = 256;
    const rw = rawWall.getContext('2d');
    rw.scale(0.5, 0.5);

    // Nền tường gỗ ấm trầm (sáng dịu ấm quanh khung cửa sổ và dìm tối mềm về 4 góc phòng)
    const wallBg = rw.createRadialGradient(512, 290, 80, 512, 270, 520);
    wallBg.addColorStop(0, '#3b2418');
    wallBg.addColorStop(0.45, '#271710');
    wallBg.addColorStop(0.78, '#140c09');
    wallBg.addColorStop(1, '#080608');
    rw.fillStyle = wallBg;
    rw.fillRect(0, 0, 1024, 512);

    // Các ván tường gỗ dọc mờ dịu (low-contrast cabin timber paneling)
    const plankCount = 32;
    const pW = 1024 / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const px = i * pW;
      rw.fillStyle = i % 2 === 0 ? 'rgba(66, 40, 25, 0.24)' : 'rgba(26, 15, 10, 0.22)';
      rw.fillRect(px, 0, pW - 2.5, 512);
      rw.fillStyle = 'rgba(7, 4, 3, 0.62)';
      rw.fillRect(px, 0, 2.5, 512);
    }

    // Phào ốp chân tường gỗ (wainscoting & baseboard)
    const wainscotY = (1 - 1.45 / WALL_H) * 512;
    const baseBoardY = (1 - 0.28 / WALL_H) * 512;
    rw.fillStyle = 'rgba(38, 22, 14, 0.58)';
    rw.fillRect(0, wainscotY, 1024, 512 - wainscotY);
    rw.fillStyle = 'rgba(92, 58, 36, 0.45)';
    rw.fillRect(0, wainscotY - 3, 1024, 6);
    rw.fillStyle = 'rgba(18, 10, 6, 0.78)';
    rw.fillRect(0, baseBoardY, 1024, 512 - baseBoardY);

    // Áp độ mờ quang học nhẹ để bức tường xa trông out-of-focus tự nhiên như ống kính máy ảnh
    wCtx.filter = 'blur(3px)';
    wCtx.drawImage(rawWall, 0, 0);
    wCtx.filter = 'none';

    // Lớp vignette tối sâu ở hai bên mép và trần phòng
    const vig = wCtx.createRadialGradient(256, 145, 72, 256, 138, 252);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(0.62, 'rgba(5, 5, 8, 0.28)');
    vig.addColorStop(1, 'rgba(4, 4, 7, 0.85)');
    wCtx.fillStyle = vig;
    wCtx.fillRect(0, 0, 512, 256);

    // Khoét trong suốt 100% (nới nhẹ +0.05 để mép khoét nằm gọn bên dưới gờ khung gỗ 3D, không lộ răng cưa)
    wCtx.globalCompositeOperation = 'destination-out';
    wCtx.fillStyle = '#000000';
    wCtx.beginPath();
    const cutHalfW = WIN_HALF_W + 0.05;
    const xLeft = mapX(-cutHalfW);
    const xRight = mapX(cutHalfW);
    const yBottom = mapY(WIN_SILL_Y - 0.03);
    const ySpring = mapY(WIN_SPRING_Y);
    const archRx = (cutHalfW / WALL_W) * wallCanvas.width;
    const archRy = (cutHalfW / WALL_H) * wallCanvas.height;

    wCtx.moveTo(xLeft, yBottom);
    wCtx.lineTo(xLeft, ySpring);
    wCtx.ellipse(wallCanvas.width * 0.5, ySpring, archRx, archRy, 0, Math.PI, 0, false);
    wCtx.lineTo(xRight, yBottom);
    wCtx.closePath();
    wCtx.fill();
    wCtx.globalCompositeOperation = 'source-over';

    const wallTex = new THREE.CanvasTexture(wallCanvas);
    wallTex.colorSpace = THREE.SRGBColorSpace;

    const backWallMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(WALL_W, WALL_H),
      new THREE.MeshLambertMaterial({
        map: wallTex,
        emissiveMap: wallTex,
        emissive: new THREE.Color('#ffd8b0'),
        emissiveIntensity: 0.45,
        transparent: false,
        alphaTest: 0.5
      })
    );
    backWallMesh.position.set(0, WALL_H / 2 - 0.02, WALL_Z);
    roomGroup.add(backWallMesh);

    const plankCanvas = document.createElement('canvas');
    plankCanvas.width = 512;
    plankCanvas.height = 256;
    const plankCtx = plankCanvas.getContext('2d');
    plankCtx.fillStyle = '#382519';
    plankCtx.fillRect(0, 0, plankCanvas.width, plankCanvas.height);
    for (let i = 0; i < 32; i++) {
      const x = (i / 32) * plankCanvas.width;
      const shade = i % 2 === 0 ? '#3d291b' : '#332116';
      const plank = plankCtx.createLinearGradient(x, 0, x + plankCanvas.width / 32, 0);
      plank.addColorStop(0, shade);
      plank.addColorStop(0.48, i % 2 === 0 ? '#49301f' : '#3c281a');
      plank.addColorStop(1, '#28180f');
      plankCtx.fillStyle = plank;
      plankCtx.fillRect(x, 0, plankCanvas.width / 32 - 2, plankCanvas.height);
      plankCtx.fillStyle = 'rgba(11, 6, 4, 0.62)';
      plankCtx.fillRect(x, 0, 2, plankCanvas.height);
      for (let grain = 0; grain < 7; grain++) {
        const gy = (grain / 7) * plankCanvas.height + ((i * 13 + grain * 17) % 19);
        plankCtx.strokeStyle = grain % 2 === 0
          ? 'rgba(112, 70, 42, 0.16)'
          : 'rgba(13, 7, 4, 0.20)';
        plankCtx.lineWidth = 1 + (grain % 3);
        plankCtx.beginPath();
        plankCtx.moveTo(x + 4, gy);
        plankCtx.bezierCurveTo(x + 28, gy - 5, x + 7, gy + 6, x + 20, gy + 2);
        plankCtx.stroke();
      }
    }
    const plankWallTexture = new THREE.CanvasTexture(plankCanvas);
    plankWallTexture.colorSpace = THREE.SRGBColorSpace;
    plankWallTexture.wrapS = THREE.RepeatWrapping;
    plankWallTexture.wrapT = THREE.RepeatWrapping;
    plankWallTexture.repeat.set(2.1, 1.35);

    const rightWallCanvas = document.createElement('canvas');
    rightWallCanvas.width = 512;
    rightWallCanvas.height = 256;
    const rightWallCtx = rightWallCanvas.getContext('2d');
    const wallTileWidth = rightWallCanvas.width / plankWallTexture.repeat.x;
    const wallTileHeight = rightWallCanvas.height / plankWallTexture.repeat.y;
    for (let tileY = 0; tileY < plankWallTexture.repeat.y; tileY++) {
      for (let tileX = 0; tileX < plankWallTexture.repeat.x; tileX++) {
        rightWallCtx.drawImage(
          plankCanvas,
          tileX * wallTileWidth,
          tileY * wallTileHeight,
          wallTileWidth,
          wallTileHeight
        );
      }
    }
    const doorCutHalfWidth = SIDE_DOOR.width * 0.5 + 0.055;
    const doorCutX = ((SIDE_DOOR.centerZ - WALL_Z) / ROOM_D) * rightWallCanvas.width;
    const doorCutRx = (doorCutHalfWidth / ROOM_D) * rightWallCanvas.width;
    const doorCutRy = (doorCutHalfWidth / WALL_H) * rightWallCanvas.height;
    const doorSpringCanvasY = (1 - SIDE_DOOR.springY / WALL_H) * rightWallCanvas.height;
    const doorBottomCanvasY = rightWallCanvas.height;
    rightWallCtx.globalCompositeOperation = 'destination-out';
    rightWallCtx.beginPath();
    rightWallCtx.moveTo(doorCutX - doorCutRx, doorBottomCanvasY);
    rightWallCtx.lineTo(doorCutX - doorCutRx, doorSpringCanvasY);
    rightWallCtx.ellipse(
      doorCutX,
      doorSpringCanvasY,
      doorCutRx,
      doorCutRy,
      0,
      Math.PI,
      Math.PI * 2,
      false
    );
    rightWallCtx.lineTo(doorCutX + doorCutRx, doorBottomCanvasY);
    rightWallCtx.closePath();
    rightWallCtx.fill();
    rightWallCtx.globalCompositeOperation = 'source-over';
    const rightWallTexture = new THREE.CanvasTexture(rightWallCanvas);
    rightWallTexture.colorSpace = THREE.SRGBColorSpace;

    const safeWallCanvas = document.createElement('canvas');
    safeWallCanvas.width = 512;
    safeWallCanvas.height = 256;
    const safeWallCtx = safeWallCanvas.getContext('2d');
    for (let tileY = 0; tileY < plankWallTexture.repeat.y; tileY++) {
      for (let tileX = 0; tileX < plankWallTexture.repeat.x; tileX++) {
        safeWallCtx.drawImage(
          plankCanvas,
          tileX * wallTileWidth,
          tileY * wallTileHeight,
          wallTileWidth,
          wallTileHeight
        );
      }
    }
    const safeCutWidth = (SAFE_CABINET.openingWidth / ROOM_D) * safeWallCanvas.width;
    const safeCutCenterX = ((ROOM_BACK_Z - SAFE_CABINET.centerZ) / ROOM_D) * safeWallCanvas.width;
    const safeCutTopY = (1 - (SAFE_CABINET.openingBottomY + SAFE_CABINET.openingHeight) / WALL_H)
      * safeWallCanvas.height;
    const safeCutBottomY = (1 - SAFE_CABINET.openingBottomY / WALL_H) * safeWallCanvas.height;
    safeWallCtx.globalCompositeOperation = 'destination-out';
    safeWallCtx.fillRect(
      safeCutCenterX - safeCutWidth * 0.5,
      safeCutTopY,
      safeCutWidth,
      safeCutBottomY - safeCutTopY
    );
    safeWallCtx.globalCompositeOperation = 'source-over';
    const safeWallTexture = new THREE.CanvasTexture(safeWallCanvas);
    safeWallTexture.colorSpace = THREE.SRGBColorSpace;

    const closedWallMat = new THREE.MeshLambertMaterial({
      map: plankWallTexture
    });
    const doorWallMat = new THREE.MeshLambertMaterial({
      map: rightWallTexture,
      transparent: true,
      alphaTest: 0.5
    });
    const safeWallMat = new THREE.MeshLambertMaterial({
      map: safeWallTexture,
      transparent: true,
      alphaTest: 0.5
    });
    const sideLeft = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), safeWallMat);
    sideLeft.position.set(-ROOM_W / 2, WALL_H / 2, ROOM_CENTER_Z);
    sideLeft.rotation.y = Math.PI / 2;
    roomGroup.add(sideLeft);

    const sideRight = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_D, WALL_H), doorWallMat);
    sideRight.position.set(ROOM_W / 2, WALL_H / 2, ROOM_CENTER_Z);
    sideRight.rotation.y = -Math.PI / 2;
    roomGroup.add(sideRight);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, WALL_H), closedWallMat);
    backWall.position.set(0, WALL_H / 2, ROOM_BACK_Z);
    backWall.rotation.y = Math.PI;
    roomGroup.add(backWall);

    const ceilingMat = new THREE.MeshLambertMaterial({
      map: plankWallTexture,
      color: new THREE.Color('#aa8a6c')
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ROOM_W, ROOM_D), ceilingMat);
    ceiling.position.set(0, ROOM_CEILING_Y, ROOM_CENTER_Z);
    ceiling.rotation.x = Math.PI / 2;
    roomGroup.add(ceiling);

    const trimMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#4a2d1b') });
    const railMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#765033') });
    const addTrim = (width, height, depth, x, y, z, material = trimMat) => {
      const trim = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
      trim.position.set(x, y, z);
      roomGroup.add(trim);
    };

    const wallEnds = [
      { z: WALL_Z + 0.12, segments: [[-ROOM_W / 2 + 0.3, -3.45], [3.45, ROOM_W / 2 - 0.3]] },
      { z: ROOM_BACK_Z - 0.12, segments: [[-ROOM_W / 2 + 0.3, ROOM_W / 2 - 0.3]] }
    ];
    for (const wall of wallEnds) {
      for (const y of [0.20, 0.36, 1.36, 1.48]) {
        for (const [left, right] of wall.segments) {
          addTrim(right - left, y === 0.20 || y === 1.36 ? 0.12 : 0.045, 0.12,
            (left + right) * 0.5, y, wall.z, y === 1.36 ? railMat : trimMat);
        }
      }
    }

    for (const x of [-ROOM_W / 2 + 0.12, ROOM_W / 2 - 0.12]) {
      for (const y of [0.20, 0.36, 1.36, 1.48]) {
        const trimHeight = y === 0.20 || y === 1.36 ? 0.12 : 0.045;
        if (x > 0) {
          const openingLeft = SIDE_DOOR.centerZ - SIDE_DOOR.width * 0.5 - 0.08;
          const openingRight = SIDE_DOOR.centerZ + SIDE_DOOR.width * 0.5 + 0.08;
          for (const [segmentStart, segmentEnd] of [
            [WALL_Z + 0.12, openingLeft],
            [openingRight, ROOM_BACK_Z - 0.12]
          ]) {
            const segmentDepth = segmentEnd - segmentStart;
            addTrim(
              0.12,
              trimHeight,
              segmentDepth,
              x,
              y,
              (segmentStart + segmentEnd) * 0.5,
              y === 1.36 ? railMat : trimMat
            );
          }
        } else {
          const openingLeft = SAFE_CABINET.centerZ - SAFE_CABINET.openingWidth * 0.5 - 0.08;
          const openingRight = SAFE_CABINET.centerZ + SAFE_CABINET.openingWidth * 0.5 + 0.08;
          for (const [segmentStart, segmentEnd] of [
            [WALL_Z + 0.12, openingLeft],
            [openingRight, ROOM_BACK_Z - 0.12]
          ]) {
            const segmentDepth = segmentEnd - segmentStart;
            addTrim(
              0.12,
              trimHeight,
              segmentDepth,
              x,
              y,
              (segmentStart + segmentEnd) * 0.5,
              y === 1.36 ? railMat : trimMat
            );
          }
        }
      }
    }

    const panelPostMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#54351f') });
    for (let x = -9.0; x <= 9.0; x += 1.35) {
      if (Math.abs(x) > 3.45) {
        addTrim(0.055, 0.94, 0.07, x, 0.88, WALL_Z + 0.10, panelPostMat);
      }
      addTrim(0.055, 0.94, 0.07, x, 0.88, ROOM_BACK_Z - 0.10, panelPostMat);
    }
    for (let z = WALL_Z + 0.75; z < ROOM_BACK_Z; z += 1.35) {
      if (Math.abs(z - SAFE_CABINET.centerZ) > SAFE_CABINET.openingWidth * 0.5 + 0.12) {
        addTrim(0.07, 0.94, 0.055, -ROOM_W / 2 + 0.10, 0.88, z, panelPostMat);
      }
      if (Math.abs(z - SIDE_DOOR.centerZ) > SIDE_DOOR.width * 0.5 + 0.12) {
        addTrim(0.07, 0.94, 0.055, ROOM_W / 2 - 0.10, 0.88, z, panelPostMat);
      }
    }

    const beamMat = new THREE.MeshLambertMaterial({ color: new THREE.Color('#392316') });
    for (let z = WALL_Z + 1.2; z < ROOM_BACK_Z; z += 3.8) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W - 0.3, 0.28, 0.34), beamMat);
      beam.position.set(0, ROOM_CEILING_Y - 0.16, z);
      roomGroup.add(beam);
    }

    // 3. Khung cửa sổ gỗ vòm chia ô lớn (3 cột x 3 tầng, ô giữa thoáng rộng tôn ngôi sao đỉnh!)
    const frameMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color('#3b2417'),
      emissive: new THREE.Color('#1f1109'),
      emissiveIntensity: 0.65
    });

    const frameParts = [];

    // Cột khung đứng hai bên
    const jambH = WIN_SPRING_Y - WIN_SILL_Y;
    const leftJamb = new THREE.BoxGeometry(0.22, jambH, 0.24);
    leftJamb.translate(-WIN_HALF_W - 0.06, WIN_SILL_Y + jambH / 2, WALL_Z + 0.04);
    frameParts.push(leftJamb);

    const rightJamb = new THREE.BoxGeometry(0.22, jambH, 0.24);
    rightJamb.translate(WIN_HALF_W + 0.06, WIN_SILL_Y + jambH / 2, WALL_Z + 0.04);
    frameParts.push(rightJamb);

    // Bệ cửa sổ gỗ vát cạnh (windowsill ledge cap) nhô nhẹ vào trong phòng
    const sillBaseGeo = new THREE.BoxGeometry(WIN_HALF_W * 2 + 0.64, 0.12, 0.42);
    sillBaseGeo.translate(0, WIN_SILL_Y - 0.08, WALL_Z + 0.10);
    frameParts.push(sillBaseGeo);

    // Khung vòm cong phía trên
    const archSegs = 36;
    for (let i = 0; i < archSegs; i++) {
      const a0 = Math.PI - (i / archSegs) * Math.PI;
      const a1 = Math.PI - ((i + 1) / archSegs) * Math.PI;
      const aMid = (a0 + a1) * 0.5;
      const rMid = WIN_ARCH_R + 0.06;
      const segLen = rMid * (Math.PI / archSegs) * 1.06;
      const seg = new THREE.BoxGeometry(segLen, 0.22, 0.24);
      seg.rotateZ(aMid - Math.PI / 2);
      seg.translate(
        Math.cos(aMid) * rMid,
        WIN_SPRING_Y + Math.sin(aMid) * rMid,
        WALL_Z + 0.04
      );
      frameParts.push(seg);
    }

    const mergedWindowFrameGeo = mergeGeometries(frameParts);
    frameParts.forEach((g) => g.dispose());
    const windowFrameMesh = new THREE.Mesh(mergedWindowFrameGeo, frameMat);
    roomGroup.add(windowFrameMesh);

    // Mặt bệ cửa sổ vát cạnh (beveled ledge cap) sáng hơn tường nhẹ để rõ khối khi nhìn nghiêng
    const sillCapMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#5a3924'),
      emissive: new THREE.Color('#1d1008'),
      emissiveIntensity: 0.16,
      roughness: 0.72,
      metalness: 0.04
    });
    const sillCapShape = new THREE.Shape();
    const sillCapHalfW = WIN_HALF_W + 0.37;
    sillCapShape.moveTo(-sillCapHalfW + 0.025, 0);
    sillCapShape.lineTo(sillCapHalfW - 0.025, 0);
    sillCapShape.lineTo(sillCapHalfW, 0.025);
    sillCapShape.lineTo(sillCapHalfW, 0.058);
    sillCapShape.lineTo(-sillCapHalfW, 0.058);
    sillCapShape.lineTo(-sillCapHalfW, 0.025);
    sillCapShape.closePath();
    const sillCapGeo = new THREE.ExtrudeGeometry(sillCapShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.014
    });
    sillCapGeo.translate(0, WIN_SILL_Y - 0.036, WALL_Z - 0.11);
    const sillCapMesh = new THREE.Mesh(sillCapGeo, sillCapMat);
    roomGroup.add(sillCapMesh);

    // 3b. Hệ nan hoa văn vòm cổ điển Bắc Âu / Gothic nhẹ bằng đồng thau xỉn mảnh (liền mạch, không transom)
    const TRACERY_COLOR = '#856a41'; // Có thể đổi sang '#232224' nếu muốn sắt rèn tối
    const traceryMat = new THREE.MeshStandardMaterial({
      color: TRACERY_COLOR,
      roughness: 0.46,
      metalness: 0.78
    });
    const traceryGroup = new THREE.Group();
    const traceryZ = WALL_Z + 0.03; // Nằm sát trước mặt kính (WALL_Z - 0.03), tránh Z-fighting
    const sillTopY = WIN_SILL_Y + 0.024;
    const ARCH_INNER_R = 3.12;      // Ăn khít mép trong viền gỗ vòm (3.10..3.15), không xuyên ra ngoài
    const bayX = 1.05;              // 3 khoang cân đối: [-3.15, -1.05], [-1.05, +1.05], [+1.05, +3.15]
    const rosetteR = 0.52;
    const rosetteY = WIN_SPRING_Y + ARCH_INNER_R - rosetteR; // 7.15 — tiếp tuyến khít đỉnh trong vòm (7.67)
    const lancetCx = 1.3679;        // Giải nghiệm tiếp tuyến ngoài chính xác với vòng hoa thị (0, 7.15, r=0.52)
    const lancetR = lancetCx + bayX; // 2.4179

    const addTraceryTube = (points, radius, tubularSegs = 28) => {
      const curve = new THREE.CatmullRomCurve3(points);
      traceryGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, tubularSegs, radius, 8, false), traceryMat));
    };
    const addTraceryNode = (x, y, r = 0.034) => {
      const node = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), traceryMat);
      node.scale.set(1, 1, 0.65);
      node.position.set(x, y, traceryZ);
      traceryGroup.add(node);
    };
    const sampleCircleArc = (cx, cy, r, aStart, aEnd, steps = 28) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const a = aStart + (aEnd - aStart) * (i / steps);
        pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, traceryZ));
      }
      return pts;
    };
    // Tính góc cắt chính xác giữa cung tròn (cx, WIN_SPRING_Y, r) với mép trong vòm (0, WIN_SPRING_Y, ARCH_INNER_R)
    const archIntersectAngle = (cx, r) => {
      const xInt = (ARCH_INNER_R * ARCH_INNER_R - r * r + cx * cx) / (2 * cx);
      const dyInt = Math.sqrt(Math.max(0, ARCH_INNER_R * ARCH_INNER_R - xInt * xInt));
      return Math.atan2(dyInt, xInt - cx);
    };

    // 2 nan dọc mảnh chạy liền mạch từ mặt bệ cửa lên springlineY (tiếp nối thẳng vào vòm cong)
    for (const mx of [-bayX, bayX]) {
      const vBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, WIN_SPRING_Y - sillTopY + 0.02, 10),
        traceryMat
      );
      vBar.position.set(mx, (sillTopY + WIN_SPRING_Y) * 0.5, traceryZ);
      traceryGroup.add(vBar);
      addTraceryNode(mx, WIN_SPRING_Y, 0.032);
    }

    // 2 nan ngang mảnh chia 3 tầng ô đều ở phần thân thẳng (KHÔNG đặt thanh ngang dày tại springlineY)
    for (const my of [2.05, 3.30]) {
      const hBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.017, ARCH_INNER_R * 2, 10),
        traceryMat
      );
      hBar.rotation.z = Math.PI / 2;
      hBar.position.set(0, my, traceryZ);
      traceryGroup.add(hBar);
      addTraceryNode(-bayX, my, 0.028);
      addTraceryNode(bayX, my, 0.028);
    }

    // 2 nhánh vòm mắt nhọn trung tâm đan chéo nhau, tiếp tuyến khít vòng hoa thị và chạm mép trong vòm ngoài
    const leftMainEndA = archIntersectAngle(lancetCx, lancetR);
    addTraceryTube(sampleCircleArc(lancetCx, WIN_SPRING_Y, lancetR, Math.PI, leftMainEndA, 34), 0.023, 34);
    const rightMainEndA = archIntersectAngle(-lancetCx, lancetR);
    addTraceryTube(sampleCircleArc(-lancetCx, WIN_SPRING_Y, lancetR, 0, rightMainEndA, 34), 0.023, 34);

    // Giao điểm nhọn giữa 2 nhánh vòm trung tâm ngay dưới vòng hoa thị
    const centerPeakY = WIN_SPRING_Y + Math.sqrt(lancetR * lancetR - lancetCx * lancetCx);
    addTraceryNode(0, centerPeakY, 0.036);

    // 2 nhánh vòm mắt nhọn bên trái & phải (uốn ra mép ngoài chạm khít khung vòm)
    const leftOuterCx = -bayX - lancetR;
    const leftOuterEndA = archIntersectAngle(leftOuterCx, lancetR);
    addTraceryTube(sampleCircleArc(leftOuterCx, WIN_SPRING_Y, lancetR, 0, leftOuterEndA, 24), 0.022, 24);

    const rightOuterCx = bayX + lancetR;
    const rightOuterEndA = archIntersectAngle(rightOuterCx, lancetR);
    addTraceryTube(sampleCircleArc(rightOuterCx, WIN_SPRING_Y, lancetR, Math.PI, rightOuterEndA, 24), 0.022, 24);

    // 2 nhánh đối xứng từ mép khung đứng (±3.12) uốn vào tạo đỉnh mắt nhọn cho 2 khoang bên
    const sidePeakX = (ARCH_INNER_R + bayX) * 0.5;
    const leftJambCx = -ARCH_INNER_R + lancetR;
    const leftSidePeakDy = Math.sqrt(Math.max(0, lancetR * lancetR - (-sidePeakX - leftJambCx) * (-sidePeakX - leftJambCx)));
    const leftSideEndA = Math.atan2(leftSidePeakDy, -sidePeakX - leftJambCx);
    addTraceryTube(sampleCircleArc(leftJambCx, WIN_SPRING_Y, lancetR, Math.PI, leftSideEndA, 22), 0.021, 22);
    addTraceryNode(-sidePeakX, WIN_SPRING_Y + leftSidePeakDy, 0.034);

    const rightJambCx = ARCH_INNER_R - lancetR;
    const rightSideEndA = Math.atan2(leftSidePeakDy, sidePeakX - rightJambCx);
    addTraceryTube(sampleCircleArc(rightJambCx, WIN_SPRING_Y, lancetR, 0, rightSideEndA, 22), 0.021, 22);
    addTraceryNode(sidePeakX, WIN_SPRING_Y + leftSidePeakDy, 0.034);

    // Vòng tròn hoa thị (rosette / medallion) chính giữa gần đỉnh vòm + khuyên tâm & 6 nan mảnh
    const rosetteOuter = new THREE.Mesh(new THREE.TorusGeometry(rosetteR, 0.022, 10, 40), traceryMat);
    rosetteOuter.position.set(0, rosetteY, traceryZ);
    traceryGroup.add(rosetteOuter);
    const rosetteInner = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.015, 8, 24), traceryMat);
    rosetteInner.position.set(0, rosetteY, traceryZ);
    traceryGroup.add(rosetteInner);
    addTraceryNode(0, rosetteY, 0.034);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const spokeLen = rosetteR - 0.145;
      const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, spokeLen, 6), traceryMat);
      const rMidSpoke = 0.145 + spokeLen * 0.5;
      spoke.position.set(Math.cos(a) * rMidSpoke, rosetteY + Math.sin(a) * rMidSpoke, traceryZ);
      spoke.rotation.z = a - Math.PI / 2;
      traceryGroup.add(spoke);
    }

    roomGroup.add(traceryGroup);

    // Lớp tuyết mỏng đọng nhẹ bên ngoài bệ cửa sổ
    const outerSnowSill = new THREE.Mesh(
      new THREE.BoxGeometry(WIN_HALF_W * 2, 0.07, 0.18),
      new THREE.MeshLambertMaterial({ color: new THREE.Color('#7ca8b8') })
    );
    outerSnowSill.position.set(0, WIN_SILL_Y + 0.04, WALL_Z - 0.12);
    roomGroup.add(outerSnowSill);

    // 4. Mặt kính cửa sổ có hơi sương viền nhẹ & phản chiếu ánh vàng ấm rất dịu từ đèn cây thông
    const glassShape = new THREE.Shape();
    glassShape.moveTo(-WIN_HALF_W, WIN_SILL_Y);
    glassShape.lineTo(-WIN_HALF_W, WIN_SPRING_Y);
    glassShape.absarc(0, WIN_SPRING_Y, WIN_ARCH_R, Math.PI, 0, true);
    glassShape.lineTo(WIN_HALF_W, WIN_SILL_Y);
    glassShape.closePath();

    const glassGeo = new THREE.ShapeGeometry(glassShape, 32);
    const glassMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTreeWarmth: { value: 0.0 },
        uTime: { value: 0.0 }
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTreeWarmth;
        uniform float uTime;
        varying vec3 vLocalPos;

        void main() {
          // Hơi sương lạnh mờ rất nhẹ sát mép dưới, vành khung và 2 góc đáy kính sát bệ cửa
          float frostBottom = exp(-max(vLocalPos.y - 0.78, 0.0) * 2.4) * 0.055;
          float radialEdge = smoothstep(2.35, 3.15, abs(vLocalPos.x)) * 0.035;
          float cornerFrost = smoothstep(1.95, 3.12, abs(vLocalPos.x)) * exp(-max(vLocalPos.y - 0.78, 0.0) * 2.1) * 0.14;

          // Ánh đèn vàng ấm của cây thông phản chiếu lờ mờ trên mặt kính phẳng
          float distTreeReflection = length(vec2(vLocalPos.x * 1.15, (vLocalPos.y - 2.85) * 0.55));
          float warmSheen = exp(-distTreeReflection * distTreeReflection * 0.42) * uTreeWarmth * 0.075;
          float dGlint = vLocalPos.x * 0.7 + vLocalPos.y * 0.45 - 1.9;
          float diagonalGlint = exp(-dGlint * dGlint * 1.6) * uTreeWarmth * 0.035;

          vec3 frostCol = vec3(0.45, 0.68, 0.78) * (frostBottom + radialEdge) + vec3(0.62, 0.78, 0.86) * cornerFrost;
          vec3 warmCol = vec3(1.0, 0.72, 0.34) * (warmSheen + diagonalGlint * (0.9 + 0.1 * sin(uTime * 2.0)));

          vec3 total = frostCol + warmCol;
          gl_FragColor = vec4(total, clamp(frostBottom + radialEdge + cornerFrost + warmSheen, 0.0, 0.28));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });

    windowGlassMatRef = glassMat;
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.position.z = WALL_Z - 0.03;
    roomGroup.add(glassMesh);

    return roomGroup;
  }

  const cabinRoom = createCozyRoomAndWindow();
  scene.add(cabinRoom);

  function addWindowHolidayDecor(roomGroup) {
    const wallZ = CONFIG.livingRoom.frontWallZ + 0.20;
    const dummy = new THREE.Object3D();

    // Hình học & vật liệu lá thông/quả mọng dùng chung cho cả dây garland ôm vòm và 2 vòng hoa hai bên
    const pineSprigShape = new THREE.Shape();
    pineSprigShape.moveTo(0, 0);
    pineSprigShape.quadraticCurveTo(0.036, 0.10, 0.014, 0.24);
    pineSprigShape.lineTo(0, 0.29);
    pineSprigShape.lineTo(-0.014, 0.24);
    pineSprigShape.quadraticCurveTo(-0.036, 0.10, 0, 0);
    const pineSprigGeo = new THREE.ShapeGeometry(pineSprigShape, 4);
    const sprigPos = pineSprigGeo.attributes.position;
    for (let v = 0; v < sprigPos.count; v++) {
      const y = sprigPos.getY(v);
      sprigPos.setZ(v, Math.sin((y / 0.29) * Math.PI) * 0.028);
    }
    pineSprigGeo.computeVertexNormals();

    const wreathCoreMat = new THREE.MeshStandardMaterial({
      color: '#192d1c',
      emissive: '#09140a',
      emissiveIntensity: 0.10,
      roughness: 0.94,
      metalness: 0
    });
    const wreathPineMats = [
      new THREE.MeshStandardMaterial({
        color: '#1f3622',
        emissive: '#0b180d',
        emissiveIntensity: 0.14,
        roughness: 0.88,
        metalness: 0,
        side: THREE.DoubleSide
      }),
      new THREE.MeshStandardMaterial({
        color: '#2f4f32',
        emissive: '#102012',
        emissiveIntensity: 0.14,
        roughness: 0.85,
        metalness: 0,
        side: THREE.DoubleSide
      }),
      new THREE.MeshStandardMaterial({
        color: '#3f633e',
        emissive: '#142615',
        emissiveIntensity: 0.14,
        roughness: 0.83,
        metalness: 0,
        side: THREE.DoubleSide
      })
    ];
    const wreathBerryMat = new THREE.MeshStandardMaterial({
      color: '#862024',
      emissive: '#220608',
      emissiveIntensity: 0.10,
      roughness: 0.45,
      metalness: 0.04
    });
    const wreathBerryGeo = new THREE.SphereGeometry(0.036, 10, 8);

    // Dây lá thông xù nhiều lớp (InstancedMesh) ôm sát viền khung gỗ vòm ngoài (r = 3.22), không che hoa văn kính hay chạm rèm
    const garlandPoints = [
      new THREE.Vector3(-3.22, 0.88, wallZ),
      new THREE.Vector3(-3.22, 3.85, wallZ)
    ];
    for (let i = 0; i <= 40; i++) {
      const angle = Math.PI - (i / 40) * Math.PI;
      garlandPoints.push(new THREE.Vector3(
        Math.cos(angle) * 3.22,
        4.55 + Math.sin(angle) * 3.22,
        wallZ
      ));
    }
    garlandPoints.push(new THREE.Vector3(3.22, 3.85, wallZ));
    garlandPoints.push(new THREE.Vector3(3.22, 0.88, wallZ));
    const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints);
    roomGroup.add(new THREE.Mesh(
      new THREE.TubeGeometry(garlandCurve, 120, 0.068, 7, false),
      wreathCoreMat
    ));

    const gRng = createSeededRandom(7331);
    const garlandLayers = [
      { count: 96, spread: 0.055, zOff: 0.01, scaleMin: 0.72, scaleMax: 0.96 },
      { count: 88, spread: 0.045, zOff: 0.045, scaleMin: 0.64, scaleMax: 0.88 },
      { count: 68, spread: 0.035, zOff: 0.072, scaleMin: 0.56, scaleMax: 0.78 }
    ];
    garlandLayers.forEach((layer, layerIdx) => {
      const inst = new THREE.InstancedMesh(pineSprigGeo, wreathPineMats[layerIdx], layer.count);
      for (let i = 0; i < layer.count; i++) {
        const t = (i + 0.35 + gRng() * 0.30) / layer.count;
        const pt = garlandCurve.getPointAt(Math.min(0.999, Math.max(0.001, t)));
        const tan = garlandCurve.getTangentAt(Math.min(0.999, Math.max(0.001, t)));
        const side = i % 2 === 0 ? 1 : -1;
        const nx = -tan.y * side;
        const ny = tan.x * side;
        const outBias = side > 0 ? 0.02 : -0.005; // Hơi ưu tiên xòe ra ngoài khung gỗ để không lấn vào hoa văn kính
        dummy.position.set(
          pt.x + nx * (layer.spread * 0.55 + outBias) + (gRng() - 0.5) * 0.025,
          pt.y + ny * (layer.spread * 0.55 + outBias) + (gRng() - 0.5) * 0.025,
          pt.z + layer.zOff + (gRng() - 0.5) * 0.025
        );
        dummy.rotation.set(
          (gRng() - 0.5) * 0.65,
          (gRng() - 0.5) * 0.55,
          Math.atan2(tan.y, tan.x) - Math.PI / 2 + side * (0.52 + gRng() * 0.38)
        );
        const sc = layer.scaleMin + gRng() * (layer.scaleMax - layer.scaleMin);
        dummy.scale.set(sc * 1.1, sc, sc);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      roomGroup.add(inst);
    });

    // Dây đèn vàng li ti luồn xen kẽ trong tán lá (ấm dịu, không chói lóa Bloom, không thêm PointLight)
    const fairyBulbGeo = new THREE.SphereGeometry(0.036, 8, 8);
    const fairyBulbMat = new THREE.MeshStandardMaterial({
      color: '#ffe0a3',
      emissive: '#ffb84d',
      emissiveIntensity: 0.84,
      roughness: 0.35
    });
    const fairyCount = 28;
    const fairyBulbs = new THREE.InstancedMesh(fairyBulbGeo, fairyBulbMat, fairyCount);
    for (let i = 0; i < fairyCount; i++) {
      const t = (i + 0.5) / fairyCount;
      const pt = garlandCurve.getPointAt(t);
      const tan = garlandCurve.getTangentAt(t);
      const side = (i % 2 === 0 ? 1 : -1) * 0.038;
      dummy.position.set(pt.x - tan.y * side, pt.y + tan.x * side, pt.z + 0.075);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(i % 3 === 0 ? 1.06 : 0.86);
      dummy.updateMatrix();
      fairyBulbs.setMatrixAt(i, dummy.matrix);
    }
    fairyBulbs.instanceMatrix.needsUpdate = true;
    roomGroup.add(fairyBulbs);

    // 12 cụm quả mọng đỏ trầm rải tự nhiên dọc vòng lá (3 quả/cụm = 36 quả)
    const garlandClusterCount = 12;
    const garlandBerries = new THREE.InstancedMesh(wreathBerryGeo, wreathBerryMat, garlandClusterCount * 3);
    let gbIdx = 0;
    for (let i = 0; i < garlandClusterCount; i++) {
      const t = (i + 0.45) / garlandClusterCount;
      const pt = garlandCurve.getPointAt(t);
      const tan = garlandCurve.getTangentAt(t);
      const side = (i % 2 === 0 ? 1 : -1) * 0.032;
      for (let k = 0; k < 3; k++) {
        const shift = (k - 1) * 0.038;
        dummy.position.set(
          pt.x - tan.y * side + tan.x * shift,
          pt.y + tan.x * side + tan.y * shift,
          pt.z + 0.088 + (k === 1 ? 0.015 : 0)
        );
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.84 + (k % 2) * 0.16);
        dummy.updateMatrix();
        garlandBerries.setMatrixAt(gbIdx++, dummy.matrix);
      }
    }
    garlandBerries.instanceMatrix.needsUpdate = true;
    roomGroup.add(garlandBerries);

    // --- Rèm lửng rộng bản trung tính ấm (vén cong bất đối xứng, xếp ly đầu, thanh treo dày không chốt giữa) ---
    const CURTAIN_BASE_COLOR = '#9e8f7b'; // Kem be cát ấm (dễ chỉnh 1 chỗ)
    const CURTAIN_SHADOW_COLOR = '#3f342a';
    const frontWallZ = CONFIG.livingRoom.frontWallZ;
    const rodRadius = 0.068;              // Dày ~1.9x thanh cũ
    const rodY = 8.24;                    // Nâng cao thoáng trên đỉnh lá thông vòm (7.95), gọn dưới trần (8.50)
    const rodZ = frontWallZ + 0.44;       // Tách rõ khỏi phào tường & vòng lá thông, không xuyên cắt
    const curtainW = 1.94;                // Rộng bản (~+39% so với 1.40 cũ)
    const curtainInnerAbsX = 3.34;        // Mép trong ôm ngoài khung vòm & vòng lá, mở trọn cực quang + sao đỉnh
    const curtainOuterAbsX = curtainInnerAbsX + curtainW; // 5.28
    const rodHalfSpan = 5.58;             // Tổng chiều dài thanh treo = 11.16
    const curtainTopY = rodY - 0.115;     // Bắt sát đáy khuyên đồng lớn
    const curtainBottomY = 0.94;          // Rèm lửng rủ qua mép trên phào ngang (1.48), không chạm sàn
    const curtainH = curtainTopY - curtainBottomY;
    const vTie = 0.60;
    const tieY = curtainTopY - vTie * curtainH;

    const brassRodMat = new THREE.MeshStandardMaterial({
      color: '#8b6d3f',
      emissive: '#221709',
      emissiveIntensity: 0.10,
      roughness: 0.44,
      metalness: 0.78
    });

    // 1) Thanh treo ngang dày liền mạch + 2 đầu bịt tiện khối chắc chắn + CHỈ 2 giá đỡ tường hai đầu (bỏ chốt giữa)
    const curtainRod = new THREE.Mesh(
      new THREE.CylinderGeometry(rodRadius, rodRadius, rodHalfSpan * 2, 20),
      brassRodMat
    );
    curtainRod.rotation.z = Math.PI / 2;
    curtainRod.position.set(0, rodY, rodZ);
    roomGroup.add(curtainRod);

    for (const side of [-1, 1]) {
      const collarA = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 16), brassRodMat);
      collarA.rotation.z = Math.PI / 2;
      collarA.position.set(side * (rodHalfSpan + 0.028), rodY, rodZ);
      roomGroup.add(collarA);
      const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), brassRodMat);
      finialBall.scale.set(1.18, 0.96, 0.96);
      finialBall.position.set(side * (rodHalfSpan + 0.145), rodY, rodZ);
      roomGroup.add(finialBall);
      const finialTip = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), brassRodMat);
      finialTip.position.set(side * (rodHalfSpan + 0.275), rodY, rodZ);
      roomGroup.add(finialTip);
    }

    const bracketDepth = rodZ - (frontWallZ + 0.025);
    for (const bx of [-5.40, 5.40]) {
      const backplate = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.038, 16), brassRodMat);
      backplate.rotation.x = Math.PI / 2;
      backplate.position.set(bx, rodY, frontWallZ + 0.025);
      roomGroup.add(backplate);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, bracketDepth, 12), brassRodMat);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(bx, rodY, frontWallZ + 0.025 + bracketDepth * 0.5);
      roomGroup.add(arm);
      const cradle = new THREE.Mesh(new THREE.TorusGeometry(rodRadius + 0.022, 0.022, 10, 18), brassRodMat);
      cradle.rotation.y = Math.PI / 2;
      cradle.position.set(bx, rodY, rodZ);
      roomGroup.add(cradle);
    }

    // 2) Texture vân vải lanh/bố dệt mịn trung tính (KHÔNG vẽ sọc kẻ cứng — bóng nếp hoàn toàn bằng 3D + vertex color)
    const weaveCanvas = document.createElement('canvas');
    weaveCanvas.width = 256;
    weaveCanvas.height = 256;
    const wCtx = weaveCanvas.getContext('2d');
    const wRng = createSeededRandom(8241);
    wCtx.fillStyle = '#e8e2d8';
    wCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
      wCtx.fillStyle = y % 8 === 0 ? 'rgba(90, 74, 58, 0.07)' : 'rgba(255, 250, 240, 0.06)';
      wCtx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 4) {
      wCtx.fillStyle = x % 8 === 0 ? 'rgba(85, 68, 52, 0.06)' : 'rgba(255, 250, 240, 0.05)';
      wCtx.fillRect(x, 0, 2, 256);
    }
    for (let i = 0; i < 2800; i++) {
      wCtx.fillStyle = wRng() > 0.5 ? 'rgba(255, 248, 236, 0.055)' : 'rgba(55, 42, 30, 0.065)';
      wCtx.fillRect(wRng() * 256, wRng() * 256, 2, 2);
    }
    const curtainWeaveTex = new THREE.CanvasTexture(weaveCanvas);
    curtainWeaveTex.colorSpace = THREE.SRGBColorSpace;
    curtainWeaveTex.wrapS = THREE.RepeatWrapping;
    curtainWeaveTex.wrapT = THREE.RepeatWrapping;
    curtainWeaveTex.repeat.set(3.5, 9.0);

    const curtainMaterial = new THREE.MeshStandardMaterial({
      map: curtainWeaveTex,
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.01,
      side: THREE.DoubleSide
    });

    const cordMat = new THREE.MeshStandardMaterial({
      color: '#cbb692',
      roughness: 0.84,
      metalness: 0.04
    });
    const cordAccentMat = new THREE.MeshStandardMaterial({
      color: '#9e804c',
      roughness: 0.62,
      metalness: 0.35
    });

    const baseCol = new THREE.Color(CURTAIN_BASE_COLOR);
    const shadowCol = new THREE.Color(CURTAIN_SHADOW_COLOR);
    const auroraTintCol = new THREE.Color('#7fa3ad');
    const warmTintCol = new THREE.Color('#c2a376');
    const tmpCol = new THREE.Color();

    function createDrapedNeutralCurtain(sideSign) {
      const outerX = sideSign * curtainOuterAbsX;
      const segU = 44;
      const segV = 44;
      const positions = [];
      const uvs = [];
      const colors = [];
      const indices = [];
      const waistRatio = 0.34; // Mép trong dạt hẳn về tường ngoài tại điểm buộc (chỉ còn 34% bản rộng)
      const phaseShift = sideSign < 0 ? 0.0 : 1.35;

      const evalCurtainPoint = (u, v) => {
        // Biên ngoài (u=0) gần thẳng đứng; biên trong (u=1) lượn cong vòng cung mềm dạt sang tường ngoài rồi bung mở xuống gấu
        let widthScale;
        if (v <= vTie) {
          const tUp = v / vTie;
          const pull = Math.pow(Math.sin(tUp * Math.PI * 0.5), 1.38);
          widthScale = 1.0 - (1.0 - waistRatio) * pull;
        } else {
          const tDn = (v - vTie) / (1.0 - vTie);
          const release = Math.pow(tDn, 0.88);
          widthScale = waistRatio + (0.60 - waistRatio) * release;
        }
        const outerGravitySway = Math.pow(v, 1.5) * 0.035;
        const x = outerX + sideSign * outerGravitySway - sideSign * (u * curtainW * widthScale);

        // Đa sóng điều hòa lệch tần số & biên độ (nếp sâu-nông, rộng-hẹp tự nhiên, không đều tăm tắp)
        const rawWave =
          0.54 * Math.cos(u * Math.PI * 7.2 + 0.35 + phaseShift) +
          0.30 * Math.sin(u * Math.PI * 11.5 - 0.8 + v * 0.45 + phaseShift) +
          0.22 * Math.cos(u * Math.PI * 4.1 + 1.4 - v * 0.35) +
          0.12 * Math.sin(u * Math.PI * 16.2 + 0.2);

        const cinchFactor = Math.exp(-Math.pow((v - vTie) / 0.13, 2));
        const headerPinch = Math.exp(-Math.pow(v / 0.055, 2));
        const foldAmp = 0.105 * (1.0 - 0.52 * cinchFactor) + 0.028 * headerPinch + 0.018 * v;
        const foldZ = rawWave * foldAmp;

        // Phồng nhẹ (billow) phía trên dây buộc do trọng lực vải gom chéo xuống chốt giữ
        const billow = Math.exp(-Math.pow((v - (vTie - 0.11)) / 0.15, 2)) * Math.sin(u * Math.PI) * 0.115;
        // Lực siết gọn ngay tại dây buộc + mép gập giả lập độ dày ở 2 biên
        const edgeCurl = -0.028 * (Math.exp(-u * 18) + Math.exp(-(1 - u) * 18));
        const waistForward = Math.sin(u * Math.PI) * 0.048 * cinchFactor;
        const z = rodZ + foldZ + billow + waistForward + edgeCurl;

        // Đường gấu dưới hơi lượn võng mềm theo nếp gấp & độ rủ chéo (không phẳng băng)
        const hemSag = Math.pow(v, 2.2) * (0.048 * rawWave - 0.075 * u);
        const y = curtainTopY - v * curtainH + hemSag;

        return { x, y, z, rawWave, cinchFactor, headerPinch };
      };

      for (let row = 0; row <= segV; row++) {
        const v = row / segV;
        for (let col = 0; col <= segU; col++) {
          const u = col / segU;
          const p = evalCurtainPoint(u, v);
          positions.push(p.x, p.y, p.z);
          uvs.push(u, v);

          // Vertex-color AO khớp 100% độ sâu nếp gấp thực tế
          const crest = THREE.MathUtils.clamp(0.50 + p.rawWave * 0.46, 0, 1);
          const tieCreaseAO = 1.0 - 0.28 * p.cinchFactor;
          const headerAO = 1.0 - 0.14 * p.headerPinch * (1.0 - crest);
          const hemShade = v > 0.96 ? 0.88 : 1.0;
          const shadeMix = THREE.MathUtils.clamp(crest * tieCreaseAO * headerAO * hemShade, 0, 1);
          tmpCol.copy(shadowCol).lerp(baseCol, shadeMix);
          // Điểm cực dịu ánh lạnh cực quang ở mép trong (gần kính) & ánh vàng ấm nhẹ ở sống vải nổi
          const auroraWeight = Math.pow(u, 2.2) * crest * 0.14;
          const warmWeight = crest * (1.0 - u * 0.5) * 0.14;
          tmpCol.lerp(auroraTintCol, auroraWeight);
          tmpCol.lerp(warmTintCol, warmWeight);
          colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
        }
      }
      for (let row = 0; row < segV; row++) {
        for (let col = 0; col < segU; col++) {
          const a = row * (segU + 1) + col;
          const b = a + segU + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      roomGroup.add(new THREE.Mesh(geometry, curtainMaterial));

      // 3) Khuyên đồng bản lớn ôm quanh thanh treo dày + kẹp nối sát đầu nếp xếp ly (9 khuyên/tấm)
      const ringCount = 9;
      for (let i = 0; i < ringCount; i++) {
        const u = 0.03 + (i / (ringCount - 1)) * 0.94;
        const topPt = evalCurtainPoint(u, 0);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(rodRadius + 0.026, 0.015, 8, 18), brassRodMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(topPt.x, rodY, rodZ);
        roomGroup.add(ring);
        const clipH = rodY - (rodRadius + 0.026) - curtainTopY + 0.03;
        const clip = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, Math.max(0.035, clipH), 6), brassRodMat);
        clip.position.set(topPt.x, curtainTopY + Math.max(0.015, clipH * 0.4), (rodZ + topPt.z) * 0.5);
        roomGroup.add(clip);
      }

      // 4) Bộ giữ rèm phía tường ngoài: móc chữ U đồng thau dày bắt tường + dây thừng xoắn ôm sát bó vải + 2 tua rua
      const waistSpan = curtainW * waistRatio;
      const innerWaistX = outerX - sideSign * waistSpan;
      const holdWallX = outerX + sideSign * 0.07;

      const holdFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.096, 0.034, 16), brassRodMat);
      holdFlange.rotation.x = Math.PI / 2;
      holdFlange.position.set(holdWallX, tieY, frontWallZ + 0.024);
      roomGroup.add(holdFlange);

      const uHookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(holdWallX, tieY, frontWallZ + 0.028),
        new THREE.Vector3(holdWallX, tieY, rodZ - 0.02),
        new THREE.Vector3(outerX + sideSign * 0.04, tieY, rodZ + 0.12),
        new THREE.Vector3(outerX - sideSign * 0.16, tieY, rodZ + 0.135)
      ]);
      roomGroup.add(new THREE.Mesh(new THREE.TubeGeometry(uHookCurve, 18, 0.026, 8, false), brassRodMat));
      const uHookKnob = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), brassRodMat);
      uHookKnob.position.set(outerX - sideSign * 0.16, tieY, rodZ + 0.135);
      roomGroup.add(uHookKnob);

      // Dây thừng xoắn kép ôm chéo nhẹ sát mặt bó vải đã thu gọn, neo chặt 2 đầu vào móc chữ U
      const tieCordPts = [
        new THREE.Vector3(holdWallX - sideSign * 0.02, tieY + 0.03, rodZ + 0.06),
        new THREE.Vector3(outerX - sideSign * (waistSpan * 0.25), tieY - 0.02, rodZ + 0.125),
        new THREE.Vector3(outerX - sideSign * (waistSpan * 0.72), tieY - 0.05, rodZ + 0.115),
        new THREE.Vector3(innerWaistX - sideSign * 0.02, tieY - 0.01, rodZ + 0.04),
        new THREE.Vector3(outerX - sideSign * (waistSpan * 0.48), tieY + 0.03, rodZ - 0.065),
        new THREE.Vector3(holdWallX - sideSign * 0.02, tieY + 0.02, rodZ + 0.02)
      ];
      const tieCordCurve = new THREE.CatmullRomCurve3(tieCordPts, false);
      roomGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tieCordCurve, 32, 0.026, 8, false), cordMat));
      roomGroup.add(new THREE.Mesh(new THREE.TubeGeometry(tieCordCurve, 32, 0.014, 6, false), cordAccentMat));

      // 2 quả tua rua (tassels) buông rủ thẳng đứng theo trọng lực từ móc chữ U phía ngoài
      for (const tIdx of [0, 1]) {
        const tx = holdWallX - sideSign * (0.03 + tIdx * 0.065);
        const tz = rodZ + 0.075 + tIdx * 0.025;
        const dropLen = 0.22 + tIdx * 0.09;
        const tString = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, dropLen, 6), cordMat);
        tString.position.set(tx, tieY - dropLen * 0.5, tz);
        roomGroup.add(tString);
        const tCollar = new THREE.Mesh(new THREE.SphereGeometry(0.030, 10, 8), brassRodMat);
        tCollar.position.set(tx, tieY - dropLen, tz);
        roomGroup.add(tCollar);
        const tSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.048, 0.17, 10), cordMat);
        tSkirt.position.set(tx, tieY - dropLen - 0.095, tz);
        roomGroup.add(tSkirt);
      }
    }

    createDrapedNeutralCurtain(-1);
    createDrapedNeutralCurtain(1);

    // --- 2 Vòng hoa Giáng sinh (wreath) dịch nhẹ ra ±6.68 để giữ khoảng thở thoáng với rèm rộng bản mới ---
    const wreathBowMat = new THREE.MeshStandardMaterial({
      color: '#8c2830',
      emissive: '#3c1115',
      emissiveIntensity: 0.26,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide
    });

    for (const side of [-1, 1]) {
      const centerX = side * 6.68;
      const centerY = 3.78;
      const wreathZ = frontWallZ + 0.14;
      const wreath = new THREE.Group();
      wreath.position.set(centerX, centerY, wreathZ);

      // Móc đồng nhỏ bắt vào tường + dây treo ruy-băng ngắn giữ wreath không lơ lửng
      const wallPin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.05, 10), brassRodMat);
      wallPin.rotation.x = Math.PI / 2;
      wallPin.position.set(0, 0.90, -0.115);
      wreath.add(wallPin);
      const hangCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.025, 0.56, 0.02),
        new THREE.Vector3(-0.018, 0.74, -0.05),
        new THREE.Vector3(0, 0.90, -0.095),
        new THREE.Vector3(0.018, 0.74, -0.05),
        new THREE.Vector3(0.025, 0.56, 0.02)
      ]);
      wreath.add(new THREE.Mesh(new THREE.TubeGeometry(hangCurve, 14, 0.016, 6, false), wreathBowMat));

      // Cốt vòng tròn sẫm tạo chiều sâu
      const core = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.088, 10, 36), wreathCoreMat);
      wreath.add(core);

      // 3 lớp cành/lá thông xòe đa góc (InstancedMesh gọn nhẹ GPU)
      const wRng = createSeededRandom(side < 0 ? 9011 : 9077);
      const layerSpecs = [
        { count: 44, rBase: 0.61, zBase: -0.01, tiltOut: 0.55, scaleMin: 0.95, scaleMax: 1.25 },
        { count: 40, rBase: 0.55, zBase: 0.055, tiltOut: 0.30, scaleMin: 0.86, scaleMax: 1.15 },
        { count: 32, rBase: 0.49, zBase: 0.09,  tiltOut: -0.22, scaleMin: 0.76, scaleMax: 1.02 }
      ];
      layerSpecs.forEach((spec, layerIdx) => {
        const inst = new THREE.InstancedMesh(pineSprigGeo, wreathPineMats[layerIdx], spec.count);
        for (let i = 0; i < spec.count; i++) {
          const baseAngle = (i / spec.count) * Math.PI * 2 + layerIdx * 0.21 + (wRng() - 0.5) * 0.14;
          const r = spec.rBase + (wRng() - 0.5) * 0.07;
          dummy.position.set(
            Math.cos(baseAngle) * r,
            Math.sin(baseAngle) * r,
            spec.zBase + (wRng() - 0.5) * 0.045
          );
          dummy.rotation.set(
            (wRng() - 0.5) * 0.55 + spec.tiltOut * 0.4,
            (wRng() - 0.5) * 0.55,
            baseAngle - Math.PI / 2 + (wRng() - 0.5) * 0.55 + spec.tiltOut
          );
          const sc = spec.scaleMin + wRng() * (spec.scaleMax - spec.scaleMin);
          dummy.scale.set(sc * 1.15, sc, sc);
          dummy.updateMatrix();
          inst.setMatrixAt(i, dummy.matrix);
        }
        inst.instanceMatrix.needsUpdate = true;
        wreath.add(inst);
      });

      // 4 cụm quả mọng đỏ trầm phân bố bất đối xứng tự nhiên (3 quả/cụm, không phát sáng)
      const clusterAngles = side < 0 ? [0.45, 1.85, 2.95, 5.55] : [0.75, 1.35, 2.65, 5.75];
      const berries = new THREE.InstancedMesh(wreathBerryGeo, wreathBerryMat, clusterAngles.length * 3);
      let bIdx = 0;
      for (const ca of clusterAngles) {
        for (let k = 0; k < 3; k++) {
          const a = ca + (k - 1) * 0.09;
          const r = 0.54 + (k === 1 ? 0.05 : -0.02);
          dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.125 + (k === 1 ? 0.02 : 0));
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(0.88 + (k % 2) * 0.18);
          dummy.updateMatrix();
          berries.setMatrixAt(bIdx++, dummy.matrix);
        }
      }
      berries.instanceMatrix.needsUpdate = true;
      wreath.add(berries);

      // Nơ vải đỏ đô trầm lì có độ phồng ở đáy vòng + 2 dải đuôi lượn mềm
      const bowGroup = new THREE.Group();
      bowGroup.position.set(0, -0.58, 0.135);
      for (const s of [-1, 1]) {
        const loopCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(s * 0.13, 0.09, 0.055),
          new THREE.Vector3(s * 0.25, 0.02, 0.03),
          new THREE.Vector3(s * 0.16, -0.09, 0.02),
          new THREE.Vector3(0, -0.01, 0)
        ]);
        const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 18, 0.044, 8, false), wreathBowMat);
        loopMesh.scale.set(1, 1, 0.55);
        bowGroup.add(loopMesh);

        const tailCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.025, -0.02, 0.01),
          new THREE.Vector3(s * 0.085, -0.17, 0.045),
          new THREE.Vector3(s * 0.135, -0.34, 0.015),
          new THREE.Vector3(s * 0.165, -0.45, 0.03)
        ]);
        const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.032, 7, false), wreathBowMat);
        tailMesh.scale.set(1, 1, 0.34);
        bowGroup.add(tailMesh);
      }
      const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), wreathBowMat);
      bowKnot.scale.set(1.08, 0.92, 0.72);
      bowKnot.position.set(0, 0, 0.035);
      bowGroup.add(bowKnot);
      wreath.add(bowGroup);

      roomGroup.add(wreath);
    }
  }

  addWindowHolidayDecor(cabinRoom);

  const scrollSparkleBase = [];
  const steamMeshes = [];

  const beveledBoxGeometryCache = new Map();

  function createBeveledBox(width, height, depth, requestedRadius) {
    const radius = Math.max(
      0.006,
      Math.min(requestedRadius || Math.min(width, height, depth) * 0.22, Math.min(width, height, depth) * 0.28)
    );
    const key = [width, height, depth, radius].map((value) => value.toFixed(3)).join(':');
    if (beveledBoxGeometryCache.has(key)) return beveledBoxGeometryCache.get(key);

    const halfWidth = width * 0.5 - radius;
    const halfHeight = height * 0.5 - radius;
    const shape = new THREE.Shape();
    shape.moveTo(-halfWidth, -height * 0.5);
    shape.lineTo(halfWidth, -height * 0.5);
    shape.quadraticCurveTo(width * 0.5, -height * 0.5, width * 0.5, -halfHeight);
    shape.lineTo(width * 0.5, halfHeight);
    shape.quadraticCurveTo(width * 0.5, height * 0.5, halfWidth, height * 0.5);
    shape.lineTo(-halfWidth, height * 0.5);
    shape.quadraticCurveTo(-width * 0.5, height * 0.5, -width * 0.5, halfHeight);
    shape.lineTo(-width * 0.5, -halfHeight);
    shape.quadraticCurveTo(-width * 0.5, -height * 0.5, -halfWidth, -height * 0.5);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(depth - radius * 2, 0.008),
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: radius,
      bevelThickness: radius,
      curveSegments: 3
    });
    geometry.center();
    geometry.computeVertexNormals();
    beveledBoxGeometryCache.set(key, geometry);
    return geometry;
  }

  const furnitureTextures = (() => {
    const textileCanvas = document.createElement('canvas');
    textileCanvas.width = 256;
    textileCanvas.height = 256;
    const textileCtx = textileCanvas.getContext('2d');
    textileCtx.scale(0.5, 0.5);
    textileCtx.fillStyle = '#e7dccb';
    textileCtx.fillRect(0, 0, 512, 512);
    const textileRand = createSeededRandom(8301);
    for (let i = 0; i < 512; i += 4) {
      textileCtx.strokeStyle = i % 8 === 0
        ? 'rgba(95, 67, 43, 0.12)'
        : 'rgba(255, 247, 232, 0.30)';
      textileCtx.lineWidth = 1;
      textileCtx.beginPath();
      textileCtx.moveTo(i + textileRand() * 1.5, 0);
      textileCtx.lineTo(i + textileRand() * 1.5, 512);
      textileCtx.stroke();
      textileCtx.strokeStyle = i % 8 === 0
        ? 'rgba(255, 247, 232, 0.27)'
        : 'rgba(95, 67, 43, 0.09)';
      textileCtx.beginPath();
      textileCtx.moveTo(0, i + textileRand() * 1.5);
      textileCtx.lineTo(512, i + textileRand() * 1.5);
      textileCtx.stroke();
    }
    const textileAo = textileCtx.createRadialGradient(256, 256, 128, 256, 256, 366);
    textileAo.addColorStop(0, 'rgba(31, 18, 11, 0)');
    textileAo.addColorStop(0.72, 'rgba(31, 18, 11, 0.025)');
    textileAo.addColorStop(1, 'rgba(31, 18, 11, 0.22)');
    textileCtx.fillStyle = textileAo;
    textileCtx.fillRect(0, 0, 512, 512);
    const textileTexture = new THREE.CanvasTexture(textileCanvas);
    textileTexture.colorSpace = THREE.SRGBColorSpace;

    const shadeCanvas = document.createElement('canvas');
    shadeCanvas.width = 256;
    shadeCanvas.height = 256;
    const shadeCtx = shadeCanvas.getContext('2d');
    shadeCtx.drawImage(textileCanvas, 0, 0);
    shadeCtx.scale(0.5, 0.5);
    const shadeGradient = shadeCtx.createLinearGradient(0, 0, 0, 512);
    shadeGradient.addColorStop(0, 'rgba(116, 65, 31, 0.12)');
    shadeGradient.addColorStop(0.38, 'rgba(255, 242, 211, 0.02)');
    shadeGradient.addColorStop(0.72, 'rgba(255, 223, 165, 0.18)');
    shadeGradient.addColorStop(1, 'rgba(137, 79, 35, 0.16)');
    shadeCtx.fillStyle = shadeGradient;
    shadeCtx.fillRect(0, 0, 512, 512);
    const shadeTexture = new THREE.CanvasTexture(shadeCanvas);
    shadeTexture.colorSpace = THREE.SRGBColorSpace;

    const woodCanvas = document.createElement('canvas');
    woodCanvas.width = 256;
    woodCanvas.height = 256;
    const woodCtx = woodCanvas.getContext('2d');
    woodCtx.scale(0.5, 0.5);
    const woodBase = woodCtx.createLinearGradient(0, 0, 512, 0);
    woodBase.addColorStop(0, '#4b2d1b');
    woodBase.addColorStop(0.23, '#79502f');
    woodBase.addColorStop(0.51, '#5d3a22');
    woodBase.addColorStop(0.76, '#8a5e39');
    woodBase.addColorStop(1, '#4b2a18');
    woodCtx.fillStyle = woodBase;
    woodCtx.fillRect(0, 0, 512, 512);
    const woodRand = createSeededRandom(9107);
    for (let i = 0; i < 170; i++) {
      const y = woodRand() * 512;
      const shade = woodRand() > 0.48 ? 1 : 0;
      woodCtx.strokeStyle = shade
        ? `rgba(208, 157, 101, ${0.035 + woodRand() * 0.08})`
        : `rgba(28, 14, 7, ${0.06 + woodRand() * 0.13})`;
      woodCtx.lineWidth = 1 + woodRand() * 3;
      woodCtx.beginPath();
      woodCtx.moveTo(0, y);
      woodCtx.bezierCurveTo(120, y - 6, 285, y + 7, 512, y + (woodRand() - 0.5) * 9);
      woodCtx.stroke();
    }
    const woodTexture = new THREE.CanvasTexture(woodCanvas);
    woodTexture.colorSpace = THREE.SRGBColorSpace;

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowCtx = shadowCanvas.getContext('2d');
    shadowCtx.scale(0.5, 0.5);
    const contactGradient = shadowCtx.createRadialGradient(128, 128, 8, 128, 128, 126);
    contactGradient.addColorStop(0, 'rgba(25, 13, 7, 0.48)');
    contactGradient.addColorStop(0.52, 'rgba(25, 13, 7, 0.25)');
    contactGradient.addColorStop(1, 'rgba(25, 13, 7, 0)');
    shadowCtx.fillStyle = contactGradient;
    shadowCtx.fillRect(0, 0, 256, 256);
    const contactShadow = new THREE.CanvasTexture(shadowCanvas);

    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const glowCtx = glowCanvas.getContext('2d');
    glowCtx.scale(0.5, 0.5);
    const warmGradient = glowCtx.createRadialGradient(128, 128, 5, 128, 128, 126);
    warmGradient.addColorStop(0, 'rgba(255, 190, 96, 0.50)');
    warmGradient.addColorStop(0.34, 'rgba(255, 151, 59, 0.22)');
    warmGradient.addColorStop(0.72, 'rgba(225, 105, 34, 0.07)');
    warmGradient.addColorStop(1, 'rgba(185, 71, 23, 0)');
    glowCtx.fillStyle = warmGradient;
    glowCtx.fillRect(0, 0, 256, 256);
    const warmGlow = new THREE.CanvasTexture(glowCanvas);

    const pictureCanvas = document.createElement('canvas');
    pictureCanvas.width = 512;
    pictureCanvas.height = 384;
    const pictureCtx = pictureCanvas.getContext('2d');
    const nightSky = pictureCtx.createLinearGradient(0, 0, 0, 384);
    nightSky.addColorStop(0, '#172c35');
    nightSky.addColorStop(0.62, '#37534b');
    nightSky.addColorStop(1, '#bc9568');
    pictureCtx.fillStyle = nightSky;
    pictureCtx.fillRect(0, 0, 512, 384);
    pictureCtx.globalAlpha = 0.40;
    pictureCtx.filter = 'blur(18px)';
    const aurora = pictureCtx.createLinearGradient(40, 100, 430, 250);
    aurora.addColorStop(0, 'rgba(90, 153, 114, 0)');
    aurora.addColorStop(0.45, 'rgba(139, 191, 131, 0.82)');
    aurora.addColorStop(1, 'rgba(211, 176, 112, 0)');
    pictureCtx.strokeStyle = aurora;
    pictureCtx.lineWidth = 42;
    pictureCtx.beginPath();
    pictureCtx.moveTo(40, 184);
    pictureCtx.bezierCurveTo(155, 80, 275, 175, 470, 68);
    pictureCtx.stroke();
    pictureCtx.filter = 'none';
    pictureCtx.globalAlpha = 1;
    const moonGlow = pictureCtx.createRadialGradient(402, 74, 3, 402, 74, 42);
    moonGlow.addColorStop(0, 'rgba(255, 226, 170, 0.86)');
    moonGlow.addColorStop(0.25, 'rgba(255, 226, 170, 0.28)');
    moonGlow.addColorStop(1, 'rgba(255, 226, 170, 0)');
    pictureCtx.fillStyle = moonGlow;
    pictureCtx.fillRect(350, 22, 104, 104);
    pictureCtx.beginPath();
    pictureCtx.arc(402, 74, 13, 0, Math.PI * 2);
    pictureCtx.fillStyle = '#f2d9a8';
    pictureCtx.fill();
    pictureCtx.fillStyle = '#223d3b';
    pictureCtx.beginPath();
    pictureCtx.moveTo(0, 254);
    pictureCtx.bezierCurveTo(126, 212, 165, 268, 282, 232);
    pictureCtx.bezierCurveTo(384, 202, 441, 240, 512, 215);
    pictureCtx.lineTo(512, 384);
    pictureCtx.lineTo(0, 384);
    pictureCtx.closePath();
    pictureCtx.fill();
    pictureCtx.fillStyle = '#d8c49f';
    pictureCtx.beginPath();
    pictureCtx.moveTo(0, 306);
    pictureCtx.bezierCurveTo(112, 260, 182, 328, 296, 285);
    pictureCtx.bezierCurveTo(390, 249, 443, 304, 512, 272);
    pictureCtx.lineTo(512, 384);
    pictureCtx.lineTo(0, 384);
    pictureCtx.closePath();
    pictureCtx.fill();
    pictureCtx.save();
    pictureCtx.filter = 'blur(2px)';
    pictureCtx.fillStyle = 'rgba(17, 35, 32, 0.72)';
    for (const [x, y, size] of [[48, 260, 42], [126, 249, 32], [354, 255, 39], [465, 244, 48]]) {
      pictureCtx.beginPath();
      pictureCtx.moveTo(x, y - size);
      pictureCtx.lineTo(x - size * 0.56, y + 7);
      pictureCtx.quadraticCurveTo(x, y + 15, x + size * 0.56, y + 7);
      pictureCtx.closePath();
      pictureCtx.fill();
    }
    pictureCtx.restore();
    const winterPicture = new THREE.CanvasTexture(pictureCanvas);
    winterPicture.colorSpace = THREE.SRGBColorSpace;

    const bookCanvas = document.createElement('canvas');
    bookCanvas.width = 256;
    bookCanvas.height = 512;
    const bookCtx = bookCanvas.getContext('2d');
    const spineGradient = bookCtx.createLinearGradient(0, 0, 256, 0);
    spineGradient.addColorStop(0, '#46291c');
    spineGradient.addColorStop(0.25, '#8a5934');
    spineGradient.addColorStop(0.72, '#664126');
    spineGradient.addColorStop(1, '#352016');
    bookCtx.fillStyle = spineGradient;
    bookCtx.fillRect(0, 0, 256, 512);
    bookCtx.strokeStyle = 'rgba(227, 188, 112, 0.72)';
    bookCtx.lineWidth = 4;
    for (const y of [26, 42, 468, 484]) {
      bookCtx.beginPath();
      bookCtx.moveTo(24, y);
      bookCtx.lineTo(232, y);
      bookCtx.stroke();
    }
    bookCtx.strokeStyle = 'rgba(227, 188, 112, 0.45)';
    bookCtx.lineWidth = 2;
    bookCtx.strokeRect(38, 72, 180, 368);
    const bookSpine = new THREE.CanvasTexture(bookCanvas);
    bookSpine.colorSpace = THREE.SRGBColorSpace;

    return { textileTexture, shadeTexture, woodTexture, contactShadow, warmGlow, winterPicture, bookSpine };
  })();

  const cabinMaterials = (() => {
    const fabric = (color) => new THREE.MeshStandardMaterial({
      map: furnitureTextures.textileTexture,
      color,
      emissive: '#a3754d',
      emissiveIntensity: 0.24,
      roughness: 0.90,
      metalness: 0
    });
    const wood = (color = '#ffffff') => new THREE.MeshStandardMaterial({
      map: furnitureTextures.woodTexture,
      color,
      emissive: '#704529',
      emissiveIntensity: 0.23,
      roughness: 0.88,
      metalness: 0
    });
    return {
      walnut: wood(),
      walnutLight: wood('#c79b6b'),
      oat: fabric('#c9ae8e'),
      milk: fabric('#bfa486'),
      burgundy: fabric('#7d1f26'),
      deepBurgundy: fabric('#5a1d1f'),
      mustard: fabric('#b8883b'),
      pine: fabric('#21422e'),
      shade: new THREE.MeshStandardMaterial({
        map: furnitureTextures.shadeTexture,
        color: '#e8c896',
        emissive: '#ffb95e',
        emissiveIntensity: 0.18,
        roughness: 0.91,
        metalness: 0
      }),
      iron: new THREE.MeshStandardMaterial({
        color: '#33261b',
        roughness: 0.72,
        metalness: 0.18
      }),
      gold: new THREE.MeshStandardMaterial({
        color: '#e5bd75',
        emissive: '#9e6119',
        emissiveIntensity: 0.34,
        roughness: 0.48,
        metalness: 0.12
      }),
      stone: new THREE.MeshStandardMaterial({
        roughness: 0.94,
        metalness: 0,
        emissive: '#29170d',
        emissiveIntensity: 0.18
      })
    };
  })();

  furnitureTextures.contactShadow.colorSpace = THREE.SRGBColorSpace;
  furnitureTextures.warmGlow.colorSpace = THREE.SRGBColorSpace;

  const contactShadowMaterial = new THREE.MeshBasicMaterial({
    map: furnitureTextures.contactShadow,
    color: '#3a2010',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });
  const contactShadowGeometry = new THREE.PlaneGeometry(1, 1);
  const warmGlowTextureMaterial = new THREE.MeshBasicMaterial({
    map: furnitureTextures.warmGlow,
    color: '#ffb563',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const lampGlowSpriteMaterial = new THREE.SpriteMaterial({
    map: furnitureTextures.warmGlow,
    color: '#ffd08a',
    transparent: true,
    opacity: 0.30,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const lampShadeGeometry = new THREE.LatheGeometry([
    new THREE.Vector2(0.39, -0.29),
    new THREE.Vector2(0.36, -0.22),
    new THREE.Vector2(0.31, -0.08),
    new THREE.Vector2(0.25, 0.12),
    new THREE.Vector2(0.20, 0.27),
    new THREE.Vector2(0.18, 0.30)
  ], 24);

  function addContactShadow(parent, x, z, width, depth) {
    const shadow = new THREE.Mesh(contactShadowGeometry, contactShadowMaterial);
    shadow.position.set(x, 0.004, z);
    shadow.rotation.x = -Math.PI / 2;
    shadow.scale.set(width, depth, 1);
    parent.add(shadow);
    return shadow;
  }

  function addWarmWallGlow(parent, position, size, rotationY) {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(size[0], size[1]),
      warmGlowTextureMaterial
    );
    glow.position.set(position[0], position[1], position[2]);
    glow.rotation.y = rotationY;
    parent.add(glow);
    return glow;
  }

  function addWarmFloorGlow(parent, x, z, width, depth) {
    const glow = new THREE.Mesh(
      new THREE.PlaneGeometry(width, depth),
      warmGlowTextureMaterial
    );
    glow.position.set(x, 0.006, z);
    glow.rotation.x = -Math.PI / 2;
    parent.add(glow);
    return glow;
  }


  const roomRefs = {
    groundUniforms,
    createCozyCircularRug,
    cabinRoom,
    skyPlaneMatRef,
    windowGlassMatRef,
    scrollSparkleBase,
    steamMeshes,
    createBeveledBox,
    furnitureTextures,
    cabinMaterials,
    contactShadowMaterial,
    contactShadowGeometry,
    lampGlowSpriteMaterial,
    lampShadeGeometry,
    addContactShadow,
    addWarmWallGlow,
    addWarmFloorGlow
  };
  Object.assign(ctx, roomRefs);
  return roomRefs;
}
