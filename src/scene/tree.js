import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG, TWO_PI } from '../config.js?v=fire-only-1';
import {
  clamp,
  smoothstepJS,
  createSeededRandom,
  easeOutCubic,
  easeOutBack,
  getTreeRadiusAtH,
  getTreeYAtH,
  MAX_SPIRAL_H,
  getRawSpiralPoint,
  SPIRAL_SAMPLES,
  masterSpiralCurve,
  spiralArcLengths,
  totalSpiralLength,
  mapTToArcU,
  getSpiralProgressForPoint
} from '../utils/math.js';

export function buildChristmasTree(ctx) {
  const { renderer, scene, camera, metallicEnvMap, cometLight, groundUniforms } = ctx;

  // =========================================================================
  // 2. NHÓM CÂY THÔNG 3D (GIỮ NGUYÊN 100% CẤU TRÚC, VẬT LIỆU & LOGIC HOẠT ẢNH)
  // =========================================================================
  const tree = new THREE.Group();
  scene.add(tree);

  const animatedItems = [];

  // -------------------------------------------------------------------------
  // 2A. Thân cây gỗ hình trụ côn ở chính giữa (hiện sẵn từ giây 0)
  // -------------------------------------------------------------------------
  function createTrunk() {
    const trunkGroup = new THREE.Group();

    const baseHeight = 1.15;
    const baseGeo = new THREE.CylinderGeometry(0.14, 0.23, baseHeight, 24, 10);
    baseGeo.translate(0, baseHeight / 2 - 0.02, 0);

    const pos = baseGeo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cDark = new THREE.Color(CONFIG.colors.trunkDark);
    const cMid = new THREE.Color(CONFIG.colors.trunkMid);
    const cLight = new THREE.Color(CONFIG.colors.trunkLight);
    const tmpC = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(x, z);

      const rootFlare = Math.exp(-Math.max(y, 0) * 6.5) * (0.03 + 0.014 * Math.sin(a * 5.0));
      const barkGroove =
        Math.sin(a * 9.0 + y * 2.5) * 0.008 +
        Math.cos(a * 16.0 - y * 4.0) * 0.004;
      const scaleR = 1 + rootFlare + barkGroove;
      pos.setX(i, x * scaleR);
      pos.setZ(i, z * scaleR);

      const ridgeFactor = clamp(0.5 + barkGroove * 42.0, 0, 1);
      tmpC.copy(cDark).lerp(cMid, ridgeFactor).lerp(cLight, Math.pow(ridgeFactor, 2.5) * 0.55);
      colors[i * 3] = tmpC.r;
      colors[i * 3 + 1] = tmpC.g;
      colors[i * 3 + 2] = tmpC.b;
    }
    baseGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    baseGeo.computeVertexNormals();

    const trunkMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.04
    });

    trunkGroup.add(new THREE.Mesh(baseGeo, trunkMat));

    const upperSegments = 9;
    const startY = baseHeight - 0.08;
    const endY = CONFIG.treeHeight - 0.35;
    const segLen = (endY - startY) / upperSegments;
    const upperMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color(CONFIG.colors.trunkMid)
    });

    const sweepSpan = CONFIG.duration - CONFIG.introPause - 0.25;

    for (let s = 0; s < upperSegments; s++) {
      const t0 = s / upperSegments;
      const t1 = (s + 1) / upperSegments;
      const rBottom = THREE.MathUtils.lerp(0.14, 0.024, t0);
      const rTop = THREE.MathUtils.lerp(0.14, 0.024, t1);
      const segGeo = new THREE.CylinderGeometry(rTop, rBottom, segLen + 0.05, 10, 1);
      segGeo.translate(0, (segLen + 0.05) * 0.5, 0);

      const segMesh = new THREE.Mesh(segGeo, upperMat);
      segMesh.position.y = startY + s * segLen;
      segMesh.visible = false;
      trunkGroup.add(segMesh);

      const h = (segMesh.position.y - CONFIG.foliageStartY) / (CONFIG.treeHeight - CONFIG.foliageStartY);
      animatedItems.push({
        obj: segMesh,
        baseScale: 1,
        delay: CONFIG.introPause + clamp(h / MAX_SPIRAL_H, 0.08, 0.96) * sweepSpan,
        duration: 0.45,
        ease: easeOutCubic
      });
    }

    return trunkGroup;
  }

  tree.add(createTrunk());

  // -------------------------------------------------------------------------
  // 2B. Tán lá thông Procedural (InstancedMesh + Vertex-level Spiral Lighting)
  // -------------------------------------------------------------------------
  function buildPineSprayGeometry(seedOffset = 0, isCompactCrown = false) {
    const rand = createSeededRandom(1337 + seedOffset * 97);
    const positions = [];
    const normals = [];
    const colors = [];

    const cInner = new THREE.Color(CONFIG.colors.needleInner);
    const cMid = new THREE.Color(CONFIG.colors.needleMid);
    const cOuter = new THREE.Color(CONFIG.colors.needleOuter);
    const cTip = new THREE.Color(CONFIG.colors.needleTip);
    const cTwig = new THREE.Color('#272312');

    const vA = new THREE.Vector3();
    const vB = new THREE.Vector3();
    const vC = new THREE.Vector3();
    const cb = new THREE.Vector3();
    const ab = new THREE.Vector3();
    const tmpColor = new THREE.Color();

    function pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, ca, cbCol, cc) {
      positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      vA.set(ax, ay, az);
      vB.set(bx, by, bz);
      vC.set(cx, cy, cz);
      cb.subVectors(vC, vB);
      ab.subVectors(vA, vB);
      cb.cross(ab).normalize();
      for (let k = 0; k < 3; k++) {
        normals.push(cb.x, cb.y, cb.z);
      }
      colors.push(
        ca.r, ca.g, ca.b,
        cbCol.r, cbCol.g, cbCol.b,
        cc.r, cc.g, cc.b
      );
    }

    function addTwigWithNeedles(origin, dir, length, needleCount, depthRatioStart) {
      const forward = dir.clone().normalize();
      const worldUp = new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(worldUp, forward).normalize();
      if (right.lengthSq() < 0.001) right.set(1, 0, 0);
      const up = new THREE.Vector3().crossVectors(forward, right).normalize();

      const stemBaseW = 0.014 * length;
      const endPt = origin.clone().addScaledVector(forward, length);
      endPt.y += 0.065 * length;

      pushTri(
        origin.x - right.x * stemBaseW, origin.y, origin.z - right.z * stemBaseW,
        origin.x + right.x * stemBaseW, origin.y, origin.z + right.z * stemBaseW,
        endPt.x, endPt.y, endPt.z,
        cTwig, cTwig, cMid
      );

      const baseCol = new THREE.Color();
      const tipCol = new THREE.Color();
      const nPos = new THREE.Vector3();
      const nDir = new THREE.Vector3();
      const sideVec = new THREE.Vector3();

      for (let i = 0; i < needleCount; i++) {
        const t = (i + 0.35 * rand()) / needleCount;
        const curveLift = (-0.04 * Math.sin(t * Math.PI) + 0.085 * t * t) * length;

        nPos.copy(origin).addScaledVector(forward, t * length);
        nPos.y += curveLift;

        const roll = i * 2.39996 + (rand() - 0.5) * 0.35;
        const radialX = Math.cos(roll);
        const radialY = Math.sin(roll) * 0.68 + 0.28;

        const spread = (isCompactCrown ? 0.54 : 0.68) * (1 - 0.30 * t);
        nDir.set(0, 0, 0)
          .addScaledVector(forward, 0.78 + 0.16 * t)
          .addScaledVector(right, radialX * spread)
          .addScaledVector(up, radialY * spread)
          .normalize();

        const needleLen = length * (isCompactCrown ? 0.23 : 0.205) * (0.75 + 0.42 * Math.sin(t * Math.PI * 0.85 + 0.25)) * (0.86 + 0.28 * rand()) * 1.14;
        const needleHalfW = needleLen * 0.092;

        sideVec.crossVectors(nDir, up);
        if (sideVec.lengthSq() < 0.0001) sideVec.crossVectors(nDir, right);
        sideVec.normalize().multiplyScalar(needleHalfW);

        const tipX = nPos.x + nDir.x * needleLen;
        const tipY = nPos.y + nDir.y * needleLen + 0.015 * needleLen;
        const tipZ = nPos.z + nDir.z * needleLen;

        const midX = nPos.x + nDir.x * (needleLen * 0.40);
        const midY = nPos.y + nDir.y * (needleLen * 0.40) + needleHalfW * 0.65;
        const midZ = nPos.z + nDir.z * (needleLen * 0.40);

        const overallOut = clamp(depthRatioStart + t * (1 - depthRatioStart), 0, 1);
        const shadeJitter = (rand() - 0.5) * 0.08;

        baseCol.copy(cInner).lerp(cMid, clamp(overallOut * 0.80 + shadeJitter, 0, 1));
        tipCol.copy(cMid)
          .lerp(cOuter, clamp(overallOut * 1.05 + shadeJitter, 0, 1))
          .lerp(cTip, clamp((overallOut - 0.36) * 1.2 + Math.max(0, radialY) * 0.22, 0, 1));

        tmpColor.copy(baseCol).lerp(tipCol, 0.48);

        pushTri(
          nPos.x - sideVec.x, nPos.y - sideVec.y, nPos.z - sideVec.z,
          midX, midY, midZ,
          tipX, tipY, tipZ,
          baseCol, tmpColor, tipCol
        );
        pushTri(
          midX, midY, midZ,
          nPos.x + sideVec.x, nPos.y + sideVec.y, nPos.z + sideVec.z,
          tipX, tipY, tipZ,
          tmpColor, baseCol, tipCol
        );
      }
    }

    addTwigWithNeedles(
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3((rand() - 0.5) * 0.05, -0.02, 1),
      1.0,
      22,
      0.05
    );

    if (!isCompactCrown) {
      addTwigWithNeedles(
        new THREE.Vector3(0, -0.01, 0.24),
        new THREE.Vector3(-0.44, -0.01, 0.89),
        0.65,
        12,
        0.25
      );
      addTwigWithNeedles(
        new THREE.Vector3(0, -0.01, 0.26),
        new THREE.Vector3(0.44, -0.01, 0.89),
        0.65,
        12,
        0.25
      );
      addTwigWithNeedles(
        new THREE.Vector3(0, 0.01, 0.54),
        new THREE.Vector3(-0.32, 0.04, 0.94),
        0.45,
        8,
        0.52
      );
      addTwigWithNeedles(
        new THREE.Vector3(0, 0.01, 0.56),
        new THREE.Vector3(0.32, 0.04, 0.94),
        0.45,
        8,
        0.52
      );
    } else {
      addTwigWithNeedles(
        new THREE.Vector3(0, 0.0, 0.30),
        new THREE.Vector3(-0.30, 0.08, 0.95),
        0.56,
        12,
        0.32
      );
      addTwigWithNeedles(
        new THREE.Vector3(0, 0.0, 0.30),
        new THREE.Vector3(0.30, 0.08, 0.95),
        0.56,
        12,
        0.32
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeBoundingSphere();
    return geo;
  }

  const foliageLightUniforms = {
    uSpiralProgress: { value: 0.0 },
    uCometLocalPos: { value: new THREE.Vector3(0, 0.5, 2.2) },
    uCometGlow: { value: 0.0 },
    uFoliageStartY: { value: CONFIG.foliageStartY },
    uFoliageSpanY: { value: CONFIG.treeHeight - CONFIG.foliageStartY },
    uBaseRadius: { value: CONFIG.baseRadius },
    uTurns: { value: CONFIG.turns },
    uMaxSpiralH: { value: MAX_SPIRAL_H },
    uClock: { value: 0.0 }
  };

  function createFoliageMaterial() {
    const mat = new THREE.MeshLambertMaterial({
      vertexColors: true,
      side: THREE.DoubleSide
    });

    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, foliageLightUniforms);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uSpiralProgress;
          uniform vec3 uCometLocalPos;
          uniform float uCometGlow;
          uniform float uFoliageStartY;
          uniform float uFoliageSpanY;
          uniform float uBaseRadius;
          uniform float uTurns;
          uniform float uMaxSpiralH;
          uniform float uClock;
          varying vec3 vSpiralAddLight;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 treeLocalPos = (instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vec3 treeLocalPos = transformed;
          #endif

          vec3 extraWarm = vec3(0.0);
          if (uSpiralProgress > 0.001) {
            float hFrag = clamp((treeLocalPos.y - uFoliageStartY) / uFoliageSpanY, 0.0, 1.0);
            float approxT = clamp(hFrag / uMaxSpiralH, 0.0, 1.0);
            float ang = atan(treeLocalPos.x, treeLocalPos.z);
            float normAng = mod(ang, 6.2831853) / 6.2831853;

            float turnIdx = floor(approxT * uTurns - normAng + 0.5);
            float nearestT = clamp((turnIdx + normAng) / uTurns, 0.0, uSpiralProgress);

            float hSp = nearestT * uMaxSpiralH;
            float ySp = uFoliageStartY + hSp * uFoliageSpanY;
            float rSp = uBaseRadius * pow(1.0 - hSp, 0.87) * (1.0 + 0.045 * sin(hSp * 25.0)) + 0.025;
            float thSp = nearestT * uTurns * 6.2831853;
            vec3 spiralPt = vec3(sin(thSp) * rSp, ySp, cos(thSp) * rSp);

            float d = length(treeLocalPos - spiralPt);
            float activeMask = step(nearestT, uSpiralProgress - 0.001);
            float shimmer = 0.88 + 0.12 * sin(nearestT * 180.0 + uClock * 3.2);
            float warmGlow = smoothstep(0.25, 0.025, d) * activeMask * shimmer;
            extraWarm += vec3(0.95, 0.52, 0.10) * (warmGlow * warmGlow * 0.36);
          }

          if (uCometGlow > 0.001) {
            float dc = length(treeLocalPos - uCometLocalPos);
            float cBoost = uCometGlow * exp(-dc * dc * 5.0);
            extraWarm += vec3(1.0, 0.68, 0.18) * (cBoost * 0.65);
          }

          vSpiralAddLight = extraWarm;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vSpiralAddLight;
          `
        )
        .replace(
          '#include <tonemapping_fragment>',
          /* glsl */ `
          gl_FragColor.rgb += vSpiralAddLight;
          #include <tonemapping_fragment>
          `
        );
    };

    return mat;
  }

  const foliageMaterial = createFoliageMaterial();
  const boughGeoMain = buildPineSprayGeometry(1, false);
  const boughGeoCrown = buildPineSprayGeometry(2, true);
  const instancedBranches = [];

  function createPineFoliage() {
    const rand = createSeededRandom(4242);
    const mainSpecs = [];
    const crownSpecs = [];

    const total = CONFIG.branchCount;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const sweepSpan = CONFIG.duration - CONFIG.introPause - 0.34;

    for (let i = 0; i < total; i++) {
      const u = i / total;
      const h = 1 - Math.pow(1 - u, 0.57);
      const y = getTreeYAtH(h) + (rand() - 0.5) * 0.05;
      const maxR = getTreeRadiusAtH(h);

      const isInner = i % 4 === 1 && h < 0.88;
      const theta = i * goldenAngle + (rand() - 0.5) * 0.22;

      const attachR = Math.min(0.11 * (1 - h * 0.78), maxR * 0.28);
      const reach = (isInner ? maxR * (0.54 + 0.15 * rand()) : maxR * (0.86 + 0.18 * rand())) - attachR;
      const branchLen = Math.max(0.17, reach);

      const pitch = THREE.MathUtils.lerp(0.05, -1.10, Math.pow(h, 1.42)) + (rand() - 0.5) * 0.12;
      const roll = (rand() - 0.5) * 0.34;
      const widthScale = branchLen * (isInner ? 1.12 : 0.96 + 0.20 * rand());

      const pos = new THREE.Vector3(
        Math.sin(theta) * attachR,
        y,
        Math.cos(theta) * attachR
      );

      const euler = new THREE.Euler(pitch, theta, roll, 'YXZ');
      const quat = new THREE.Quaternion().setFromEuler(euler);
      const targetScale = new THREE.Vector3(widthScale * 1.13, widthScale * 0.94 * 1.13, branchLen * 1.13);

      const spiralProg = getSpiralProgressForPoint(h, theta);
      const delay = clamp(
        CONFIG.introPause + 0.04 + spiralProg * sweepSpan + (isInner ? 0.0 : 0.05),
        CONFIG.introPause,
        CONFIG.duration
      );

      const spec = { pos, quat, targetScale, delay };
      if (h > 0.82) {
        crownSpecs.push(spec);
      } else {
        mainSpecs.push(spec);
      }
    }

    const buildInstancedGroup = (geo, specs) => {
      const mesh = new THREE.InstancedMesh(geo, foliageMaterial, specs.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;

      const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < specs.length; i++) {
        mesh.setMatrixAt(i, zeroMat);
        const proxy = new THREE.Object3D();
        proxy.position.copy(specs[i].pos);
        proxy.quaternion.copy(specs[i].quat);
        proxy.visible = false;

        instancedBranches.push({
          mesh,
          index: i,
          obj: proxy,
          targetScale: specs[i].targetScale,
          delay: specs[i].delay,
          duration: CONFIG.branchGrowDuration,
          lastS: -1
        });
      }
      mesh.instanceMatrix.needsUpdate = true;
      tree.add(mesh);
    };

    buildInstancedGroup(boughGeoMain, mainSpecs);
    buildInstancedGroup(boughGeoCrown, crownSpecs);
  }

  createPineFoliage();

  // -------------------------------------------------------------------------
  // 2C. Dây đèn xoắn ốc vàng ấm (ShaderMaterial truyền mat.uniforms.clock.value = time)
  // -------------------------------------------------------------------------
  const wireTubularSegs = 340;
  const wireGeo = new THREE.TubeGeometry(masterSpiralCurve, wireTubularSegs, 0.0055, 4, false);
  const wireTotalIndices = wireGeo.index.count;
  wireGeo.setDrawRange(0, 0);

  const wireMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#d99429'),
    transparent: true,
    opacity: 0.30
  });
  const spiralWireMesh = new THREE.Mesh(wireGeo, wireMat);
  tree.add(spiralWireMesh);

  const lightBulbMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      clock: { value: 0.0 },
      uCoreColor: { value: new THREE.Color(CONFIG.colors.lightCore) },
      uAmberColor: { value: new THREE.Color(CONFIG.colors.lightAmber) },
      uDeepColor: { value: new THREE.Color(CONFIG.colors.lightDeep) }
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSpeed;
      attribute float aDelay;

      varying vec2 vUv;
      varying float vTwinkle;
      varying float vFreshSpark;

      uniform float clock;

      void main() {
        vUv = uv;

        float instScale = length(vec3(instanceMatrix[0][0], instanceMatrix[0][1], instanceMatrix[0][2]));
        if (instScale <= 0.0001) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }

        vec4 worldCenter = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec4 viewCenter = viewMatrix * worldCenter;

        vTwinkle = 0.68 + 0.32 * sin(clock * aSpeed + aPhase) * cos(clock * (aSpeed * 0.61) + aPhase * 1.37);
        float age = max(clock - aDelay, 0.0);
        vFreshSpark = exp(-age * 3.2);

        float dynamicRadius = instScale * (0.90 + 0.16 * vTwinkle + 0.30 * vFreshSpark);
        viewCenter.xy += position.xy * dynamicRadius;

        gl_Position = projectionMatrix * viewCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCoreColor;
      uniform vec3 uAmberColor;
      uniform vec3 uDeepColor;

      varying vec2 vUv;
      varying float vTwinkle;
      varying float vFreshSpark;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float core = exp(-r * r * 26.0);
        float midHalo = exp(-r * r * 6.5);
        float outerGlow = pow(max(0.0, 1.0 - r), 2.8);

        vec3 col = uDeepColor * (outerGlow * 0.65)
                 + uAmberColor * (midHalo * 1.45)
                 + uCoreColor * (core * 2.45);

        float brightness = (0.82 + 0.36 * vTwinkle) + vFreshSpark * 0.85;
        float alpha = clamp(core + midHalo * 0.70 + outerGlow * 0.32, 0.0, 1.0);

        gl_FragColor = vec4(col * brightness, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });

  const instancedLights = [];

  function createSpiralLights() {
    const rand = createSeededRandom(8888);
    const count = CONFIG.lightCount;
    const quadGeo = new THREE.PlaneGeometry(1, 1);

    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const delays = new Float32Array(count);

    const lightsMesh = new THREE.InstancedMesh(quadGeo, lightBulbMat, count);
    lightsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lightsMesh.frustumCulled = false;

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const pt = new THREE.Vector3();
    const sweepSpan = CONFIG.duration - CONFIG.introPause - 0.24;

    for (let i = 0; i < count; i++) {
      const arcU = (i + 0.35) / count;
      masterSpiralCurve.getPointAt(arcU, pt);

      const h = clamp((pt.y - CONFIG.foliageStartY) / (CONFIG.treeHeight - CONFIG.foliageStartY), 0, MAX_SPIRAL_H);
      const radialOut = 1.018;
      pt.x *= radialOut;
      pt.z *= radialOut;
      pt.y += (rand() - 0.5) * 0.022;

      const tParam = clamp(h / MAX_SPIRAL_H, 0, 1);
      const delay = CONFIG.introPause + tParam * sweepSpan;

      phases[i] = rand() * TWO_PI;
      speeds[i] = 2.4 + rand() * 3.2;
      delays[i] = delay;

      const baseScale = THREE.MathUtils.lerp(0.155, 0.115, h / MAX_SPIRAL_H) * (0.88 + 0.24 * rand());

      lightsMesh.setMatrixAt(i, zeroMat);

      const proxy = new THREE.Object3D();
      proxy.position.copy(pt);
      proxy.visible = false;

      instancedLights.push({
        mesh: lightsMesh,
        index: i,
        obj: proxy,
        baseScale,
        delay,
        duration: CONFIG.lightGrowDuration,
        lastS: -1
      });
    }

    quadGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
    quadGeo.setAttribute('aSpeed', new THREE.InstancedBufferAttribute(speeds, 1));
    quadGeo.setAttribute('aDelay', new THREE.InstancedBufferAttribute(delays, 1));

    lightsMesh.instanceMatrix.needsUpdate = true;
    tree.add(lightsMesh);
  }

  createSpiralLights();

  // -------------------------------------------------------------------------
  // 2D. Vệt sáng dẫn đường (Comet Trail chạy xoắn ốc đi trước khi tán cây mọc)
  // -------------------------------------------------------------------------
  const COMET_SEGMENTS = 72;
  const cometRibbonGeo = new THREE.BufferGeometry();
  const cometVertCount = (COMET_SEGMENTS + 1) * 2;
  const cometPositions = new Float32Array(cometVertCount * 3);
  const cometUvs = new Float32Array(cometVertCount * 2);
  const cometIndices = [];

  for (let i = 0; i <= COMET_SEGMENTS; i++) {
    const u = i / COMET_SEGMENTS;
    cometUvs[i * 4 + 0] = u;
    cometUvs[i * 4 + 1] = 0;
    cometUvs[i * 4 + 2] = u;
    cometUvs[i * 4 + 3] = 1;

    if (i < COMET_SEGMENTS) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      cometIndices.push(a, b, c, b, d, c);
    }
  }
  cometRibbonGeo.setAttribute('position', new THREE.BufferAttribute(cometPositions, 3));
  cometRibbonGeo.setAttribute('uv', new THREE.BufferAttribute(cometUvs, 2));
  cometRibbonGeo.setIndex(cometIndices);

  const cometRibbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uOpacity: { value: 1.0 },
      uCoreColor: { value: new THREE.Color(CONFIG.colors.cometCore) },
      uGoldColor: { value: new THREE.Color(CONFIG.colors.cometGold) }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uCoreColor;
      uniform vec3 uGoldColor;
      varying vec2 vUv;

      void main() {
        float crossDist = abs(vUv.y - 0.5) * 2.0;
        float crossProfile = exp(-crossDist * crossDist * 5.8);
        float along = pow(vUv.x, 1.65);

        vec3 col = mix(uGoldColor * 1.45, uCoreColor * 2.6, pow(vUv.x, 2.4) * crossProfile);
        float alpha = along * crossProfile * uOpacity;

        gl_FragColor = vec4(col * alpha, alpha);
      }
    `
  });

  const cometRibbonMesh = new THREE.Mesh(cometRibbonGeo, cometRibbonMat);
  cometRibbonMesh.frustumCulled = false;
  tree.add(cometRibbonMesh);

  const cometHeadSprite = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.32),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uIntensity: { value: 1.0 },
        uCoreColor: { value: new THREE.Color(CONFIG.colors.cometCore) },
        uGoldColor: { value: new THREE.Color(CONFIG.colors.cometGold) }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 viewCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          viewCenter.xy += position.xy;
          gl_Position = projectionMatrix * viewCenter;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform vec3 uCoreColor;
        uniform vec3 uGoldColor;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float core = exp(-r * r * 20.0);
          float halo = exp(-r * r * 4.5);
          float flare = exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 3.5)
                      + exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 3.5);
          vec3 col = uGoldColor * (halo * 1.65) + uCoreColor * ((core + flare * 0.28) * 2.65);
          float a = clamp(core + halo * 0.65, 0.0, 1.0) * uIntensity;
          gl_FragColor = vec4(col * uIntensity, a);
        }
      `
    })
  );
  tree.add(cometHeadSprite);

  const SPARK_COUNT = 64;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPosArr = new Float32Array(SPARK_COUNT * 3);
  const sparkLifeArr = new Float32Array(SPARK_COUNT);
  const sparkSizeArr = new Float32Array(SPARK_COUNT);
  const sparkVel = Array.from({ length: SPARK_COUNT }, () => new THREE.Vector3());

  for (let i = 0; i < SPARK_COUNT; i++) {
    sparkLifeArr[i] = 0;
    sparkSizeArr[i] = 4.2 + Math.random() * 7.5;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPosArr, 3));
  sparkGeo.setAttribute('aLife', new THREE.BufferAttribute(sparkLifeArr, 1));
  sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(sparkSizeArr, 1));

  const sparkMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: renderer.getPixelRatio() },
      uColor: { value: new THREE.Color('#ffd166') }
    },
    vertexShader: /* glsl */ `
      attribute float aLife;
      attribute float aSize;
      varying float vLife;
      uniform float uPixelRatio;
      void main() {
        vLife = aLife;
        if (aLife <= 0.001) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * aLife * uPixelRatio * (5.2 / max(-mv.z, 0.5));
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      varying float vLife;
      void main() {
        if (vLife <= 0.001) discard;
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float glow = exp(-r * r * 5.0);
        gl_FragColor = vec4(uColor * (1.75 * glow * vLife), glow * vLife);
      }
    `
  });
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.frustumCulled = false;
  tree.add(sparkPoints);
  let sparkCursor = 0;

  const _cPt = new THREE.Vector3();
  const _cPrev = new THREE.Vector3();
  const _cTan = new THREE.Vector3();
  const _cSide = new THREE.Vector3();
  const _cCamLocal = new THREE.Vector3();
  const _cView = new THREE.Vector3();
  const _cWorldHead = new THREE.Vector3();
  let cometFinished = false;

  function resetCometTrail() {
    cometFinished = false;
    cometRibbonMesh.visible = false;
    cometHeadSprite.visible = false;
    cometLight.visible = true;
    cometLight.intensity = 0;
    foliageLightUniforms.uSpiralProgress.value = 0;
    foliageLightUniforms.uCometGlow.value = 0;
    groundUniforms.uCometStrength.value = 0;
    sparkLifeArr.fill(0);
    sparkGeo.attributes.aLife.needsUpdate = true;
    spiralWireMesh.geometry.setDrawRange(0, 0);
  }

  function updateCometTrail(time, dt) {
    if (cometFinished) return;

    const sweepSpan = CONFIG.duration - CONFIG.introPause - 0.24;
    const activeTime = time - CONFIG.introPause;
    const headT = clamp(activeTime / sweepSpan, 0, 1);

    const fadeIn = smoothstepJS(CONFIG.introPause - 0.04, CONFIG.introPause + 0.14, time);
    const fadeOut = 1.0 - smoothstepJS(CONFIG.introPause + sweepSpan - 0.20, CONFIG.starAppearTime + 0.06, time);
    const visibility = fadeIn * fadeOut;

    const wireU = activeTime <= 0 ? 0 : mapTToArcU(headT);
    const clampedWireU = clamp(wireU, 0, 1);
    spiralWireMesh.geometry.setDrawRange(
      0,
      Math.floor(clampedWireU * (wireTotalIndices / 3)) * 3
    );

    foliageLightUniforms.uSpiralProgress.value = activeTime <= 0 ? 0 : headT;
    foliageLightUniforms.uCometGlow.value = visibility;

    if (visibility <= 0.002) {
      cometRibbonMesh.visible = false;
      cometHeadSprite.visible = false;
      cometLight.intensity = 0;
      groundUniforms.uCometStrength.value = 0;
    } else {
      cometRibbonMesh.visible = true;
      cometHeadSprite.visible = true;
      cometRibbonMat.uniforms.uOpacity.value = visibility;
      cometHeadSprite.material.uniforms.uIntensity.value = visibility;

      _cCamLocal.copy(camera.position);
      tree.worldToLocal(_cCamLocal);

      const tailTurns = THREE.MathUtils.lerp(0.82, 0.50, headT);
      const tailSpan = (tailTurns / CONFIG.turns) * (0.25 + 0.75 * clamp(headT * 6.0, 0, 1)) * fadeOut;
      const startT = Math.max(0, headT - tailSpan);

      const posAttr = cometRibbonGeo.attributes.position;
      for (let i = 0; i <= COMET_SEGMENTS; i++) {
        const frac = i / COMET_SEGMENTS;
        const tVal = THREE.MathUtils.lerp(startT, headT, frac);
        getRawSpiralPoint(tVal, 0.075, _cPt);
        getRawSpiralPoint(Math.max(0, tVal - 0.003), 0.075, _cPrev);

        _cTan.subVectors(_cPt, _cPrev);
        if (_cTan.lengthSq() < 1e-8) _cTan.set(1, 0.2, 0);
        _cTan.normalize();

        _cView.subVectors(_cCamLocal, _cPt).normalize();
        _cSide.crossVectors(_cTan, _cView).normalize();

        const halfW = (0.004 + 0.038 * Math.pow(frac, 1.35)) * (1 - 0.35 * tVal);
        const idx = i * 2;
        posAttr.setXYZ(
          idx,
          _cPt.x - _cSide.x * halfW,
          _cPt.y - _cSide.y * halfW,
          _cPt.z - _cSide.z * halfW
        );
        posAttr.setXYZ(
          idx + 1,
          _cPt.x + _cSide.x * halfW,
          _cPt.y + _cSide.y * halfW,
          _cPt.z + _cSide.z * halfW
        );
      }
      posAttr.needsUpdate = true;

      getRawSpiralPoint(headT, 0.078, _cPt);
      cometHeadSprite.position.copy(_cPt);
      foliageLightUniforms.uCometLocalPos.value.copy(_cPt);

      _cWorldHead.copy(_cPt).applyMatrix4(tree.matrixWorld);
      cometLight.position.copy(_cWorldHead);
      cometLight.intensity = 2.8 * visibility;

      groundUniforms.uCometWorldPos.value.copy(_cWorldHead);
      groundUniforms.uCometStrength.value = visibility;

      const spawnCount = dt > 0 ? 3 : 0;
      for (let s = 0; s < spawnCount; s++) {
        const id = sparkCursor;
        sparkCursor = (sparkCursor + 1) % SPARK_COUNT;
        sparkPosArr[id * 3 + 0] = _cPt.x + (Math.random() - 0.5) * 0.06;
        sparkPosArr[id * 3 + 1] = _cPt.y + (Math.random() - 0.5) * 0.06;
        sparkPosArr[id * 3 + 2] = _cPt.z + (Math.random() - 0.5) * 0.06;
        sparkLifeArr[id] = 0.85 + Math.random() * 0.15;
        sparkVel[id].set(
          (Math.random() - 0.5) * 0.40,
          -0.14 - Math.random() * 0.30,
          (Math.random() - 0.5) * 0.40
        );
      }
    }

    let anyAlive = false;
    for (let i = 0; i < SPARK_COUNT; i++) {
      if (sparkLifeArr[i] > 0) {
        anyAlive = true;
        sparkLifeArr[i] = Math.max(0, sparkLifeArr[i] - dt * 1.5);
        sparkPosArr[i * 3 + 0] += sparkVel[i].x * dt;
        sparkPosArr[i * 3 + 1] += sparkVel[i].y * dt;
        sparkPosArr[i * 3 + 2] += sparkVel[i].z * dt;
      }
    }
    if (anyAlive || visibility > 0) {
      sparkGeo.attributes.position.needsUpdate = true;
      sparkGeo.attributes.aLife.needsUpdate = true;
    }
    if (headT >= 1 && clampedWireU >= 1 && visibility <= 0.002 && !anyAlive) {
      cometRibbonMesh.visible = false;
      cometHeadSprite.visible = false;
      cometLight.intensity = 0;
      foliageLightUniforms.uCometGlow.value = 0;
      groundUniforms.uCometStrength.value = 0;
      spiralWireMesh.geometry.setDrawRange(0, Math.floor(wireTotalIndices / 3) * 3);
      cometFinished = true;
    }
  }

  // -------------------------------------------------------------------------
  // 2E. Quả châu trang trí (GIỮ NGUYÊN 3 InstancedMesh)
  // -------------------------------------------------------------------------
  const instancedOrnaments = [];

  function createOrnaments() {
    const rand = createSeededRandom(2026);
    const sphereGeo = new THREE.SphereGeometry(1, 24, 18);

    const capPart = new THREE.CylinderGeometry(0.22, 0.27, 0.24, 12);
    capPart.translate(0, 1.04, 0);
    const ringPart = new THREE.TorusGeometry(0.13, 0.032, 7, 12);
    ringPart.translate(0, 1.19, 0);
    const capAndRingGeo = mergeGeometries([capPart, ringPart]);
    capPart.dispose();
    ringPart.dispose();

    const redMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#340207'),
      emissiveIntensity: 0.30,
      metalness: 0.35,
      roughness: 0.14,
      envMap: metallicEnvMap,
      envMapIntensity: 1.85
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#301c03'),
      emissiveIntensity: 0.22,
      metalness: 0.85,
      roughness: 0.15,
      envMap: metallicEnvMap,
      envMapIntensity: 1.95
    });

    const capMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(CONFIG.colors.ornamentCap),
      metalness: 0.9,
      roughness: 0.24,
      envMap: metallicEnvMap,
      envMapIntensity: 1.3
    });

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const placed = [];
    const redSpecs = [];
    const goldSpecs = [];
    const sweepSpan = CONFIG.duration - CONFIG.introPause - 0.34;

    for (let i = 0; i < CONFIG.ornamentCount; i++) {
      const u = (i + 0.5) / CONFIG.ornamentCount;
      let h = 0.03 + 0.86 * (1 - Math.sqrt(1 - u * 0.97));
      let theta = i * goldenAngle + (rand() - 0.5) * 0.28;

      const approxT = clamp(h / MAX_SPIRAL_H, 0, 1);
      const spiralAngleAtH = (approxT * CONFIG.turns * TWO_PI) % TWO_PI;
      const normTheta = ((theta % TWO_PI) + TWO_PI) % TWO_PI;
      let diff = normTheta - spiralAngleAtH;
      diff = (((diff + Math.PI) % TWO_PI) + TWO_PI) % TWO_PI - Math.PI;
      if (Math.abs(diff) < 0.38) {
        h = clamp(h + (diff >= 0 ? 0.034 : -0.034), 0.025, 0.89);
      }

      const y = getTreeYAtH(h);
      const surfaceR = getTreeRadiusAtH(h) * (0.97 + 0.055 * rand());
      const pos = new THREE.Vector3(
        Math.sin(theta) * surfaceR,
        y,
        Math.cos(theta) * surfaceR
      );

      let tooClose = false;
      for (let k = 0; k < placed.length; k++) {
        if (placed[k].distanceToSquared(pos) < 0.088) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) {
        theta += 0.46;
        pos.set(Math.sin(theta) * surfaceR, y, Math.cos(theta) * surfaceR);
      }
      placed.push(pos.clone());

      const outwardDir = new THREE.Vector2(pos.x, pos.z).normalize();
      const quat = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(outwardDir.y * 0.16, 0, -outwardDir.x * 0.16)
      );

      const baseScale = THREE.MathUtils.lerp(0.142, 0.076, h) * (0.88 + 0.25 * rand());
      const spiralProg = getSpiralProgressForPoint(h, theta);
      const delay = clamp(
        CONFIG.introPause + spiralProg * sweepSpan + 0.24 + rand() * 0.10,
        CONFIG.introPause + 0.18,
        CONFIG.duration + 0.05
      );

      const isGold = (i % 3 === 1) || (i % 11 === 0 && rand() > 0.4);
      const palette = isGold ? CONFIG.colors.ornamentGold : CONFIG.colors.ornamentRed;
      const color = new THREE.Color(palette[i % palette.length]);

      const spec = { pos, quat, baseScale, delay, color };
      if (isGold) goldSpecs.push(spec);
      else redSpecs.push(spec);
    }

    const allSpecs = [...redSpecs, ...goldSpecs];
    const redBallMesh = new THREE.InstancedMesh(sphereGeo, redMat, redSpecs.length);
    const goldBallMesh = new THREE.InstancedMesh(sphereGeo, goldMat, goldSpecs.length);
    const capInstMesh = new THREE.InstancedMesh(capAndRingGeo, capMat, allSpecs.length);

      redBallMesh.frustumCulled = false;
      goldBallMesh.frustumCulled = false;
      capInstMesh.frustumCulled = false;
    redBallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    goldBallMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    capInstMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

    let capIdx = 0;
    const registerSpecs = (ballMesh, specs) => {
      for (let i = 0; i < specs.length; i++) {
        const sp = specs[i];
        ballMesh.setMatrixAt(i, zeroMat);
        ballMesh.setColorAt(i, sp.color);
        capInstMesh.setMatrixAt(capIdx, zeroMat);

        const proxy = new THREE.Object3D();
        proxy.position.copy(sp.pos);
        proxy.quaternion.copy(sp.quat);
        proxy.visible = false;

        instancedOrnaments.push({
          ballMesh,
          ballIndex: i,
          capMesh: capInstMesh,
          capIndex: capIdx,
          obj: proxy,
          baseScale: sp.baseScale,
          delay: sp.delay,
          duration: CONFIG.ornamentGrowDuration,
          lastS: -1
        });
        capIdx++;
      }
      ballMesh.instanceMatrix.needsUpdate = true;
      if (ballMesh.instanceColor) ballMesh.instanceColor.needsUpdate = true;
      tree.add(ballMesh);
    };

    registerSpecs(redBallMesh, redSpecs);
    registerSpecs(goldBallMesh, goldSpecs);
    capInstMesh.instanceMatrix.needsUpdate = true;
    tree.add(capInstMesh);
  }

  createOrnaments();

  // -------------------------------------------------------------------------
  // 2F. Ngôi sao đỉnh 5 cánh 3D vát cạnh (GIỮ NGUYÊN)
  // -------------------------------------------------------------------------
  function createFacetedStarGeometry(outerR = 0.42, innerR = 0.17, depth = 0.13) {
    const positions = [];
    const frontApex = [0, 0, depth];
    const backApex = [0, 0, -depth];
    const ring = [];

    for (let i = 0; i < 10; i++) {
      const angle = Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? outerR : innerR;
      ring.push([Math.cos(angle) * r, Math.sin(angle) * r, 0]);
    }

    for (let i = 0; i < 10; i++) {
      const curr = ring[i];
      const next = ring[(i + 1) % 10];

      positions.push(
        frontApex[0], frontApex[1], frontApex[2],
        curr[0], curr[1], curr[2],
        next[0], next[1], next[2]
      );
      positions.push(
        backApex[0], backApex[1], backApex[2],
        next[0], next[1], next[2],
        curr[0], curr[1], curr[2]
      );
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    return geo;
  }

  const star = new THREE.Group();
  star.position.set(0, CONFIG.treeHeight + 0.25, 0);
  star.visible = false;
  star.scale.setScalar(0);

  const starMesh = new THREE.Mesh(
    createFacetedStarGeometry(0.42, 0.168, 0.13),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(CONFIG.colors.starGold),
      emissive: new THREE.Color(CONFIG.colors.starEmissive),
      emissiveIntensity: 1.10,
      metalness: 0.78,
      roughness: 0.18,
      envMap: metallicEnvMap,
      envMapIntensity: 1.9
    })
  );
  star.add(starMesh);

  const starHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.35, 1.35),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#ffbe3b') }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 viewCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sx = length(vec3(modelMatrix[0][0], modelMatrix[0][1], modelMatrix[0][2]));
          viewCenter.xy += position.xy * sx;
          gl_Position = projectionMatrix * viewCenter;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float r = length((vUv - 0.5) * 2.0);
          if (r > 1.0) discard;
          float glow = pow(max(0.0, 1.0 - r), 2.9) * 0.38;
          gl_FragColor = vec4(uColor * glow, glow);
        }
      `
    })
  );
  star.add(starHalo);
  tree.add(star);

  animatedItems.push({
    obj: star,
    baseScale: 1.0,
    delay: CONFIG.starAppearTime,
    duration: CONFIG.starGrowDuration,
    ease: (t) => easeOutBack(t, 1.6)
  });


  return {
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
  };
}
