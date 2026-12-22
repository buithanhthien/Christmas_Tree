import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { createSeededRandom } from '../utils/math.js';
import { buildSofaCouple } from './couple.js';

export function buildRearSeatingAndTeaTable(ctx) {
  const {
    cabinRoom,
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
  } = ctx;

  let sofaLampRefs = null;
  let sofaCoupleAnim = [];
  let coupleDynamicMats = null;
  let scrollGlow = null;
  let scrollSparkles = null;
  let scrollMaterial = null;
  let scrollGroup = null;
  let scrollContactShadow = null;
  let albumChairRefs = null;

  function createRearSeatingAndTeaTable() {
    const addBox = (parent, size, material, position, rotationY = 0) => {
      const mesh = new THREE.Mesh(createBeveledBox(size[0], size[1], size[2]), material);
      mesh.position.set(position[0], position[1], position[2]);
      mesh.rotation.y = rotationY;
      parent.add(mesh);
      return mesh;
    };
    const addCylinder = (parent, top, bottom, height, material, position, radialSegments = 16) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(top, bottom, height, radialSegments),
        material
      );
      mesh.position.set(position[0], position[1], position[2]);
      parent.add(mesh);
      return mesh;
    };

    const wood = cabinMaterials.walnut;
    const woodEdge = cabinMaterials.walnutLight;

    // --- Chất liệu vải nỉ / bouclé lì tơi ấm cho cả Cloud Sofa đôi & Ghế đơn (giữ đúng bảng màu ấm cũ) ---
    const createBoucleTextures = (seed = 4183) => {
      const size = 256;
      const cCanvas = document.createElement('canvas');
      cCanvas.width = size;
      cCanvas.height = size;
      const cCtx = cCanvas.getContext('2d');
      const bCanvas = document.createElement('canvas');
      bCanvas.width = size;
      bCanvas.height = size;
      const bCtx = bCanvas.getContext('2d');

      cCtx.fillStyle = '#ece6de';
      cCtx.fillRect(0, 0, size, size);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);

      const rng = createSeededRandom(seed);
      // Sợi dệt ngang/dọc mịn tạo nền vải nỉ ấm
      for (let y = 0; y < size; y += 3) {
        cCtx.fillStyle = y % 6 === 0 ? 'rgba(255,250,244,0.14)' : 'rgba(90,68,52,0.08)';
        cCtx.fillRect(0, y, size, 1.5);
        bCtx.fillStyle = y % 6 === 0 ? 'rgba(220,220,220,0.22)' : 'rgba(60,60,60,0.18)';
        bCtx.fillRect(0, y, size, 1.5);
      }
      for (let x = 0; x < size; x += 3) {
        cCtx.fillStyle = x % 6 === 0 ? 'rgba(255,250,244,0.10)' : 'rgba(90,68,52,0.07)';
        cCtx.fillRect(x, 0, 1.5, size);
        bCtx.fillStyle = x % 6 === 0 ? 'rgba(210,210,210,0.18)' : 'rgba(55,55,55,0.16)';
        bCtx.fillRect(x, 0, 1.5, size);
      }
      // Nút xơ bouclé tơi mềm tự nhiên
      for (let i = 0; i < 2400; i++) {
        const px = rng() * size;
        const py = rng() * size;
        const r = 0.8 + rng() * 1.4;
        const light = rng() > 0.48;
        cCtx.fillStyle = light ? 'rgba(255,252,246,0.16)' : 'rgba(72,54,40,0.12)';
        cCtx.beginPath();
        cCtx.arc(px, py, r, 0, Math.PI * 2);
        cCtx.fill();
        bCtx.fillStyle = light ? 'rgba(245,245,245,0.28)' : 'rgba(38,38,38,0.26)';
        bCtx.beginPath();
        bCtx.arc(px, py, r, 0, Math.PI * 2);
        bCtx.fill();
      }

      const map = new THREE.CanvasTexture(cCanvas);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(3, 3);

      const bumpMap = new THREE.CanvasTexture(bCanvas);
      bumpMap.wrapS = THREE.RepeatWrapping;
      bumpMap.wrapT = THREE.RepeatWrapping;
      bumpMap.repeat.set(3, 3);
      return { map, bumpMap };
    };

    const boucleTex = createBoucleTextures(4183);
    const makeCloudFabricMat = (color, emissive, sheenColor, emissiveIntensity = 0.21, repeat = 3) => {
      const map = boucleTex.map.clone();
      map.needsUpdate = true;
      map.repeat.set(repeat, repeat);
      const bump = boucleTex.bumpMap.clone();
      bump.needsUpdate = true;
      bump.repeat.set(repeat, repeat);
      return new THREE.MeshPhysicalMaterial({
        map,
        bumpMap: bump,
        bumpScale: 0.011,
        color,
        emissive,
        emissiveIntensity,
        roughness: 0.93,
        metalness: 0.0,
        sheen: 0.72,
        sheenRoughness: 0.84,
        sheenColor
      });
    };

    // Giữ đúng bảng màu ấm cũ: khung nâu caramel ấm, đệm kem be ấm, gối tông ấm
    const cloudCaramelMat = makeCloudFabricMat('#6e3a28', '#7a4b2e', '#c6936c', 0.22, 3.5);
    const cloudCaramelPipingMat = makeCloudFabricMat('#5a2d1e', '#633b23', '#b37e58', 0.20, 2.0);
    const cloudCreamMat = makeCloudFabricMat('#d3ba9b', '#967250', '#f3e2ca', 0.23, 3.2);
    const cloudCreamPipingMat = makeCloudFabricMat('#bfa382', '#826142', '#e4cfb4', 0.21, 2.0);
    const cloudMilkMat = makeCloudFabricMat('#cbb192', '#8e6b4a', '#eedbc2', 0.23, 2.8);
    const pillowMustardMat = makeCloudFabricMat('#bc8b3e', '#825b27', '#e6be78', 0.21, 2.4);
    const pillowCaramelMat = makeCloudFabricMat('#8c4730', '#6d3522', '#ca8064', 0.21, 2.4);
    const pillowWarmBeigeMat = makeCloudFabricMat('#c4a480', '#846444', '#e8d0b2', 0.21, 2.4);

    // Helper dựng khối đệm/tay vịn/tựa lưng phồng tròn kiểu Cloud Sofa có hỗ trợ biến dạng vết lõm + nếp nhăn vải
    const createCloudCushionGeometry = (w, h, d, {
      segX = 24,
      segY = 12,
      segZ = 18,
      puffY = 0.045,
      puffSide = 0.028,
      cornerSoft = 0.26,
      innerSeamSide = 0,
      indentFn = null
    } = {}) => {
      const geo = new THREE.BoxGeometry(w, h, d, segX, segY, segZ);
      const pos = geo.attributes.position;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const hd = d * 0.5;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        const nx = x / hw;
        const ny = y / hh;
        const nz = z / hd;

        // Phẳng hóa gọn cạnh tiếp giáp giữa 2 đệm (0 gờ hở, 0 rãnh đen) trong khi giữ bo mềm 3 mặt còn lại
        const seamBlend = innerSeamSide !== 0
          ? THREE.MathUtils.smoothstep(nx * innerSeamSide, 0.35, 0.98)
          : 0;
        const effCornerSoft = THREE.MathUtils.lerp(cornerSoft, 0.04, seamBlend);

        // Bo tròn mềm cả 12 cạnh & 8 góc (superellipsoid blend êm ái)
        const r2 = nx * nx + ny * ny + nz * nz;
        if (r2 > 1.0) {
          const factor = THREE.MathUtils.lerp(1.0, 1.0 / Math.sqrt(r2), effCornerSoft);
          x *= factor;
          y *= factor;
          z *= factor;
        }
        // Phồng vòm pillow-top tự nhiên ở giữa mặt trên và hơi bầu các mặt bên (tắt phồng trên mặt tiếp giáp giữa)
        const domeXZ = Math.max(0, (1 - nx * nx) * (1 - nz * nz));
        if (ny > 0) {
          y += Math.pow(domeXZ, 0.75) * puffY * ny;
        } else {
          y += Math.pow(domeXZ, 0.9) * puffY * 0.25 * ny;
        }
        const sideDome = Math.max(0, (1 - ny * ny));
        x += Math.sign(x) * sideDome * (1 - nz * nz * 0.55) * puffSide * (1.0 - seamBlend);
        z += Math.sign(z) * sideDome * (1 - nx * nx * 0.55) * puffSide;

        // Khóa sát mặt trong về đúng mặt phẳng tiếp giáp x = ±hw
        if (innerSeamSide !== 0 && nx * innerSeamSide > 0.995) {
          x = innerSeamSide * hw;
        }

        if (indentFn) {
          const delta = indentFn(x, y, z, nx, ny, nz);
          if (delta) {
            x += delta.dx || 0;
            y += delta.dy || 0;
            z += delta.dz || 0;
          }
        }
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return geo;
    };

    // Helper dựng sợi viền may nổi (piping / welt cord) bám KHÍT mép bo tròn superellipse của đệm & tay vịn (không bao giờ hở góc)
    const addFittedPipingLoop = (parent, center, w, h, d, {
      cornerSoft = 0.30,
      puffY = 0.045,
      puffSide = 0.028,
      yRatio = 0.86,
      inset = 0.94,
      radius = 0.010,
      material,
      samples = 44
    }) => {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const hd = d * 0.5;
      const pts = [];
      for (let i = 0; i < samples; i++) {
        const ang = (i / samples) * Math.PI * 2;
        const c = Math.cos(ang);
        const s = Math.sin(ang);
        // Superellipse exponent ~0.35 tạo hình chữ nhật bo góc mượt khớp biên đệm cloud sofa
        const nx = Math.sign(c) * Math.pow(Math.abs(c), 0.38) * inset;
        const nz = Math.sign(s) * Math.pow(Math.abs(s), 0.38) * inset;
        const ny = yRatio;
        let x = nx * hw;
        let y = ny * hh;
        let z = nz * hd;
        const r2 = nx * nx + ny * ny + nz * nz;
        if (r2 > 1.0) {
          const f = THREE.MathUtils.lerp(1.0, 1.0 / Math.sqrt(r2), cornerSoft);
          x *= f; y *= f; z *= f;
        }
        const domeXZ = Math.max(0, (1 - nx * nx) * (1 - nz * nz));
        y += Math.pow(domeXZ, 0.75) * puffY * ny;
        const sideDome = Math.max(0, 1 - ny * ny);
        x += Math.sign(x) * sideDome * (1 - nz * nz * 0.55) * puffSide * 0.7;
        z += Math.sign(z) * sideDome * (1 - nx * nx * 0.55) * puffSide * 0.7;
        pts.push(new THREE.Vector3(center[0] + x, center[1] + y, center[2] + z));
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, samples, radius, 8, true), material);
      parent.add(mesh);
      return mesh;
    };

    // Helper dựng gối tựa phồng mềm chuẩn gối ôm (bụng phồng cos*cos, 4 góc bo mềm bóp nhẹ, không còn khối hộp/nêm sắc cạnh)
    const createPlushPillow = (w, h, d, material) => {
      const geo = new THREE.BoxGeometry(w, h, d, 24, 24, 10);
      const pos = geo.attributes.position;
      const hw = w * 0.5;
      const hh = h * 0.5;
      const hd = d * 0.5;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        const nx = THREE.MathUtils.clamp(x / hw, -1, 1);
        const ny = THREE.MathUtils.clamp(y / hh, -1, 1);
        const nz = THREE.MathUtils.clamp(z / hd, -1, 1);

        // Bụng phồng căng tự nhiên ở tâm theo cos(u*pi/2)*cos(v*pi/2), mỏng dần êm về 4 đường may biên
        const cosX = Math.cos(nx * Math.PI * 0.5);
        const cosY = Math.cos(ny * Math.PI * 0.5);
        const belly = Math.max(0, cosX * cosY);
        const seamTaper = 0.16 + 0.84 * Math.pow(belly, 0.52);
        z = z * seamTaper + Math.sign(nz || 1) * belly * (d * 0.30);

        // Bóp mềm 4 góc nhọn vào trong + bo tròn đường viền gối (soft pinch, hết hẳn góc hộp sắc)
        const cornerFactor = nx * nx * ny * ny;
        const roundPull = 1.0 - 0.15 * cornerFactor;
        const edgeRound = 1.0 - 0.04 * (1.0 - Math.sqrt(Math.max(0, 1 - nz * nz)));
        x *= roundPull * edgeRound;
        y *= roundPull * edgeRound;

        // Nếp nhăn vải cực nhẹ gần 4 góc tạo độ bắt sáng tự nhiên
        const crease = Math.sin(nx * ny * 18.0) * 0.0028 * cornerFactor * (1 - Math.abs(nz) * 0.3);
        z += Math.sign(nz || 1) * crease;

        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, material);
    };

    // --- 1. SOFA ĐÔI 2 ĐỆM CLOUD SOFA (giữ cố định đầu phải world x = -2.72 sát ghế đơn, cắt gọn ~1 đệm bên trái) ---
    const sofa = new THREE.Group();
    sofa.position.set(-0.79, 0, 11.10);
    cabinRoom.add(sofa);
    addContactShadow(cabinRoom, -0.79, 11.10, 4.35, 2.15);

    // Khung đáy gỗ + bệ đệm phồng liền mạch
    addBox(sofa, [3.76, 0.22, 1.48], wood, [0, 0.27, 0.02]);
    const sofaBase = new THREE.Mesh(
      createCloudCushionGeometry(3.66, 0.34, 1.38, { segX: 20, segY: 8, segZ: 12, puffY: 0.015, puffSide: 0.022, cornerSoft: 0.22 }),
      cloudCaramelMat
    );
    sofaBase.position.set(0, 0.52, -0.04);
    sofa.add(sofaBase);

    // Tọa độ 2 nhân vật chibi trên sofa đôi 2 đệm (Nam ở -0.44 bên phải màn hình, Nữ ở +0.18 bên trái màn hình)
    const maleSitLocalX = -0.44;
    const femaleSitLocalX = 0.18;

    // Tựa lưng cloud sofa phồng tròn + vết lún cong mềm phía sau lưng 2 nhân vật
    const backrestGeo = createCloudCushionGeometry(3.42, 1.16, 0.48, {
      segX: 32,
      segY: 16,
      segZ: 10,
      puffY: 0.045,
      puffSide: 0.036,
      cornerSoft: 0.28,
      indentFn: (x, y, z, nx, ny, nz) => {
        if (nz >= 0) return null; // chỉ lún mặt trước tựa lưng (-Z hướng vào phòng)
        const frontWeight = Math.min(1, -nz);
        const yFocus = Math.exp(-Math.pow((y + 0.04) / 0.36, 2));
        const gMale = Math.exp(-Math.pow((x - maleSitLocalX) / 0.30, 2));
        const gFemale = Math.exp(-Math.pow((x - femaleSitLocalX) / 0.28, 2));
        const indent = (gMale * 0.056 + gFemale * 0.052) * yFocus * frontWeight;
        const wrinkle = Math.sin((x - maleSitLocalX) * 26) * 0.003 * gMale * yFocus * frontWeight
          + Math.sin((x - femaleSitLocalX) * 26) * 0.003 * gFemale * yFocus * frontWeight;
        return { dz: indent + wrinkle };
      }
    });
    const backrest = new THREE.Mesh(backrestGeo, cloudCaramelMat);
    backrest.position.set(0, 1.25, 0.56);
    backrest.rotation.x = -0.11;
    sofa.add(backrest);

    // 2 tay vịn phồng tròn mập mạp + đường viền may nổi piping
    const rightArmrest = new THREE.Mesh(
      createCloudCushionGeometry(0.48, 0.88, 1.50, { segX: 14, segY: 14, segZ: 18, puffY: 0.042, puffSide: 0.032, cornerSoft: 0.30 }),
      cloudCaramelMat
    );
    rightArmrest.position.set(-1.68, 0.78, 0.02);
    sofa.add(rightArmrest);

    const leftArmrest = new THREE.Mesh(
      createCloudCushionGeometry(0.48, 0.88, 1.50, { segX: 14, segY: 14, segZ: 18, puffY: 0.042, puffSide: 0.032, cornerSoft: 0.30 }),
      cloudCaramelMat
    );
    leftArmrest.position.set(1.68, 0.78, 0.02);
    sofa.add(leftArmrest);

    for (const armX of [-1.68, 1.68]) {
      addFittedPipingLoop(sofa, [armX, 0.78, 0.02], 0.48, 0.88, 1.50, {
        cornerSoft: 0.30,
        puffY: 0.042,
        puffSide: 0.032,
        yRatio: 0.88,
        inset: 0.90,
        radius: 0.010,
        material: cloudCaramelPipingMat,
        samples: 40
      });
    }

    // 4 chân gỗ tiện chạm khít mặt sàn (y = 0)
    for (const x of [-1.46, 1.46]) {
      for (const z of [-0.49, 0.49]) {
        const leg = addCylinder(sofa, 0.072, 0.10, 0.26, wood, [x, 0.13, z], 10);
        leg.rotation.x = z < 0 ? -0.09 : 0.09;
        leg.rotation.z = x < 0 ? -0.09 : 0.09;
      }
    }

    // 2 đệm ngồi Cloud Sofa rộng rãi (khe chia ở x = 0) + vết lõm lòng chảo êm ái dưới mông/đùi & nếp nhăn vải nhẹ
    const makeSeatIndentFn = (cushionCenterX) => (x, y, z, nx, ny, nz) => {
      if (ny <= -0.15) return null;
      const topWeight = THREE.MathUtils.smoothstep(ny, -0.15, 0.85);
      const worldLocalX = cushionCenterX + x;
      const zSeat = z + 0.19; // khớp chính xác với vị trí mông mới (seatSitZ = -0.34 trong hệ sofa, cushion tại z = -0.15)
      const dMale = Math.hypot((worldLocalX - maleSitLocalX) / 0.27, zSeat / 0.34);
      const dFemale = Math.hypot((worldLocalX - femaleSitLocalX) / 0.25, zSeat / 0.32);
      const basinMale = Math.exp(-dMale * dMale * 1.35);
      const basinFemale = Math.exp(-dFemale * dFemale * 1.35);
      // Vết lõm chính + vòng phồng tràn cực nhẹ ở rìa (mút lông vũ đàn hồi)
      const rimMale = Math.exp(-Math.pow((dMale - 1.18) / 0.36, 2)) * 0.012;
      const rimFemale = Math.exp(-Math.pow((dFemale - 1.18) / 0.36, 2)) * 0.011;
      const sink = (basinMale * 0.068 + basinFemale * 0.064);
      // Nếp nhăn vải mịn tỏa quanh vùng lõm
      const angM = Math.atan2(zSeat - 0.08, worldLocalX - maleSitLocalX);
      const angF = Math.atan2(zSeat - 0.06, worldLocalX - femaleSitLocalX);
      const wrinkle = (Math.sin(angM * 7) * 0.0032 * Math.exp(-Math.pow((dMale - 0.82) / 0.38, 2))
        + Math.sin(angF * 7) * 0.0030 * Math.exp(-Math.pow((dFemale - 0.82) / 0.38, 2)));
      // Hội tụ mượt dy -> 0 dọc toàn bộ đường tiếp giáp x = 0 (tuyệt đối 0 gờ chênh cao độ Y giữa 2 đệm)
      const seamFade = THREE.MathUtils.smoothstep(Math.abs(worldLocalX), 0.02, 0.16);
      const centerSeam = -0.006 * Math.exp(-Math.pow(worldLocalX / 0.024, 2));
      return { dy: ((-sink + rimMale + rimFemale + wrinkle) * seamFade + centerSeam) * topWeight };
    };

    let rightSeatCushion = null;
    let leftSeatCushion = null;
    for (const cx of [-0.725, 0.725]) {
      const innerSeamSide = cx < 0 ? 1 : -1;
      const cGeo = createCloudCushionGeometry(1.45, 0.40, 1.22, {
        segX: 28,
        segY: 12,
        segZ: 22,
        puffY: 0.052,
        puffSide: 0.030,
        cornerSoft: 0.30,
        innerSeamSide,
        indentFn: makeSeatIndentFn(cx)
      });
      const cMesh = new THREE.Mesh(cGeo, cloudCreamMat);
      cMesh.position.set(cx, 0.78, -0.15);
      cMesh.rotation.set(0, 0, 0);
      sofa.add(cMesh);
      if (cx < 0) rightSeatCushion = cMesh;
      else leftSeatCushion = cMesh;

      // Viền may nổi (piping) bám khít mép bo tròn trên/trước của từng đệm ngồi
      addFittedPipingLoop(sofa, [cx, 0.78, -0.15], 1.45, 0.40, 1.22, {
        cornerSoft: 0.30,
        puffY: 0.052,
        puffSide: 0.030,
        yRatio: 0.84,
        inset: 0.94,
        radius: 0.010,
        material: cloudCreamPipingMat,
        samples: 48
      });
    }

    // Đo chính xác biên thực tế (Box3 cục bộ trong sofa) cho tay vịn trái/phải, tựa lưng và 2 đệm ngồi
    sofa.updateMatrixWorld(true);
    const invSofaMat = sofa.matrixWorld.clone().invert();
    const getSofaLocalBox = (obj) => {
      obj.updateMatrixWorld(true);
      return new THREE.Box3().setFromObject(obj).applyMatrix4(invSofaMat);
    };
    const leftArmBox = getSofaLocalBox(leftArmrest);
    const rightArmBox = getSofaLocalBox(rightArmrest);
    const leftCushionBox = getSofaLocalBox(leftSeatCushion);
    const rightCushionBox = getSofaLocalBox(rightSeatCushion);
    const backrestBox = getSofaLocalBox(backrest);

    // Helper đặt gối tựa bằng Box3 thực tế sau khi đã xoay YXZ:
    // +rotation.x ngả MÉP TRÊN LÙI về phía tựa lưng (+Z); rotation.y xoay chéo ôm gọn vào 2 góc tay vịn
    const placeSofaPillow = (pillow, targetX, rotX, rotY, rotZ, clampBounds) => {
      pillow.rotation.order = 'YXZ';
      pillow.rotation.set(rotX, rotY, rotZ);
      pillow.position.set(targetX, 1.18, 0.10);
      sofa.add(pillow);
      let box = getSofaLocalBox(pillow);
      // Căn đáy gối nằm khít êm trên mép sau mặt đệm kem (lún nhẹ tự nhiên, không lơ lửng)
      pillow.position.y += (clampBounds.seatTopY - 0.048) - box.min.y;
      box = getSofaLocalBox(pillow);
      // Căn lưng gối ngả ôm sát mặt trước tựa lưng (chừa khe an toàn, không đâm xuyên ra sau tựa lưng)
      pillow.position.z += (clampBounds.backFrontZ - 0.008) - box.max.z;
      box = getSofaLocalBox(pillow);
      // Ép khoảng hở an toàn với tay vịn trái/phải (ôm gọn góc ghế, tuyệt đối không bị tay vịn nuốt góc gối)
      if (clampBounds.minX !== undefined && box.min.x < clampBounds.minX) {
        pillow.position.x += clampBounds.minX - box.min.x;
      }
      if (clampBounds.maxX !== undefined && box.max.x > clampBounds.maxX) {
        pillow.position.x -= box.max.x - clampBounds.maxX;
      }
      return pillow;
    };

    // Gối vàng mù tạt (trái, +X): ngả ra sau ~17° (+0.30 rad), xoay chéo ~23° (+0.40 rad) ôm gọn góc sau-trái
    const leftCornerPillow = createPlushPillow(0.50, 0.45, 0.22, pillowMustardMat);
    placeSofaPillow(leftCornerPillow, 1.10, 0.30, 0.40, 0.03, {
      seatTopY: leftCushionBox.max.y,
      backFrontZ: backrestBox.min.z + 0.07,
      maxX: leftArmBox.min.x - 0.022
    });

    // Gối nâu đỏ (phải, -X): ngả ra sau ~17° (+0.30 rad), xoay chéo ~-23° (-0.40 rad) ôm gọn góc sau-phải, rõ dáng sau vai bạn nam
    const rightCornerPillow = createPlushPillow(0.48, 0.44, 0.22, pillowCaramelMat);
    placeSofaPillow(rightCornerPillow, -1.14, 0.30, -0.40, -0.03, {
      seatTopY: rightCushionBox.max.y,
      backFrontZ: backrestBox.min.z + 0.07,
      minX: rightArmBox.max.x + 0.022
    });

    ({ sofaCoupleAnim, coupleDynamicMats } = buildSofaCouple(ctx, {
      sofa,
      rightSeatCushion,
      backrest,
      rightArmrest,
      maleSitLocalX,
      femaleSitLocalX
    }));

    // --- 2. DỰNG LẠI CHIẾC CHĂN LEN ĐỎ ĐÔ #722F37 KHỐI VẢI DÀY THẬT (CLOSED SOLID SHELL, OFFSET DƯƠNG CỨNG >= +0.026, HẾT XUYÊN 100%) ---
    const blanketMat = new THREE.MeshPhysicalMaterial({
      map: boucleTex.map,
      bumpMap: boucleTex.bumpMap,
      bumpScale: 0.012,
      color: '#722F37',
      emissive: '#581622',
      emissiveIntensity: 0.26,
      roughness: 0.90,
      metalness: 0.0,
      sheen: 0.55,
      sheenRoughness: 0.85,
      sheenColor: '#ab4e5a'
    });

    // Đo đúng biên thực tế của tay vịn trái & đệm trái, ép khoảng hở cứng +0.028 ra ngoài mọi mặt (tuyệt đối không chọc thủng đỉnh tay vịn hay đệm kem)
    const armOutX = leftArmBox.max.x + 0.028;   // mặt ngoài tay vịn trái
    const armTopY = leftArmBox.max.y + 0.028;   // đỉnh tay vịn trái (+0.028 phía trên đỉnh cao nhất!)
    const armInX = leftArmBox.min.x - 0.026;    // mặt trong tay vịn trái
    const cushTopY = leftCushionBox.max.y + 0.026; // mặt trên đệm kem trái (+0.026 phía trên vòm đệm!)
    const armMidX = (leftArmBox.min.x + leftArmBox.max.x) * 0.5;

    // Đường cong mặt cắt ngang mượt liên tục (mép ngoài dừng cao ở y = 0.74 > mặt bàn trà 0.675 nên không bao giờ chạm bàn trà)
    const blanketCurve2D = new THREE.CatmullRomCurve3([
      new THREE.Vector3(armOutX + 0.008, 0.74, 0),       // mép rủ ngoài (cao hơn mặt bàn trà)
      new THREE.Vector3(armOutX + 0.004, 0.98, 0),       // sườn ngoài tay vịn
      new THREE.Vector3(armOutX - 0.012, armTopY - 0.035, 0), // bo vai ngoài tay vịn
      new THREE.Vector3(armMidX, armTopY + 0.008, 0),    // đỉnh vắt êm trên tay vịn
      new THREE.Vector3(armInX + 0.016, armTopY - 0.035, 0),  // bo vai trong tay vịn
      new THREE.Vector3(armInX - 0.004, cushTopY + 0.045, 0), // rủ xuống sườn trong tay vịn
      new THREE.Vector3(armInX - 0.075, cushTopY + 0.006, 0), // lượn êm sang mặt đệm kem
      new THREE.Vector3(1.12, cushTopY + 0.002, 0)       // mép trong thẳng phẳng gọn trên đệm kem (cách xa gối vàng & bạn nữ)
    ], false, 'centripetal', 0.45);

    const buildSolidThrowBlanket = (curve2D, zStart, zEnd, thickness = 0.030, segU = 30, segZ = 18) => {
      const pts2D = curve2D.getPoints(segU);
      const normals2D = [];
      for (let i = 0; i <= segU; i++) {
        const pPrev = pts2D[Math.max(0, i - 1)];
        const pNext = pts2D[Math.min(segU, i + 1)];
        const tx = pNext.x - pPrev.x;
        const ty = pNext.y - pPrev.y;
        // Pháp tuyến hướng RA NGOÀI tay vịn/lên trên đệm: (-ty, tx) với đường đi từ ngoài -> đỉnh -> vào trong
        let nx = ty;
        let ny = -tx;
        const len = Math.hypot(nx, ny) || 1;
        nx /= len;
        ny /= len;
        // Đảm bảo pháp tuyến ở đỉnh/đệm luôn hướng +Y và ở sườn ngoài luôn hướng +X
        if (i >= 2 && ny < 0) { nx = -nx; ny = -ny; }
        if (i < 2 && nx < 0) { nx = -nx; ny = -ny; }
        normals2D.push({ nx, ny });
      }

      const topGrid = [];
      const botGrid = [];
      for (let iu = 0; iu <= segU; iu++) {
        const tu = iu / segU;
        const base = pts2D[iu];
        const norm = normals2D[iu];
        const topRow = [];
        const botRow = [];
        // Bo tròn mỏng nhẹ ở 2 đầu mép vải (tu gần 0 và 1) cho viền gập phẳng gọn gàng
        const edgeRoundU = Math.sin(Math.min(1, Math.min(tu, 1 - tu) / 0.06) * Math.PI * 0.5);
        for (let iz = 0; iz <= segZ; iz++) {
          const tz = iz / segZ;
          const z = THREE.MathUtils.lerp(zStart, zEnd, tz);
          const edgeRoundZ = Math.sin(Math.min(1, Math.min(tz, 1 - tz) / 0.08) * Math.PI * 0.5);
          // 2-3 nếp vải dọc mềm CHỈ phồng lồi dương ra ngoài (0..+0.011), TUYỆT ĐỐI không đẩy âm vào tay vịn!
          const foldPos = (0.5 + 0.5 * Math.sin(tz * Math.PI * 4.5 + tu * 0.8)) * 0.010 * edgeRoundZ;
          const localThick = thickness * (0.35 + 0.65 * Math.min(edgeRoundU, edgeRoundZ));
          // Mặt trong (inner shell) giữ cứng >= 0 trên đường offset dương; mặt ngoài cộng thêm độ dày + nếp phồng dương
          const bx = base.x + norm.nx * (foldPos * 0.25);
          const by = base.y + norm.ny * (foldPos * 0.25);
          const tx = base.x + norm.nx * (localThick + foldPos);
          const ty = base.y + norm.ny * (localThick + foldPos);
          botRow.push([bx, by, z, tz * 2.0, tu * 3.0]);
          topRow.push([tx, ty, z, tz * 2.0, tu * 3.0]);
        }
        botGrid.push(botRow);
        topGrid.push(topRow);
      }

      const positions = [];
      const uvs = [];
      const indices = [];
      const pushVert = (v) => {
        const idx = positions.length / 3;
        positions.push(v[0], v[1], v[2]);
        uvs.push(v[3], v[4]);
        return idx;
      };
      const addQuad = (a, b, c, d) => {
        indices.push(a, b, d, b, c, d);
      };

      const topIdx = topGrid.map((row) => row.map(pushVert));
      const botIdx = botGrid.map((row) => row.map(pushVert));

      // Mặt ngoài (top) & mặt trong (bottom)
      for (let iu = 0; iu < segU; iu++) {
        for (let iz = 0; iz < segZ; iz++) {
          addQuad(topIdx[iu][iz], topIdx[iu + 1][iz], topIdx[iu + 1][iz + 1], topIdx[iu][iz + 1]);
          addQuad(botIdx[iu][iz], botIdx[iu][iz + 1], botIdx[iu + 1][iz + 1], botIdx[iu + 1][iz]);
        }
      }
      // Đóng kín 4 cạnh viền vải (solid closed shell)
      for (let iz = 0; iz < segZ; iz++) {
        addQuad(botIdx[0][iz], topIdx[0][iz], topIdx[0][iz + 1], botIdx[0][iz + 1]);
        addQuad(topIdx[segU][iz], botIdx[segU][iz], botIdx[segU][iz + 1], topIdx[segU][iz + 1]);
      }
      for (let iu = 0; iu < segU; iu++) {
        addQuad(topIdx[iu][0], botIdx[iu][0], botIdx[iu + 1][0], topIdx[iu + 1][0]);
        addQuad(botIdx[iu][segZ], topIdx[iu][segZ], topIdx[iu + 1][segZ], botIdx[iu + 1][segZ]);
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return new THREE.Mesh(geo, blanketMat);
    };

    // Vắt gọn nửa trước tay vịn trái (z ∈ [-0.56, +0.04]: tách sạch gối vàng phía sau & tách sạch góc bàn trà phía trước)
    sofa.add(buildSolidThrowBlanket(blanketCurve2D, -0.56, 0.04, 0.030, 32, 18));

    // --- 3. GHẾ ĐƠN CLOUD ARMCHAIR ĐỒNG BỘ HOÀN TOÀN VỚI SOFA ĐÔI ---
    const chair = new THREE.Group();
    chair.position.set(-3.75, 0, 10.10);
    chair.rotation.y = 0.32;
    cabinRoom.add(chair);
    addContactShadow(cabinRoom, -3.75, 10.10, 2.20, 1.95);
    addBox(chair, [1.74, 0.22, 1.42], wood, [0, 0.27, 0]);
    const chairBase = new THREE.Mesh(
      createCloudCushionGeometry(1.64, 0.32, 1.28, { segX: 16, segY: 8, segZ: 12, puffY: 0.015, puffSide: 0.022, cornerSoft: 0.24 }),
      cloudCaramelMat
    );
    chairBase.position.set(0, 0.52, -0.04);
    chair.add(chairBase);
    const chairBack = new THREE.Mesh(
      createCloudCushionGeometry(1.56, 1.10, 0.44, { segX: 18, segY: 14, segZ: 10, puffY: 0.042, puffSide: 0.032, cornerSoft: 0.30 }),
      cloudCaramelMat
    );
    chairBack.position.set(0, 1.20, 0.46);
    chairBack.rotation.x = -0.11;
    chair.add(chairBack);
    for (const ax of [-0.72, 0.72]) {
      const cArm = new THREE.Mesh(
        createCloudCushionGeometry(0.36, 0.78, 1.38, { segX: 12, segY: 12, segZ: 16, puffY: 0.036, puffSide: 0.028, cornerSoft: 0.30 }),
        cloudCaramelMat
      );
      cArm.position.set(ax, 0.73, -0.01);
      chair.add(cArm);
      addFittedPipingLoop(chair, [ax, 0.73, -0.01], 0.36, 0.78, 1.38, {
        cornerSoft: 0.30,
        puffY: 0.036,
        puffSide: 0.028,
        yRatio: 0.88,
        inset: 0.89,
        radius: 0.009,
        material: cloudCaramelPipingMat,
        samples: 36
      });
    }
    const chairSeatCushion = new THREE.Mesh(
      createCloudCushionGeometry(1.36, 0.38, 1.14, { segX: 18, segY: 10, segZ: 16, puffY: 0.046, puffSide: 0.026, cornerSoft: 0.30 }),
      cloudMilkMat
    );
    chairSeatCushion.position.set(0, 0.77, -0.12);
    chair.add(chairSeatCushion);
    addFittedPipingLoop(chair, [0, 0.77, -0.12], 1.36, 0.38, 1.14, {
      cornerSoft: 0.30,
      puffY: 0.046,
      puffSide: 0.026,
      yRatio: 0.84,
      inset: 0.93,
      radius: 0.009,
      material: cloudCreamPipingMat,
      samples: 44
    });

    const chairPillow = createPlushPillow(0.56, 0.46, 0.22, pillowWarmBeigeMat);
    chairPillow.rotation.order = 'YXZ';
    // +0.30 rad (+17.2°) ngả MÉP TRÊN LÙI về phía tựa lưng cao (+Z), xoay Y rất nhẹ (-0.08 rad) tự nhiên
    chairPillow.rotation.set(0.30, -0.08, -0.02);
    chairPillow.position.set(0.0, 1.16, 0.14);
    chair.add(chairPillow);
    // Đo thuần trong hệ cục bộ của chair (tránh bị phình AABB thế giới do chair.rotation.y = 0.32)
    chairSeatCushion.geometry.computeBoundingBox();
    chairBack.geometry.computeBoundingBox();
    const chairSeatTopLocalY = chairSeatCushion.position.y + chairSeatCushion.geometry.boundingBox.max.y;
    const chairBackFrontLocalZ = chairBack.position.z + chairBack.geometry.boundingBox.min.z; // ≈ +0.208
    chairPillow.updateMatrix();
    const getChairPillowLocalBox = () => {
      chairPillow.updateMatrix();
      const box = new THREE.Box3();
      const posAttr = chairPillow.geometry.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i++) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(chairPillow.matrix);
        box.expandByPoint(v);
      }
      return box;
    };
    let chairPilLocalBox = getChairPillowLocalBox();
    chairPillow.position.y += (chairSeatTopLocalY - 0.044) - chairPilLocalBox.min.y;
    chairPilLocalBox = getChairPillowLocalBox();
    // Lùi sát mặt trước tựa lưng màu nâu phía sau (+Z), ôm êm không xuyên ra mặt sau ghế
    chairPillow.position.z += (chairBackFrontLocalZ + 0.032) - chairPilLocalBox.max.z;
    for (const x of [-0.65, 0.65]) {
      for (const z of [-0.50, 0.50]) {
        const leg = addCylinder(chair, 0.065, 0.09, 0.26, wood, [x, 0.13, z], 10);
        leg.rotation.x = z < 0 ? -0.10 : 0.10;
        leg.rotation.z = x < 0 ? -0.10 : 0.10;
      }
    }
    albumChairRefs = { chair, seatCushion: chairSeatCushion, pillow: chairPillow };

    const addLamp = (x, z) => {
      const lamp = new THREE.Group();
      lamp.position.set(x, 0, z);
      cabinRoom.add(lamp);
      addCylinder(lamp, 0.32, 0.37, 0.12, wood, [0, 0.06, 0], 24);
      addCylinder(lamp, 0.04, 0.055, 2.10, cabinMaterials.iron, [0, 1.16, 0], 12);
      // Clone riêng material của cây đèn sàn cạnh sofa để Nút 2 tắt/bật không làm tối vật thể khác
      const shadeMat = cabinMaterials.shade.clone();
      const bulbMat = cabinMaterials.gold.clone();
      const glowSpriteMat = lampGlowSpriteMaterial.clone();
      const shade = new THREE.Mesh(lampShadeGeometry, shadeMat);
      shade.position.set(0, 2.48, 0);
      lamp.add(shade);
      addCylinder(lamp, 0.10, 0.10, 0.18, bulbMat, [0, 2.26, 0], 12);
      const bulbGlow = new THREE.Sprite(glowSpriteMat);
      bulbGlow.position.set(0, 2.38, 0.02);
      bulbGlow.scale.set(0.92, 0.92, 1);
      lamp.add(bulbGlow);
      addContactShadow(cabinRoom, x, z, 1.25, 1.25);
      const floorGlow = addWarmFloorGlow(cabinRoom, x, z, 1.8, 1.8);
      floorGlow.material = floorGlow.material.clone();
      const wallGlow = addWarmWallGlow(cabinRoom, [-9.66, 2.20, z], [1.9, 2.5], Math.PI / 2);
      wallGlow.material = wallGlow.material.clone();
      sofaLampRefs = {
        shadeMat,
        bulbMat,
        bulbGlow,
        glowSpriteMat,
        floorGlow,
        wallGlow,
        baseShadeColor: shadeMat.color.clone(),
        offShadeColor: new THREE.Color('#8e7f6b'),
        baseShadeEmissive: shadeMat.emissiveIntensity,
        baseBulbEmissive: bulbMat.emissiveIntensity,
        baseGlowOp: glowSpriteMat.opacity,
        baseFloorOp: floorGlow.material.opacity,
        baseWallOp: wallGlow.material.opacity
      };
      return lamp;
    };
    addLamp(-5.45, 9.40);

    const sideTable = new THREE.Group();
    sideTable.position.set(-5.05, 0, 10.50);
    sideTable.rotation.y = -0.08;
    cabinRoom.add(sideTable);
    addContactShadow(cabinRoom, -5.05, 10.50, 1.0, 1.0);
    addBox(sideTable, [0.72, 0.13, 0.66], woodEdge, [0, 0.66, 0]);
    for (const x of [-0.26, 0.26]) {
      for (const z of [-0.22, 0.22]) {
        const leg = addCylinder(sideTable, 0.045, 0.065, 0.62, wood, [x, 0.32, z], 10);
        leg.rotation.x = z < 0 ? -0.10 : 0.10;
        leg.rotation.z = x < 0 ? -0.10 : 0.10;
      }
    }

    // Kéo bàn trà sát lại bên cạnh ngoài chân bạn nữ (giữ nguyên góc xoay chéo -0.03 và mọi đồ trên bàn, tuyệt đối không che chân/bốt bạn nữ)
    const table = new THREE.Group();
    table.position.set(1.88, 0, 9.56);
    table.rotation.y = -0.03;
    cabinRoom.add(table);
    addContactShadow(cabinRoom, 1.88, 9.56, 3.35, 1.55);
    addWarmFloorGlow(cabinRoom, 1.88, 9.56, 2.2, 1.4);
    addWarmWallGlow(cabinRoom, [0, 2.15, 12.08], [7.6, 4.2], Math.PI);
    const tableTopSlab = addBox(table, [2.85, 0.13, 1.12], woodEdge, [0, 0.61, 0]);
    for (const x of [-1.14, 1.14]) {
      for (const z of [-0.40, 0.40]) {
        const leg = addCylinder(table, 0.062, 0.088, 0.56, wood, [x, 0.28, z], 10);
        leg.rotation.x = z < 0 ? -0.10 : 0.10;
        leg.rotation.z = x < 0 ? -0.10 : 0.10;
      }
    }
    addBox(table, [1.78, 0.065, 0.78], wood, [0, 0.22, 0]);
    tableTopSlab.geometry.computeBoundingBox();
    const topY = tableTopSlab.position.y + tableTopSlab.geometry.boundingBox.max.y;

    const saucerMat = new THREE.MeshStandardMaterial({ color: '#eee1c8', roughness: 0.54 });
    addCylinder(table, 0.145, 0.132, 0.022, saucerMat, [-0.56, topY + 0.011, -0.26], 24);
    const cocoaCupMat = new THREE.MeshStandardMaterial({ color: '#f0dfc3', roughness: 0.42 });
    const cup = addCylinder(table, 0.086, 0.072, 0.148, cocoaCupMat, [-0.56, topY + 0.092, -0.26], 20);
    cup.material = new THREE.MeshStandardMaterial({
      color: '#f0dfc3',
      roughness: 0.42,
      side: THREE.DoubleSide
    });
    const cocoaTop = addCylinder(
      table,
      0.074,
      0.074,
      0.008,
      new THREE.MeshStandardMaterial({ color: '#4b2517', roughness: 0.26 }),
      [-0.56, topY + 0.160, -0.26],
      20
    );
    cocoaTop.scale.set(1, 0.5, 1);
    const cupHandle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.017, 8, 18), cocoaCupMat);
    cupHandle.position.set(-0.46, topY + 0.102, -0.26);
    table.add(cupHandle);

    const steamGroup = new THREE.Group();
    steamGroup.position.set(-0.56, topY + 0.168, -0.26);
    steamGroup.userData.baseY = topY + 0.168;
    table.add(steamGroup);
    const steamMaterial = new THREE.MeshBasicMaterial({
      color: '#fff2de',
      transparent: true,
      opacity: 0.15,
      depthWrite: false
    });
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.036;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, 0, 0),
        new THREE.Vector3(x + 0.020, 0.075, 0),
        new THREE.Vector3(x - 0.016, 0.15, 0),
        new THREE.Vector3(x + 0.014, 0.22, 0)
      ]);
      steamGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.005, 5, false), steamMaterial));
    }
    steamMeshes.push(steamGroup);

    const bookSpines = ['#7a302c', '#224334', '#b69a70'];
    bookSpines.forEach((color, index) => {
      const bookMat = new THREE.MeshStandardMaterial({ color, roughness: 0.84 });
      addBox(table, [0.44, 0.054, 0.32], bookMat, [-0.58, topY + 0.036 + index * 0.058, 0.25], index % 2 ? -0.08 : 0.03);
    });

    const plate = addCylinder(table, 0.165, 0.165, 0.024, saucerMat, [0.06, topY + 0.012, -0.27], 24);
    plate.scale.set(1, 0.5, 0.82);
    const cookieMaterial = new THREE.MeshStandardMaterial({ color: '#bd7c3e', roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const angle = (i / 4) * Math.PI * 2;
      const cookie = addCylinder(
        table,
        0.048,
        0.048,
        0.020,
        cookieMaterial,
        [0.06 + Math.cos(angle) * 0.072, topY + 0.032, -0.27 + Math.sin(angle) * 0.062],
        12
      );
      cookie.rotation.y = angle;
    }

    const parchmentCanvas = document.createElement('canvas');
    parchmentCanvas.width = 512;
    parchmentCanvas.height = 192;
    const parchmentCtx = parchmentCanvas.getContext('2d');
    const paperGradient = parchmentCtx.createLinearGradient(0, 0, 512, 0);
    paperGradient.addColorStop(0, '#b88b55');
    paperGradient.addColorStop(0.12, '#e7d0a4');
    paperGradient.addColorStop(0.50, '#f2e0b7');
    paperGradient.addColorStop(0.88, '#e7d0a4');
    paperGradient.addColorStop(1, '#b88b55');
    parchmentCtx.fillStyle = paperGradient;
    parchmentCtx.fillRect(0, 0, 512, 192);
    const paperRand = createSeededRandom(2307);
    for (let i = 0; i < 1500; i++) {
      const alpha = paperRand() * 0.09;
      parchmentCtx.fillStyle = `rgba(106, 65, 30, ${alpha})`;
      parchmentCtx.fillRect(paperRand() * 512, paperRand() * 192, 1 + paperRand() * 2, 1);
    }
    parchmentCtx.fillStyle = 'rgba(79, 45, 24, 0.16)';
    parchmentCtx.font = '9px Georgia, serif';
    parchmentCtx.fillText('Buon Natale  ·  Merry Christmas', 338, 162);
    parchmentCtx.strokeStyle = 'rgba(255, 246, 216, 0.22)';
    parchmentCtx.lineWidth = 1;
    for (let row = 0; row < 4; row++) {
      const y = 112 + row * 9;
      let x = 170 + paperRand() * 18;
      parchmentCtx.beginPath();
      parchmentCtx.moveTo(x, y);
      for (let stroke = 0; stroke < 5; stroke++) {
        x += 10 + paperRand() * 22;
        parchmentCtx.lineTo(x, y + (paperRand() - 0.5) * 3);
      }
      parchmentCtx.stroke();
    }
    const parchmentTexture = new THREE.CanvasTexture(parchmentCanvas);
    parchmentTexture.colorSpace = THREE.SRGBColorSpace;
    scrollMaterial = new THREE.MeshStandardMaterial({
      map: parchmentTexture,
      color: '#fff1cf',
      emissive: '#4b2b13',
      emissiveIntensity: 0.018,
      roughness: 0.9,
      metalness: 0.0,
      side: THREE.DoubleSide
    });

    scrollGroup = new THREE.Group();
    scrollGroup.position.set(0.92, topY + 0.01, -0.04);
    scrollGroup.rotation.y = -0.24;
    table.add(scrollGroup);

    scrollContactShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.29, 28),
      new THREE.MeshBasicMaterial({
        color: '#21140d',
        transparent: true,
        opacity: 0.27,
        depthWrite: false
      })
    );
    scrollContactShadow.position.set(0.92, topY - 0.008, -0.04);
    scrollContactShadow.rotation.x = -Math.PI / 2;
    scrollContactShadow.scale.set(1, 0.30, 1);
    table.add(scrollContactShadow);

    const rollLength = 0.42;
    const rollRadius = 0.025;
    const innerRadius = 0.014;
    const rollShell = new THREE.Mesh(
      new THREE.CylinderGeometry(rollRadius, rollRadius, rollLength, 32, 1, true),
      scrollMaterial
    );
    rollShell.rotation.z = Math.PI / 2;
    scrollGroup.add(rollShell);

    const innerRoll = new THREE.Mesh(
      new THREE.CylinderGeometry(innerRadius, innerRadius, rollLength - 0.018, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: '#a97d4a', roughness: 0.94, side: THREE.DoubleSide })
    );
    innerRoll.rotation.z = Math.PI / 2;
    scrollGroup.add(innerRoll);

    const rollEdgeMaterial = new THREE.MeshStandardMaterial({
      color: '#dec391',
      roughness: 0.9,
      metalness: 0
    });
    for (const endX of [-rollLength * 0.48, rollLength * 0.48]) {
      for (const ringRadius of [0.020, 0.011]) {
        const paperRing = new THREE.Mesh(
          new THREE.TorusGeometry(ringRadius, ringRadius > 0.015 ? 0.003 : 0.002, 6, 20),
          rollEdgeMaterial
        );
        paperRing.position.x = endX;
        paperRing.rotation.y = Math.PI / 2;
        scrollGroup.add(paperRing);
      }
    }

    const ribbonMaterial = new THREE.MeshStandardMaterial({
      color: '#961922',
      roughness: 0.58,
      metalness: 0.02
    });
    const ribbonBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.027, 0.0032, 8, 24),
      ribbonMaterial
    );
    ribbonBand.rotation.y = Math.PI / 2;
    scrollGroup.add(ribbonBand);

    const ribbonTailMaterial = new THREE.MeshStandardMaterial({
      color: '#8f1721',
      roughness: 0.68,
      metalness: 0.01,
      side: THREE.DoubleSide
    });
    const ribbonTails = [
      [
        new THREE.Vector3(0, 0.016, 0),
        new THREE.Vector3(0.035, -0.006, 0.085),
        new THREE.Vector3(0.012, -0.023, 0.17),
        new THREE.Vector3(-0.02, -0.024, 0.23)
      ],
      [
        new THREE.Vector3(0, 0.016, 0),
        new THREE.Vector3(-0.035, -0.004, -0.075),
        new THREE.Vector3(-0.055, -0.022, -0.15),
        new THREE.Vector3(-0.025, -0.024, -0.21)
      ]
    ];
    for (const points of ribbonTails) {
      const tailCurve = new THREE.CatmullRomCurve3(points);
      scrollGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(tailCurve, 14, 0.0038, 6, false),
        ribbonTailMaterial
      ));
    }

    const waxMaterial = new THREE.MeshStandardMaterial({
      color: '#8e1820',
      roughness: 0.38,
      metalness: 0.02
    });
    const waxSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023, 0.026, 0.010, 20, 1),
      waxMaterial
    );
    waxSeal.position.set(0, 0.027, 0);
    waxSeal.rotation.x = Math.PI / 2;
    scrollGroup.add(waxSeal);
    const waxRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.018, 0.0024, 6, 20),
      waxMaterial
    );
    waxRim.position.set(0, 0.033, 0);
    scrollGroup.add(waxRim);
    const waxStamp = new THREE.Mesh(
      new THREE.CircleGeometry(0.006, 10),
      new THREE.MeshStandardMaterial({ color: '#bd5550', roughness: 0.38 })
    );
    waxStamp.position.set(0, 0.033, 0);
    scrollGroup.add(waxStamp);

    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const haloCtx = haloCanvas.getContext('2d');
    const haloGradient = haloCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
    haloGradient.addColorStop(0, 'rgba(255, 211, 117, 0.18)');
    haloGradient.addColorStop(0.42, 'rgba(255, 183, 77, 0.08)');
    haloGradient.addColorStop(1, 'rgba(255, 156, 42, 0)');
    haloCtx.fillStyle = haloGradient;
    haloCtx.fillRect(0, 0, 128, 128);
    const haloTexture = new THREE.CanvasTexture(haloCanvas);
    scrollGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.82, 0.50),
      new THREE.MeshBasicMaterial({
        map: haloTexture,
        color: '#ffd17c',
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    scrollGlow.position.set(0.92, topY + 0.02, -0.04);
    scrollGlow.rotation.x = -Math.PI / 2;
    table.add(scrollGlow);

    const sparklePositions = new Float32Array(3 * 3);
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const radius = 0.22 + (i % 2) * 0.045;
      const base = {
        x: 0.92 + Math.cos(angle) * radius,
        y: topY + 0.10 + (i % 2) * 0.035,
        z: -0.04 + Math.sin(angle) * radius * 0.58,
        phase: i * 1.71
      };
      scrollSparkleBase.push(base);
      sparklePositions[i * 3] = base.x;
      sparklePositions[i * 3 + 1] = base.y;
      sparklePositions[i * 3 + 2] = base.z;
    }
    const sparkleGeometry = new THREE.BufferGeometry();
    sparkleGeometry.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
    scrollSparkles = new THREE.Points(
      sparkleGeometry,
      new THREE.PointsMaterial({
        color: '#ffe2a0',
        size: 0.052,
        transparent: true,
        opacity: 0.66,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    table.add(scrollSparkles);

    addCylinder(table, 0.105, 0.13, 0.056, woodEdge, [0.22, topY + 0.028, 0.30], 18);
    addCylinder(table, 0.022, 0.028, 0.155, cabinMaterials.iron, [0.22, topY + 0.125, 0.30], 12);
    addCylinder(table, 0.036, 0.036, 0.065, cabinMaterials.gold, [0.22, topY + 0.20, 0.30], 12);
    const tableShade = new THREE.Mesh(lampShadeGeometry, cabinMaterials.shade);
    tableShade.position.set(0.22, topY + 0.32, 0.30);
    tableShade.scale.set(0.72, 0.56, 0.72);
    table.add(tableShade);
    const tableBulbGlow = new THREE.Sprite(lampGlowSpriteMaterial);
    tableBulbGlow.position.set(0.22, topY + 0.29, 0.30);
    tableBulbGlow.scale.set(0.50, 0.50, 1);
    table.add(tableBulbGlow);
    const tableLampShadow = new THREE.Mesh(contactShadowGeometry, contactShadowMaterial);
    tableLampShadow.position.set(0.22, topY + 0.004, 0.30);
    tableLampShadow.rotation.x = -Math.PI / 2;
    tableLampShadow.scale.set(0.38, 0.30, 1);
    table.add(tableLampShadow);
  }

  createRearSeatingAndTeaTable();

  const seatingRefs = {
    sofaLampRefs,
    sofaCoupleAnim,
    coupleDynamicMats,
    scrollGlow,
    scrollSparkles,
    scrollMaterial,
    scrollGroup,
    scrollContactShadow,
    albumChairRefs
  };
  Object.assign(ctx, seatingRefs);
  return seatingRefs;
}
