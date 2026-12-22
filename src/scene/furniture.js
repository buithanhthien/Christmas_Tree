import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { clamp, createSeededRandom } from '../utils/math.js';

export function buildLivingRoomFurniture(ctx) {
  const {
    renderer,
    SAFE_CABINET,
    SAFE_RING_REPEAT,
    SIDE_DOOR,
    safeState,
    ceilingLightOn,
    floorLampOn,
    getSafeRingOffset,
    cabinRoom,
    createBeveledBox,
    furnitureTextures,
    cabinMaterials,
    addContactShadow,
    addWarmWallGlow,
    addWarmFloorGlow
  } = ctx;

  let chandelierBulbMat = null;
  let wallSwitchRefs = null;
  let fireplaceLight = null;
  let firePlane = null;
  let fireplaceFlames = [];
  let fireplaceEmberMat = null;
  let fireplaceSparks = null;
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

  function createLivingRoomFurniture() {
    const addMesh = (parent, geometry, material, x, y, z, rotationY = 0) => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(x, y, z);
      mesh.rotation.y = rotationY;
      parent.add(mesh);
      return mesh;
    };
    const makeBox = (parent, size, material, position, rotationY = 0) => {
      return addMesh(
        parent,
        createBeveledBox(size[0], size[1], size[2]),
        material,
        position[0],
        position[1],
        position[2],
        rotationY
      );
    };

    const walnut = cabinMaterials.walnut;
    const walnutLight = cabinMaterials.walnutLight;
    const iron = cabinMaterials.iron;
    const creamFabric = cabinMaterials.oat;
    const redFabric = cabinMaterials.burgundy;
    const greenFabric = cabinMaterials.pine;
    const goldEmissive = cabinMaterials.gold;

    const stoneCanvas = document.createElement('canvas');
    stoneCanvas.width = 512;
    stoneCanvas.height = 512;
    const stoneCtx = stoneCanvas.getContext('2d');
    stoneCtx.fillStyle = '#33261d';
    stoneCtx.fillRect(0, 0, 512, 512);
    const stoneRand = createSeededRandom(4421);
    for (let row = 0; row < 9; row++) {
      const offset = row % 2 ? -54 : 0;
      for (let col = -1; col < 6; col++) {
        const x = col * 102 + offset;
        const y = row * 58;
        const shade = 62 + Math.floor(stoneRand() * 29);
        const stoneGradient = stoneCtx.createLinearGradient(x, y, x + 96, y + 50);
        stoneGradient.addColorStop(0, `rgb(${shade + 13}, ${shade + 3}, ${shade - 7})`);
        stoneGradient.addColorStop(0.52, `rgb(${shade}, ${shade - 7}, ${shade - 16})`);
        stoneGradient.addColorStop(1, `rgb(${shade - 18}, ${shade - 23}, ${shade - 29})`);
        stoneCtx.fillStyle = stoneGradient;
        stoneCtx.beginPath();
        stoneCtx.moveTo(x + 10, y + 3);
        stoneCtx.lineTo(x + 88, y + 1);
        stoneCtx.quadraticCurveTo(x + 96, y + 5, x + 94, y + 15);
        stoneCtx.lineTo(x + 90, y + 43);
        stoneCtx.quadraticCurveTo(x + 86, y + 51, x + 76, y + 50);
        stoneCtx.lineTo(x + 8, y + 47);
        stoneCtx.quadraticCurveTo(x, y + 44, x + 2, y + 34);
        stoneCtx.lineTo(x + 4, y + 11);
        stoneCtx.quadraticCurveTo(x + 4, y + 4, x + 10, y + 3);
        stoneCtx.closePath();
        stoneCtx.fill();
        stoneCtx.strokeStyle = 'rgba(18, 11, 7, 0.72)';
        stoneCtx.lineWidth = 4;
        stoneCtx.stroke();
        stoneCtx.strokeStyle = 'rgba(228, 190, 145, 0.15)';
        stoneCtx.lineWidth = 1.5;
        stoneCtx.beginPath();
        stoneCtx.moveTo(x + 14, y + 9);
        stoneCtx.quadraticCurveTo(x + 39, y + 13, x + 69, y + 8);
        stoneCtx.stroke();
      }
    }
    const stoneTexture = new THREE.CanvasTexture(stoneCanvas);
    stoneTexture.colorSpace = THREE.SRGBColorSpace;
    stoneTexture.wrapS = THREE.RepeatWrapping;
    stoneTexture.wrapT = THREE.RepeatWrapping;
    const stoneMaterial = cabinMaterials.stone;
    stoneMaterial.map = stoneTexture;
    stoneMaterial.roughness = 0.88;
    stoneMaterial.metalness = 0;
    stoneMaterial.needsUpdate = true;

    const fireplace = new THREE.Group();
    fireplace.position.set(-9.08, 0, 2.45);
    cabinRoom.add(fireplace);
    addContactShadow(cabinRoom, -8.92, 2.45, 2.1, 4.1);
    addWarmFloorGlow(cabinRoom, -8.28, 2.45, 2.1, 2.3);

    // Hệ tọa độ chuẩn của cụm lò sưởi (mặt tường trái tại wallLocalX = -0.72, mặt trước hướng +X vào phòng)
    // Khi nhìn thẳng vào lò: bên TRÁI là +Z (về phía két sắt), bên PHẢI là -Z (về phía cửa sổ vòm)
    const wallLocalX = -CONFIG.livingRoom.width / 2 - fireplace.position.x;
    const fpBackX = wallLocalX + 0.015;
    const fpFrontX = 0.44;
    const fpDepth = +(fpFrontX - fpBackX).toFixed(3); // 1.145
    const fpWidth = 2.96;
    const boxW = 1.44;                                // Hốc lò rộng 1.44 (z = -0.72 -> +0.72)
    const pierW = (fpWidth - boxW) * 0.5;             // Mỗi trụ gạch rộng 0.76
    const hearthH = 0.14;
    const hearthTopY = hearthH + 0.004;               // 0.144 (đáy tại 0.004 tránh Z-fighting sàn)
    const lintelBottomY = 1.42;                       // Miệng hốc cao 1.276
    const bodyTopY = 2.02;
    const mantelH = 0.18;
    const mantelTopY = bodyTopY + mantelH;            // 2.20
    const mantelFrontX = 0.62;                        // Mặt bệ nhô 0.18 trước mặt gạch chắn hơi nóng
    const boxBackX = -0.48;                           // Hốc lò sâu 0.92 tính từ mặt gạch trước

    // Đồng bộ tỷ lệ viên gạch (repeat/đơn vị thế giới) giữa toàn bộ thân lò và cột ống khói phía trên
    const stoneRepeatPerZ = 2 / 2.92;
    const stoneRepeatPerY = 1.5 / 2.325;
    const cloneStoneMat = (w, h, tintHex = '#f4f1ec', emissiveIntensity = 0.20) => {
      const tex = stoneTexture.clone();
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(Math.max(0.2, w * stoneRepeatPerZ), Math.max(0.2, h * stoneRepeatPerY));
      tex.needsUpdate = true;
      const mat = stoneMaterial.clone();
      mat.map = tex;
      mat.color.set(tintHex);
      mat.emissive.set('#2c1b10');
      mat.emissiveIntensity = emissiveIntensity;
      mat.roughness = 0.88;
      mat.metalness = 0;
      mat.needsUpdate = true;
      return mat;
    };
    const addStoneBlock = (dx, dy, dz, cx, cy, cz, tint = '#f4f1ec') => {
      const frontM = cloneStoneMat(dz, dy, tint);
      const sideM = cloneStoneMat(dx, dy, '#e6e2dc');
      const capM = cloneStoneMat(dz, dx, '#d8d3cc');
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(dx, dy, dz),
        [frontM, frontM, capM, capM, sideM, sideM]
      );
      mesh.position.set(cx, cy, cz);
      fireplace.add(mesh);
      return mesh;
    };

    // 1) Bệ sàn đá nhô ra (hearth) chạm khít floorY = 0
    const hearthMat = new THREE.MeshStandardMaterial({
      color: '#3f3b38',
      emissive: '#17120e',
      emissiveIntensity: 0.14,
      roughness: 0.86,
      metalness: 0.04
    });
    const hearthFrontX = 0.92;
    const hearthDepth = hearthFrontX - fpBackX;
    const hearthWidth = 3.46;
    const hearthBase = new THREE.Mesh(
      new THREE.BoxGeometry(hearthDepth, hearthH - 0.03, hearthWidth - 0.06),
      hearthMat
    );
    hearthBase.position.set(fpBackX + hearthDepth * 0.5, 0.004 + (hearthH - 0.03) * 0.5, 0);
    fireplace.add(hearthBase);
    const hearthCap = new THREE.Mesh(
      createBeveledBox(hearthDepth + 0.04, 0.04, hearthWidth, 0.012),
      hearthMat
    );
    hearthCap.position.set(fpBackX + (hearthDepth + 0.04) * 0.5, hearthTopY - 0.02, 0);
    fireplace.add(hearthCap);

    // 2) Thân lò chữ U thực thụ: 2 trụ gạch đặc hai bên + dầm gạch trên miệng hốc
    const pierH = bodyTopY - hearthTopY;
    addStoneBlock(fpDepth, pierH, pierW, fpBackX + fpDepth * 0.5, hearthTopY + pierH * 0.5, boxW * 0.5 + pierW * 0.5);
    addStoneBlock(fpDepth, pierH, pierW, fpBackX + fpDepth * 0.5, hearthTopY + pierH * 0.5, -(boxW * 0.5 + pierW * 0.5));
    const headerH = bodyTopY - lintelBottomY;
    addStoneBlock(fpDepth, headerH, boxW, fpBackX + fpDepth * 0.5, lintelBottomY + headerH * 0.5, 0);

    // Hốc lò lõm sâu bên trong ốp gạch xám đen ám khói (vách sau, 2 vách hông trong, trần hốc, sàn hốc)
    const sootCanvas = document.createElement('canvas');
    sootCanvas.width = 256;
    sootCanvas.height = 256;
    const sootCtx = sootCanvas.getContext('2d');
    sootCtx.drawImage(stoneCanvas, 0, 0, 256, 256);
    const sootGrad = sootCtx.createLinearGradient(0, 0, 0, 256);
    sootGrad.addColorStop(0, 'rgba(10, 8, 7, 0.88)');
    sootGrad.addColorStop(0.55, 'rgba(18, 13, 10, 0.78)');
    sootGrad.addColorStop(1, 'rgba(26, 17, 12, 0.68)');
    sootCtx.fillStyle = sootGrad;
    sootCtx.fillRect(0, 0, 256, 256);
    const sootTex = new THREE.CanvasTexture(sootCanvas);
    sootTex.colorSpace = THREE.SRGBColorSpace;
    sootTex.wrapS = THREE.RepeatWrapping;
    sootTex.wrapT = THREE.RepeatWrapping;
    sootTex.repeat.set(1.2, 1.0);
    const fireboxMat = new THREE.MeshStandardMaterial({
      map: sootTex,
      color: '#524844',
      emissive: '#220e05',
      emissiveIntensity: 0.16,
      roughness: 0.95,
      metalness: 0
    });
    const boxH = lintelBottomY - hearthTopY;
    const boxDepth = fpFrontX - boxBackX;
    const fireboxBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, boxH + 0.04, boxW + 0.04), fireboxMat);
    fireboxBack.position.set(boxBackX - 0.09, hearthTopY + boxH * 0.5, 0);
    fireplace.add(fireboxBack);
    for (const s of [-1, 1]) {
      const innerSide = new THREE.Mesh(new THREE.PlaneGeometry(boxDepth, boxH), fireboxMat);
      innerSide.position.set(boxBackX + boxDepth * 0.5, hearthTopY + boxH * 0.5, s * (boxW * 0.5 - 0.004));
      innerSide.rotation.y = s > 0 ? Math.PI : 0;
      fireplace.add(innerSide);
    }
    const fireboxCeil = new THREE.Mesh(new THREE.PlaneGeometry(boxDepth, boxW), fireboxMat);
    fireboxCeil.position.set(boxBackX + boxDepth * 0.5, lintelBottomY - 0.004, 0);
    fireboxCeil.rotation.x = Math.PI / 2;
    fireplace.add(fireboxCeil);

    // Thanh sắt rèn đen viền dầm miệng hốc
    const wroughtIronMat = new THREE.MeshStandardMaterial({
      color: '#201e1d',
      emissive: '#0c0907',
      emissiveIntensity: 0.08,
      roughness: 0.72,
      metalness: 0.65
    });
    const antiqueBrassFpMat = new THREE.MeshStandardMaterial({
      color: '#9a7b49',
      emissive: '#261a0a',
      emissiveIntensity: 0.14,
      roughness: 0.44,
      metalness: 0.74
    });
    const lintelBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, boxW + 0.08), wroughtIronMat);
    lintelBar.position.set(fpFrontX + 0.01, lintelBottomY + 0.015, 0);
    fireplace.add(lintelBar);

    // 3) Mặt bệ lò trên (mantel shelf) thoáng sạch không nến, tiếp giáp khít cột ống khói
    const mantelDepth = mantelFrontX - fpBackX;
    const mantelCorbel = new THREE.Mesh(new THREE.BoxGeometry(mantelDepth - 0.08, 0.06, 3.16), walnut);
    mantelCorbel.position.set(fpBackX + (mantelDepth - 0.08) * 0.5, bodyTopY + 0.01, 0);
    fireplace.add(mantelCorbel);
    const mantelSlab = new THREE.Mesh(createBeveledBox(mantelDepth, mantelH, 3.32, 0.018), walnutLight);
    mantelSlab.position.set(fpBackX + mantelDepth * 0.5, bodyTopY + mantelH * 0.5, 0);
    fireplace.add(mantelSlab);

    // 4) Cột ống khói (chimney breast) giữ nguyên dáng chuẩn, đồng bộ UV gạch & tiếp giáp khít mantelTopY
    const chimneyCeilingY = CONFIG.livingRoom.ceilingY;
    const chimneyWidth = +(fpWidth * 0.72).toFixed(3);
    const chimneyBackX = fpBackX;
    const chimneyFrontX = Math.min(0.10, mantelFrontX - 0.28);
    const chimneyDepth = +(chimneyFrontX - chimneyBackX).toFixed(3);
    const chimneyCenterX = (chimneyBackX + chimneyFrontX) * 0.5;
    const chimneyBottomY = mantelTopY - 0.01;
    const chimneyTopY = chimneyCeilingY + 0.01;
    const chimneyHeight = chimneyTopY - chimneyBottomY;

    const chimneyFrontMat = cloneStoneMat(chimneyWidth, chimneyHeight, '#f4f1ec', 0.22);
    const chimneySideMat = cloneStoneMat(chimneyDepth, chimneyHeight, '#e6e2dc', 0.20);
    const chimneyTrimMat = cloneStoneMat(chimneyWidth, 0.22, '#d8d3cc', 0.18);

    const chimneyBreast = new THREE.Mesh(
      new THREE.BoxGeometry(chimneyDepth, chimneyHeight, chimneyWidth),
      [chimneyFrontMat, chimneyFrontMat, chimneyTrimMat, chimneyTrimMat, chimneySideMat, chimneySideMat]
    );
    chimneyBreast.position.set(chimneyCenterX, chimneyBottomY + chimneyHeight * 0.5, 0);
    fireplace.add(chimneyBreast);

    const chimneyBaseH = 0.15;
    const chimneyBase = new THREE.Mesh(
      new THREE.BoxGeometry(chimneyDepth + 0.06, chimneyBaseH, chimneyWidth + 0.14),
      chimneyTrimMat
    );
    chimneyBase.position.set(chimneyBackX + (chimneyDepth + 0.06) * 0.5, chimneyBottomY + chimneyBaseH * 0.5, 0);
    fireplace.add(chimneyBase);

    const crownLowerH = 0.16;
    const crownUpperH = 0.14;
    const crownUpper = new THREE.Mesh(
      new THREE.BoxGeometry(chimneyDepth + 0.12, crownUpperH, chimneyWidth + 0.26),
      chimneyTrimMat
    );
    crownUpper.position.set(chimneyBackX + (chimneyDepth + 0.12) * 0.5, chimneyTopY - crownUpperH * 0.5, 0);
    fireplace.add(crownUpper);
    const crownLower = new THREE.Mesh(
      new THREE.BoxGeometry(chimneyDepth + 0.06, crownLowerH, chimneyWidth + 0.14),
      chimneyTrimMat
    );
    crownLower.position.set(chimneyBackX + (chimneyDepth + 0.06) * 0.5, chimneyTopY - crownUpperH - crownLowerH * 0.5, 0);
    fireplace.add(crownLower);

    // 5) Kiềng sắt kê củi (fire grate) bên trong hốc lò, 4 chân chạm sàn hốc
    const grateGroup = new THREE.Group();
    const grateCenterX = -0.05;
    const grateY = hearthTopY + 0.12;
    for (const gx of [-0.18, 0.18]) {
      for (const gz of [-0.36, 0.36]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.12, 0.032), wroughtIronMat);
        leg.position.set(grateCenterX + gx, hearthTopY + 0.06, gz);
        grateGroup.add(leg);
      }
    }
    for (const gz of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.026, 0.028), wroughtIronMat);
      rail.position.set(grateCenterX, grateY, gz);
      grateGroup.add(rail);
    }
    for (let i = -2; i <= 2; i++) {
      const barZ = i * 0.165;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.024), wroughtIronMat);
      bar.position.set(grateCenterX, grateY + 0.012, barZ);
      grateGroup.add(bar);
      const frontProng = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.11, 0.024), wroughtIronMat);
      frontProng.position.set(grateCenterX + 0.22, grateY + 0.06, barZ);
      frontProng.rotation.z = -0.22;
      grateGroup.add(frontProng);
    }
    fireplace.add(grateGroup);

    // 6) Lớp than hồng rực & tro xám đen dưới kiềng sắt
    const emberCanvas = document.createElement('canvas');
    emberCanvas.width = 256;
    emberCanvas.height = 256;
    const eCtx = emberCanvas.getContext('2d');
    eCtx.fillStyle = '#1b1614';
    eCtx.fillRect(0, 0, 256, 256);
    const eRng = createSeededRandom(3197);
    for (let i = 0; i < 65; i++) {
      const cx = 36 + eRng() * 184;
      const cy = 36 + eRng() * 184;
      const r = 8 + eRng() * 24;
      const g = eCtx.createRadialGradient(cx, cy, 1, cx, cy, r);
      g.addColorStop(0, 'rgba(255, 138, 42, 0.92)');
      g.addColorStop(0.45, 'rgba(196, 48, 12, 0.72)');
      g.addColorStop(1, 'rgba(24, 18, 16, 0)');
      eCtx.fillStyle = g;
      eCtx.beginPath();
      eCtx.arc(cx, cy, r, 0, Math.PI * 2);
      eCtx.fill();
    }
    const emberTex = new THREE.CanvasTexture(emberCanvas);
    emberTex.colorSpace = THREE.SRGBColorSpace;
    fireplaceEmberMat = new THREE.MeshStandardMaterial({
      map: emberTex,
      emissiveMap: emberTex,
      emissive: '#ff5c1a',
      emissiveIntensity: 0.78,
      roughness: 0.94,
      metalness: 0
    });
    const emberBed = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.07, 16), fireplaceEmberMat);
    emberBed.scale.set(0.68, 1, 1.05);
    emberBed.position.set(grateCenterX, hearthTopY + 0.032, 0);
    fireplace.add(emberBed);

    const coalGeo = new THREE.DodecahedronGeometry(0.048, 0);
    const coalInst = new THREE.InstancedMesh(coalGeo, fireplaceEmberMat, 14);
    const fpDummy = new THREE.Object3D();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + eRng() * 0.4;
      const rad = 0.06 + eRng() * 0.24;
      fpDummy.position.set(grateCenterX + Math.cos(a) * rad * 0.65, hearthTopY + 0.06 + eRng() * 0.035, Math.sin(a) * rad * 1.15);
      fpDummy.rotation.set(eRng() * 3, eRng() * 3, eRng() * 3);
      fpDummy.scale.set(0.75 + eRng() * 0.65, 0.55 + eRng() * 0.45, 0.75 + eRng() * 0.65);
      fpDummy.updateMatrix();
      coalInst.setMatrixAt(i, fpDummy.matrix);
    }
    coalInst.instanceMatrix.needsUpdate = true;
    fireplace.add(coalInst);

    // 7) 4 khúc củi cháy xém đặt gọn trên kiềng sắt (tuyệt đối nằm sâu trong hốc)
    const charredBarkMat = new THREE.MeshStandardMaterial({
      color: '#2b1b13',
      emissive: '#6e1e08',
      emissiveIntensity: 0.24,
      roughness: 0.95
    });
    const charredEndMat = new THREE.MeshStandardMaterial({
      color: '#6b4226',
      emissive: '#b83c10',
      emissiveIntensity: 0.34,
      roughness: 0.90
    });
    const logConfigs = [
      { r: 0.068, len: 0.74, pos: [grateCenterX - 0.04, grateY + 0.075, -0.04], rot: [Math.PI / 2, 0.06, 0.14] },
      { r: 0.062, len: 0.70, pos: [grateCenterX + 0.08, grateY + 0.072, 0.05], rot: [Math.PI / 2, -0.05, -0.18] },
      { r: 0.056, len: 0.64, pos: [grateCenterX + 0.01, grateY + 0.155, -0.06], rot: [Math.PI / 2 - 0.18, 0.12, 0.28] },
      { r: 0.052, len: 0.58, pos: [grateCenterX - 0.02, grateY + 0.175, 0.09], rot: [Math.PI / 2 + 0.16, -0.10, -0.24] }
    ];
    logConfigs.forEach((lc) => {
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(lc.r * 0.92, lc.r, lc.len, 10),
        [charredBarkMat, charredEndMat, charredEndMat]
      );
      log.position.set(...lc.pos);
      log.rotation.set(...lc.rot);
      fireplace.add(log);
    });

    // 8) 5 lưỡi lửa nhỏ gọn, dịu mắt (< nửa hốc lò, không lóa Bloom) + 12 tia lửa nhỏ trong hốc
    const flameCanvas = document.createElement('canvas');
    flameCanvas.width = 192;
    flameCanvas.height = 256;
    const flameCtx = flameCanvas.getContext('2d');
    const flameGlow = flameCtx.createRadialGradient(96, 190, 6, 96, 175, 92);
    flameGlow.addColorStop(0, 'rgba(255, 226, 138, 0.90)');
    flameGlow.addColorStop(0.40, 'rgba(246, 128, 36, 0.72)');
    flameGlow.addColorStop(0.75, 'rgba(198, 46, 14, 0.36)');
    flameGlow.addColorStop(1, 'rgba(110, 18, 5, 0)');
    flameCtx.fillStyle = flameGlow;
    flameCtx.fillRect(0, 0, 192, 256);
    const fGrad = flameCtx.createLinearGradient(0, 232, 0, 44);
    fGrad.addColorStop(0, 'rgba(255, 228, 146, 0.88)');
    fGrad.addColorStop(0.40, 'rgba(245, 136, 40, 0.72)');
    fGrad.addColorStop(0.80, 'rgba(205, 54, 16, 0.38)');
    fGrad.addColorStop(1, 'rgba(150, 28, 8, 0)');
    flameCtx.fillStyle = fGrad;
    flameCtx.beginPath();
    flameCtx.moveTo(46, 230);
    flameCtx.bezierCurveTo(34, 152, 72, 104, 96, 42);
    flameCtx.bezierCurveTo(122, 104, 158, 152, 146, 230);
    flameCtx.closePath();
    flameCtx.fill();
    const flameTexture = new THREE.CanvasTexture(flameCanvas);
    flameTexture.colorSpace = THREE.SRGBColorSpace;

    fireplaceFlames = [];
    const flameSpecs = [
      { x: grateCenterX + 0.02, y: grateY + 0.34, z: 0.00, w: 0.44, h: 0.56, ry: Math.PI / 2, phase: 0.0, op: 0.64 },
      { x: grateCenterX - 0.04, y: grateY + 0.30, z: -0.18, w: 0.34, h: 0.44, ry: Math.PI / 2 + 0.28, phase: 1.4, op: 0.56 },
      { x: grateCenterX + 0.03, y: grateY + 0.31, z: 0.17, w: 0.36, h: 0.46, ry: Math.PI / 2 - 0.25, phase: 2.8, op: 0.58 },
      { x: grateCenterX + 0.06, y: grateY + 0.27, z: -0.07, w: 0.30, h: 0.38, ry: Math.PI / 2 - 0.42, phase: 4.1, op: 0.50 },
      { x: grateCenterX - 0.02, y: grateY + 0.28, z: 0.09, w: 0.28, h: 0.36, ry: Math.PI / 2 + 0.46, phase: 5.2, op: 0.48 }
    ];
    flameSpecs.forEach((fs) => {
      const mat = new THREE.MeshBasicMaterial({
        map: flameTexture,
        transparent: true,
        opacity: fs.op,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(fs.w, fs.h), mat);
      mesh.position.set(fs.x, fs.y, fs.z);
      mesh.rotation.y = fs.ry;
      fireplace.add(mesh);
      fireplaceFlames.push({ mesh, baseY: fs.y, baseOp: fs.op, phase: fs.phase });
    });
    firePlane = fireplaceFlames[0].mesh;

    const sparkCount = 12;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkSeeds = [];
    for (let i = 0; i < sparkCount; i++) {
      sparkSeeds.push({
        x: grateCenterX + (eRng() - 0.5) * 0.28,
        z: (eRng() - 0.5) * 0.52,
        phase: eRng(),
        speed: 0.22 + eRng() * 0.20,
        sway: 0.03 + eRng() * 0.03
      });
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: '#ffaa44',
      size: 0.028,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
    fireplace.add(sparkPoints);
    fireplaceSparks = { points: sparkPoints, seeds: sparkSeeds, baseY: grateY + 0.14, maxRise: 0.88 };

    // Tái sử dụng duy nhất 1 PointLight lò sưởi sẵn có (KHÔNG thêm PointLight mới)
    fireplaceLight = new THREE.PointLight('#ff8c35', 0.98, 4.8, 2.0);
    fireplaceLight.position.set(-8.46, 0.84, 2.45);
    cabinRoom.add(fireplaceLight);

    // 9) Khung lưới chắn tàn lửa 3 cánh cổ điển đặt khít trên hearth trước miệng hốc
    const meshCanvas = document.createElement('canvas');
    meshCanvas.width = 128;
    meshCanvas.height = 128;
    const mCtx = meshCanvas.getContext('2d');
    mCtx.clearRect(0, 0, 128, 128);
    mCtx.strokeStyle = 'rgba(26, 22, 20, 0.62)';
    mCtx.lineWidth = 2;
    for (let i = 0; i <= 128; i += 8) {
      mCtx.beginPath(); mCtx.moveTo(i, 0); mCtx.lineTo(i, 128); mCtx.stroke();
      mCtx.beginPath(); mCtx.moveTo(0, i); mCtx.lineTo(128, i); mCtx.stroke();
    }
    const screenMeshTex = new THREE.CanvasTexture(meshCanvas);
    screenMeshTex.wrapS = THREE.RepeatWrapping;
    screenMeshTex.wrapT = THREE.RepeatWrapping;
    screenMeshTex.repeat.set(6, 6);
    const screenMeshMat = new THREE.MeshBasicMaterial({
      map: screenMeshTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    const screenH = 1.10;
    const screenCenterW = 1.12;
    const screenWingW = 0.34;
    const screenX = fpFrontX + 0.14; // 0.58 — đặt gọn trên mặt hearth (0.44 -> 0.92)
    const buildScreenPanel = (w) => {
      const p = new THREE.Group();
      const meshPlane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, screenH - 0.04), screenMeshMat);
      meshPlane.rotation.y = Math.PI / 2;
      meshPlane.position.y = screenH * 0.5;
      p.add(meshPlane);
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, w), antiqueBrassFpMat);
      topBar.position.y = screenH - 0.013;
      p.add(topBar);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, w), wroughtIronMat);
      botBar.position.y = 0.013;
      p.add(botBar);
      for (const sz of [-w * 0.5 + 0.011, w * 0.5 - 0.011]) {
        const stile = new THREE.Mesh(new THREE.BoxGeometry(0.022, screenH, 0.022), wroughtIronMat);
        stile.position.set(0, screenH * 0.5, sz);
        p.add(stile);
      }
      return p;
    };
    const screenGroup = new THREE.Group();
    screenGroup.position.set(screenX, hearthTopY, 0);
    screenGroup.add(buildScreenPanel(screenCenterW));
    for (const s of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(0, 0, s * screenCenterW * 0.5);
      wingPivot.rotation.y = s * 0.44;
      const wing = buildScreenPanel(screenWingW);
      wing.position.set(0, 0, s * screenWingW * 0.5);
      wingPivot.add(wing);
      screenGroup.add(wingPivot);
    }
    fireplace.add(screenGroup);

    // 10) Đúng 2 chiếc tất đôi treo an toàn tại 2 đầu ngoài mặt bệ (rủ dọc 2 trụ gạch đặc, cách xa miệng lửa)
    const stockingShape = new THREE.Shape();
    stockingShape.moveTo(-0.13, 0.24);
    stockingShape.lineTo(0.13, 0.24);
    stockingShape.lineTo(0.12, -0.06);
    stockingShape.quadraticCurveTo(0.16, -0.16, 0.27, -0.25);
    stockingShape.quadraticCurveTo(0.31, -0.34, 0.20, -0.40);
    stockingShape.lineTo(-0.11, -0.38);
    stockingShape.quadraticCurveTo(-0.17, -0.32, -0.14, -0.16);
    stockingShape.lineTo(-0.13, 0.24);
    stockingShape.closePath();
    const stockingGeometry = new THREE.ExtrudeGeometry(stockingShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.020,
      bevelThickness: 0.016
    });
    stockingGeometry.translate(0, 0, -0.024);

    const stockingBurgundyMat = new THREE.MeshStandardMaterial({
      map: furnitureTextures.textileTexture,
      color: '#7a252d',
      emissive: '#341114',
      emissiveIntensity: 0.20,
      roughness: 0.88,
      metalness: 0
    });
    const stockingCreamMat = new THREE.MeshStandardMaterial({
      map: furnitureTextures.textileTexture,
      color: '#d4be9e',
      emissive: '#3e2e1f',
      emissiveIntensity: 0.20,
      roughness: 0.90,
      metalness: 0
    });

    const stockingSpecs = [
      // Bên trái (+Z): đỏ đô trầm, cổ kem ấm — treo tại z = +1.22 (ngoài biên hốc lửa ±0.72)
      { z: 1.22, bodyMat: stockingBurgundyMat, cuffMat: stockingCreamMat, toeDir: -1 },
      // Bên phải (-Z): kem ấm, cổ đỏ đô trầm — treo tại z = -1.22
      { z: -1.22, bodyMat: stockingCreamMat, cuffMat: stockingBurgundyMat, toeDir: 1 }
    ];
    stockingSpecs.forEach((st) => {
      // Đế móc đồng thau đặt khít trên 2 góc ngoài mặt bệ mantel
      const holderBase = new THREE.Mesh(createBeveledBox(0.14, 0.036, 0.14, 0.008), antiqueBrassFpMat);
      holderBase.position.set(mantelFrontX - 0.08, mantelTopY + 0.018, st.z);
      fireplace.add(holderBase);
      const holderKnob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), antiqueBrassFpMat);
      holderKnob.position.set(mantelFrontX - 0.08, mantelTopY + 0.055, st.z);
      fireplace.add(holderKnob);
      const hookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mantelFrontX - 0.02, mantelTopY + 0.015, st.z),
        new THREE.Vector3(mantelFrontX + 0.032, mantelTopY + 0.005, st.z),
        new THREE.Vector3(mantelFrontX + 0.038, mantelTopY - 0.075, st.z),
        new THREE.Vector3(mantelFrontX + 0.015, mantelTopY - 0.095, st.z)
      ]);
      fireplace.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 12, 0.010, 6, false), antiqueBrassFpMat));

      // Quai treo bắt vào móc đồng & thân tất rủ sát mặt trụ gạch đặc (cách mặt gạch 0.06, không Z-fighting)
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.009, 6, 14), st.cuffMat);
      loop.position.set(mantelFrontX + 0.022, mantelTopY - 0.12, st.z);
      loop.rotation.y = Math.PI / 2;
      fireplace.add(loop);

      const sockGroup = new THREE.Group();
      sockGroup.position.set(fpFrontX + 0.065, mantelTopY - 0.44, st.z);
      const sockMesh = new THREE.Mesh(stockingGeometry, st.bodyMat);
      sockMesh.rotation.y = st.toeDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      sockGroup.add(sockMesh);
      const cuff = new THREE.Mesh(createBeveledBox(0.082, 0.125, 0.31, 0.026), st.cuffMat);
      cuff.position.set(0.005, 0.22, 0);
      sockGroup.add(cuff);
      fireplace.add(sockGroup);
    });

    // 11) Phụ kiện đúng công năng hai bên hông lò sưởi (đều đặt khít floorY = 0)
    // Bên TRÁI (+Z, thay thế khoảng trống cây đèn sàn đã xóa): giỏ khung sắt đen đựng 7 thanh củi
    const basketGroup = new THREE.Group();
    basketGroup.position.set(0.32, 0, 2.12); // World (-8.76, 0, 4.57) — thoáng khỏi hearth (+1.73) & két sắt (+4.65)
    basketGroup.rotation.y = -0.14;
    fireplace.add(basketGroup);
    addContactShadow(cabinRoom, -8.76, 4.57, 0.86, 0.86);

    for (const bx of [-0.20, 0.20]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.024, 0.50), wroughtIronMat);
      foot.position.set(bx, 0.012, 0);
      basketGroup.add(foot);
    }
    for (const bz of [-0.21, -0.07, 0.07, 0.21]) {
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.24, 0.34, bz),
        new THREE.Vector3(-0.20, 0.08, bz),
        new THREE.Vector3(0, 0.035, bz),
        new THREE.Vector3(0.20, 0.08, bz),
        new THREE.Vector3(0.24, 0.34, bz)
      ]);
      basketGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 18, 0.012, 6, false), wroughtIronMat));
    }
    for (const bx of [-0.24, 0.24]) {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.48), wroughtIronMat);
      rim.position.set(bx, 0.34, 0);
      basketGroup.add(rim);
    }
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, 0.34, 0),
      new THREE.Vector3(-0.18, 0.50, 0),
      new THREE.Vector3(0, 0.55, 0),
      new THREE.Vector3(0.18, 0.50, 0),
      new THREE.Vector3(0.24, 0.34, 0)
    ]);
    basketGroup.add(new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 18, 0.013, 6, false), antiqueBrassFpMat));

    const freshBarkMat = new THREE.MeshStandardMaterial({ color: '#452a19', roughness: 0.92 });
    const freshEndMat = new THREE.MeshStandardMaterial({ color: '#c49d6e', emissive: '#2c1e0f', emissiveIntensity: 0.10, roughness: 0.86 });
    const basketLogs = [
      [-0.10, 0.11, 0.058], [0.02, 0.105, 0.056], [0.13, 0.115, 0.055],
      [-0.12, 0.21, 0.054], [0.00, 0.205, 0.058], [0.11, 0.215, 0.052],
      [-0.02, 0.30, 0.054]
    ];
    basketLogs.forEach(([lx, ly, lr], idx) => {
      const bLog = new THREE.Mesh(
        new THREE.CylinderGeometry(lr * 0.94, lr, 0.56, 10),
        [freshBarkMat, freshEndMat, freshEndMat]
      );
      bLog.rotation.x = Math.PI / 2;
      bLog.rotation.z = (idx % 2 === 0 ? 1 : -1) * 0.05;
      bLog.position.set(lx, ly, (idx % 3 - 1) * 0.015);
      basketGroup.add(bLog);
    });

    // Bên PHẢI (-Z): bộ dụng cụ lò sưởi đứng gọn (đế tròn chạm sàn + 4 dụng cụ: que cào, kẹp, xẻng, chổi)
    const toolStand = new THREE.Group();
    toolStand.position.set(0.46, 0, -2.02); // World (-8.62, 0, 0.43)
    fireplace.add(toolStand);
    addContactShadow(cabinRoom, -8.62, 0.43, 0.56, 0.56);

    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.175, 0.036, 18), wroughtIronMat);
    standBase.position.y = 0.018;
    toolStand.add(standBase);
    const standBaseRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.012, 8, 20), antiqueBrassFpMat);
    standBaseRing.rotation.x = Math.PI / 2;
    standBaseRing.position.y = 0.038;
    toolStand.add(standBaseRing);
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.90, 10), wroughtIronMat);
    standPole.position.y = 0.48;
    toolStand.add(standPole);
    const standFinial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), antiqueBrassFpMat);
    standFinial.position.y = 0.95;
    toolStand.add(standFinial);
    const standHookRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.010, 8, 18), antiqueBrassFpMat);
    standHookRing.rotation.x = Math.PI / 2;
    standHookRing.position.y = 0.86;
    toolStand.add(standHookRing);

    const toolAngles = [0.35, 1.92, 3.50, 5.05];
    toolAngles.forEach((ang, idx) => {
      const tx = Math.cos(ang) * 0.072;
      const tz = Math.sin(ang) * 0.072;
      const tGroup = new THREE.Group();
      tGroup.position.set(tx, 0, tz);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 6), wroughtIronMat);
      shaft.position.y = 0.48;
      tGroup.add(shaft);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.09, 8), antiqueBrassFpMat);
      grip.position.y = 0.82;
      tGroup.add(grip);
      if (idx === 0) {
        // Que cào than
        const hook = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.014), wroughtIronMat);
        hook.position.set(0.025, 0.14, 0);
        tGroup.add(hook);
      } else if (idx === 1) {
        // Kẹp gắp củi (2 nhánh)
        for (const s of [-1, 1]) {
          const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.007, 0.24, 6), wroughtIronMat);
          prong.position.set(s * 0.018, 0.19, 0);
          prong.rotation.z = s * 0.14;
          tGroup.add(prong);
        }
      } else if (idx === 2) {
        // Xẻng xúc tro
        const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.12, 0.016), wroughtIronMat);
        scoop.position.set(0, 0.12, 0);
        scoop.rotation.x = 0.18;
        tGroup.add(scoop);
      } else {
        // Chổi quét tro
        const brushHead = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.032), stockingCreamMat);
        brushHead.position.set(0, 0.11, 0);
        tGroup.add(brushHead);
      }
      toolStand.add(tGroup);
    });
    // Chậu cây xanh đặt sàn tự nhiên đồng bộ với chậu cây trên nóc kệ sách (đáy khít floorY = 0, dưới ngưỡng két sắt)
    const floorPlantGroup = new THREE.Group();
    floorPlantGroup.position.set(-8.35, 0, 6.05);
    cabinRoom.add(floorPlantGroup);
    addContactShadow(cabinRoom, -8.35, 6.05, 0.92, 0.92);

    const floorPotProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.23, 0.0),
      new THREE.Vector2(0.295, 0.22),
      new THREE.Vector2(0.33, 0.41),
      new THREE.Vector2(0.355, 0.425),
      new THREE.Vector2(0.355, 0.48),
      new THREE.Vector2(0.308, 0.48),
      new THREE.Vector2(0.30, 0.42)
    ];
    const floorPotMat = new THREE.MeshStandardMaterial({
      color: '#7d4a36',
      emissive: '#22120a',
      emissiveIntensity: 0.14,
      roughness: 0.82,
      metalness: 0.02
    });
    floorPlantGroup.add(new THREE.Mesh(new THREE.LatheGeometry(floorPotProfile, 24), floorPotMat));

    const floorSoilMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.305, 18),
      new THREE.MeshStandardMaterial({ color: '#261a13', roughness: 0.96, metalness: 0 })
    );
    floorSoilMesh.rotation.x = -Math.PI / 2;
    floorSoilMesh.position.y = 0.43;
    floorPlantGroup.add(floorSoilMesh);

    const floorStemMat = new THREE.MeshStandardMaterial({
      color: '#293e27',
      roughness: 0.88,
      metalness: 0
    });
    const floorLeafMats = [
      new THREE.MeshStandardMaterial({
        color: '#243f29',
        emissive: '#0a160c',
        emissiveIntensity: 0.12,
        roughness: 0.84,
        metalness: 0,
        side: THREE.DoubleSide
      }),
      new THREE.MeshStandardMaterial({
        color: '#355736',
        emissive: '#0e1d0f',
        emissiveIntensity: 0.12,
        roughness: 0.81,
        metalness: 0,
        side: THREE.DoubleSide
      }),
      new THREE.MeshStandardMaterial({
        color: '#476b43',
        emissive: '#132413',
        emissiveIntensity: 0.12,
        roughness: 0.78,
        metalness: 0,
        side: THREE.DoubleSide
      })
    ];

    const floorLeafShape = new THREE.Shape();
    floorLeafShape.moveTo(0, 0);
    floorLeafShape.quadraticCurveTo(0.072, 0.17, 0.022, 0.36);
    floorLeafShape.lineTo(0, 0.43);
    floorLeafShape.lineTo(-0.022, 0.36);
    floorLeafShape.quadraticCurveTo(-0.072, 0.17, 0, 0);
    const floorLeafGeo = new THREE.ShapeGeometry(floorLeafShape, 6);
    const fLeafPos = floorLeafGeo.attributes.position;
    for (let v = 0; v < fLeafPos.count; v++) {
      const y = fLeafPos.getY(v);
      const x = fLeafPos.getX(v);
      const archZ = -Math.pow(y / 0.43, 1.85) * 0.13 + Math.abs(x) * 0.18;
      fLeafPos.setZ(v, archZ);
    }
    floorLeafGeo.computeVertexNormals();

    const floorPlantRng = createSeededRandom(4821);
    const floorDummy = new THREE.Object3D();
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.013, 1, 6);
    stemGeo.translate(0, 0.5, 0);
    const stemPlacements = [];
    const tierSpecs = [
      { count: 14, rBase: 0.10, yBase: 0.46, pitchMin: 50, pitchMax: 66, scaleMin: 0.96, scaleMax: 1.18, stemH: 0.16 },
      { count: 12, rBase: 0.065, yBase: 0.52, pitchMin: 28, pitchMax: 44, scaleMin: 0.88, scaleMax: 1.08, stemH: 0.22 },
      { count: 9,  rBase: 0.032, yBase: 0.56, pitchMin: 10, pitchMax: 24, scaleMin: 0.76, scaleMax: 0.96, stemH: 0.26 }
    ];
    tierSpecs.forEach((tier, tierIdx) => {
      const leafInst = new THREE.InstancedMesh(floorLeafGeo, floorLeafMats[tierIdx], tier.count);
      for (let i = 0; i < tier.count; i++) {
        const yaw = (i / tier.count) * Math.PI * 2 + tierIdx * 0.37 + (floorPlantRng() - 0.5) * 0.22;
        const pitch = THREE.MathUtils.degToRad(tier.pitchMin + floorPlantRng() * (tier.pitchMax - tier.pitchMin));
        const sx = Math.cos(yaw) * tier.rBase;
        const sz = Math.sin(yaw) * tier.rBase;
        const sy = tier.yBase + (floorPlantRng() - 0.5) * 0.04;
        floorDummy.position.set(sx, sy, sz);
        floorDummy.rotation.set(0, -yaw + Math.PI / 2, 0);
        floorDummy.rotateX(pitch);
        floorDummy.rotateZ((floorPlantRng() - 0.5) * 0.16);
        const sc = tier.scaleMin + floorPlantRng() * (tier.scaleMax - tier.scaleMin);
        floorDummy.scale.set(sc * 1.08, sc, sc);
        floorDummy.updateMatrix();
        leafInst.setMatrixAt(i, floorDummy.matrix);
        if (i % 2 === 0) {
          stemPlacements.push({ yaw, pitch: pitch * 0.45, len: tier.stemH + (sy - 0.43), r: tier.rBase * 0.4 });
        }
      }
      leafInst.instanceMatrix.needsUpdate = true;
      floorPlantGroup.add(leafInst);
    });

    const floorStems = new THREE.InstancedMesh(stemGeo, floorStemMat, stemPlacements.length);
    stemPlacements.forEach((s, idx) => {
      floorDummy.position.set(Math.cos(s.yaw) * s.r, 0.42, Math.sin(s.yaw) * s.r);
      floorDummy.rotation.set(0, -s.yaw + Math.PI / 2, 0);
      floorDummy.rotateX(s.pitch);
      floorDummy.scale.set(1, s.len, 1);
      floorDummy.updateMatrix();
      floorStems.setMatrixAt(idx, floorDummy.matrix);
    });
    floorStems.instanceMatrix.needsUpdate = true;
    floorPlantGroup.add(floorStems);

    bookcase = new THREE.Group();
    bookcase.position.set(9.42, 0, 0.45);
    cabinRoom.add(bookcase);
    addContactShadow(cabinRoom, 9.18, 0.45, 1.55, 3.9);
    addWarmWallGlow(cabinRoom, [9.66, 2.25, 0.45], [4.1, 4.8], -Math.PI / 2);
    const bookcaseBack = makeBox(bookcase, [0.08, 3.55, 3.28], walnut, [0.31, 1.84, 0]);
    const shelfPlanks = [0.25, 1.10, 1.95, 2.80, 3.53].map((y) => (
      makeBox(bookcase, [0.74, 0.10, 3.48], walnutLight, [0, y, 0])
    ));
    const leftPanel = makeBox(bookcase, [0.74, 3.65, 0.14], walnutLight, [0, 1.84, -1.67]);
    const rightPanel = makeBox(bookcase, [0.74, 3.65, 0.14], walnutLight, [0, 1.84, 1.67]);

    // Đo kích thước lọt lòng thực tế của từng ngăn kệ từ boundingBox của ván
    [bookcaseBack, leftPanel, rightPanel, ...shelfPlanks].forEach((m) => m.geometry.computeBoundingBox());
    const shelfInnerMinZ = leftPanel.position.z + leftPanel.geometry.boundingBox.max.z + 0.025;
    const shelfInnerMaxZ = rightPanel.position.z + rightPanel.geometry.boundingBox.min.z - 0.025;
    const shelfBackX = bookcaseBack.position.x + bookcaseBack.geometry.boundingBox.min.x;
    const shelfFrontX = shelfPlanks[0].position.x + shelfPlanks[0].geometry.boundingBox.min.x;
    const shelfFloorY = [];
    const shelfCeilingY = [];
    for (let i = 0; i < 4; i++) {
      shelfFloorY.push(shelfPlanks[i].position.y + shelfPlanks[i].geometry.boundingBox.max.y);
      shelfCeilingY.push(shelfPlanks[i + 1].position.y + shelfPlanks[i + 1].geometry.boundingBox.min.y);
    }
    const topShelfY = shelfPlanks[4].position.y + shelfPlanks[4].geometry.boundingBox.max.y;

    // Vật liệu gáy sách cổ điển (7 tông lì trầm) + mép giấy kem ấm (#cbbda0)
    const bookPalette = [
      '#5e2426', // Đỏ rượu trầm
      '#263d2d', // Xanh rêu
      '#233047', // Xanh navy sẫm
      '#8a6338', // Vàng nâu da
      '#3f2b22', // Nâu gụ sẫm
      '#2e4648', // Xanh xám cổ
      '#b5a489'  // Kem cũ
    ];
    const createBookSpineTexture = (hex, seed) => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 256;
      const ctx = c.getContext('2d');
      const rng = createSeededRandom(seed);
      ctx.fillStyle = hex;
      ctx.fillRect(0, 0, 64, 256);
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rng() > 0.5 ? 'rgba(255,245,225,0.045)' : 'rgba(15,10,8,0.08)';
        ctx.fillRect(rng() * 64, rng() * 256, 2 + rng() * 4, 1 + rng() * 2);
      }
      // 2 đường gân vàng đồng xỉn ở đầu/cuối gáy và 1 nhãn nhỏ
      ctx.fillStyle = 'rgba(184, 147, 82, 0.72)';
      ctx.fillRect(4, 34, 56, 6);
      ctx.fillRect(4, 48, 56, 3);
      ctx.fillRect(4, 206, 56, 3);
      ctx.fillRect(4, 217, 56, 6);
      ctx.fillStyle = 'rgba(184, 147, 82, 0.42)';
      ctx.fillRect(10, 96, 44, 34);
      ctx.fillStyle = 'rgba(24, 16, 12, 0.25)';
      ctx.fillRect(14, 102, 36, 22);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };
    const bookPageCanvas = document.createElement('canvas');
    bookPageCanvas.width = 64;
    bookPageCanvas.height = 64;
    const bpCtx = bookPageCanvas.getContext('2d');
    bpCtx.fillStyle = '#cbbda0';
    bpCtx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i += 3) {
      bpCtx.fillStyle = i % 6 === 0 ? 'rgba(90, 70, 48, 0.18)' : 'rgba(255, 248, 232, 0.12)';
      bpCtx.fillRect(0, i, 64, 1);
    }
    const bookPageTex = new THREE.CanvasTexture(bookPageCanvas);
    bookPageTex.colorSpace = THREE.SRGBColorSpace;
    const bookPageMat = new THREE.MeshStandardMaterial({
      map: bookPageTex,
      color: '#cbbda0',
      emissive: '#3b2c1d',
      emissiveIntensity: 0.10,
      roughness: 0.90,
      metalness: 0
    });
    const bookMaterialSets = bookPalette.map((hex, i) => {
      const spineMat = new THREE.MeshStandardMaterial({
        map: createBookSpineTexture(hex, 8100 + i * 37),
        emissive: '#22150d',
        emissiveIntensity: 0.14,
        roughness: 0.80,
        metalness: 0.04
      });
      const coverMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: '#1e120b',
        emissiveIntensity: 0.12,
        roughness: 0.84,
        metalness: 0
      });
      // BoxGeometry: [0:+X back, 1:-X spine facing room, 2:+Y top pages, 3:-Y bottom pages, 4:+Z cover, 5:-Z cover]
      return [coverMat, spineMat, bookPageMat, bookPageMat, coverMat, coverMat];
    });

    // Bố cục sách riêng biệt cho từng tầng (đứng lệch nhẹ, nghiêng tựa không xuyên, chồng nằm ngang)
    const bookRng = createSeededRandom(20260417);
    const CLEARANCE = 0.035;
    const bookEntries = []; // { colorIndex, x, y, z, rx, ry, rz, sx, sy, sz }
    const pushBook = (colorIndex, x, y, z, rx, ry, rz, depthX, heightY, thickZ) => {
      bookEntries.push({ colorIndex, x, y, z, rx, ry, rz, sx: depthX, sy: heightY, sz: thickZ });
    };
    const addUprightRun = (shelf, startZ, maxZ, count, leanDir = 0) => {
      const availH = shelfCeilingY[shelf] - shelfFloorY[shelf] - CLEARANCE;
      let z = startZ;
      let prevColor = -1;
      for (let i = 0; i < count; i++) {
        const isLeaning = leanDir !== 0 && i === count - 1;
        const thick = 0.055 + bookRng() * 0.068;
        const depth = 0.28 + bookRng() * 0.085;
        let height = availH * (0.60 + bookRng() * 0.28);
        const angle = isLeaning
          ? leanDir * THREE.MathUtils.degToRad(11 + bookRng() * 6)
          : THREE.MathUtils.degToRad((bookRng() - 0.5) * 4.2);
        const absA = Math.abs(angle);
        const spanH = height * Math.cos(absA) + thick * Math.sin(absA);
        if (spanH > availH) {
          height = Math.max(0.24, (availH - thick * Math.sin(absA)) / Math.cos(absA));
        }
        const halfH = (height * 0.5) * Math.cos(absA) + (thick * 0.5) * Math.sin(absA);
        const halfW = (thick * 0.5) * Math.cos(absA) + (height * 0.5) * Math.sin(absA);
        const centerZ = z + halfW;
        if (centerZ + halfW > maxZ) break;
        let colorIndex = Math.floor(bookRng() * bookPalette.length);
        if (colorIndex === prevColor) colorIndex = (colorIndex + 1 + Math.floor(bookRng() * 3)) % bookPalette.length;
        prevColor = colorIndex;
        const depthJitter = (bookRng() - 0.5) * 0.05;
        const frontX = shelfFrontX + 0.09 + depthJitter;
        pushBook(colorIndex, frontX + depth * 0.5, shelfFloorY[shelf] + halfH + 0.001, centerZ, angle, 0, 0, depth, height, thick);
        z = centerZ + halfW + 0.012 + (bookRng() * 0.014);
      }
      return z;
    };
    const addHorizontalStack = (baseY, centerZ, frontXBase, count, maxThickness = 0.085, seedColors = null) => {
      let curY = baseY;
      let lastColor = -1;
      for (let i = 0; i < count; i++) {
        const shrink = i * 0.025;
        const thick = 0.058 + bookRng() * (maxThickness - 0.058);
        const height = 0.44 - shrink + (bookRng() - 0.5) * 0.03; // chiều ngang theo Z khi xoay nằm
        const depth = 0.34 - shrink * 0.6;
        const yaw = THREE.MathUtils.degToRad((bookRng() - 0.5) * 14);
        let colorIndex = seedColors ? seedColors[i % seedColors.length] : Math.floor(bookRng() * bookPalette.length);
        if (!seedColors && colorIndex === lastColor) colorIndex = (colorIndex + 2) % bookPalette.length;
        lastColor = colorIndex;
        const centerX = frontXBase + depth * 0.5 + (bookRng() - 0.5) * 0.02;
        pushBook(colorIndex, centerX, curY + thick * 0.5 + 0.001, centerZ + (bookRng() - 0.5) * 0.025, Math.PI / 2, yaw, 0, depth, height, thick);
        curY += thick + 0.001;
      }
      return curY;
    };

    // Tầng 0 (dưới cùng): cụm trái đứng + 1 cuốn ngả -> chồng ngang 3 cuốn -> cụm phải đứng
    addUprightRun(0, shelfInnerMinZ + 0.02, -0.46, 9, 1);
    addHorizontalStack(shelfFloorY[0], 0.12, shelfFrontX + 0.09, 3, 0.082);
    addUprightRun(0, 0.62, shelfInnerMaxZ - 0.02, 8, -1);

    // Tầng 1: chồng ngang 2 cuốn bên trái -> cụm đứng giữa -> cụm đứng phải
    addHorizontalStack(shelfFloorY[1], -1.16, shelfFrontX + 0.08, 2, 0.084);
    addUprightRun(1, -0.68, 0.36, 9, 1);
    addUprightRun(1, 0.62, shelfInnerMaxZ - 0.02, 8, 0);

    // Tầng 2: cụm trái đứng -> chồng ngang 3 cuốn hơi lệch phải -> cụm phải ngắn
    addUprightRun(2, shelfInnerMinZ + 0.03, -0.22, 11, -1);
    addHorizontalStack(shelfFloorY[2], 0.24, shelfFrontX + 0.09, 3, 0.076);
    addUprightRun(2, 0.74, shelfInnerMaxZ - 0.02, 7, 1);

    // Tầng 3 (trên cùng, khoảng lọt lòng thấp hơn): trái đứng gọn -> chồng ngang 2 cuốn -> phải đứng nghiêng nhẹ
    addUprightRun(3, shelfInnerMinZ + 0.03, -0.48, 9, 0);
    addHorizontalStack(shelfFloorY[3], -0.02, shelfFrontX + 0.10, 2, 0.072);
    addUprightRun(3, 0.42, shelfInnerMaxZ - 0.02, 9, -1);

    // Nóc kệ bên phải: chồng 3 cuốn sách cổ điển nằm ngang (mặt trên sạch, không đặt nến)
    const topStackCenterZ = 0.96;
    const topStackFrontX = -0.20;
    addHorizontalStack(topShelfY, topStackCenterZ, topStackFrontX, 3, 0.074, [0, 2, 6]);

    // Gom tất cả sách vào 7 InstancedMesh theo màu gáy (7 draw calls cực nhẹ)
    const bookBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const bookDummy = new THREE.Object3D();
    for (let colorIndex = 0; colorIndex < bookMaterialSets.length; colorIndex++) {
      const entries = bookEntries.filter((e) => e.colorIndex === colorIndex);
      if (!entries.length) continue;
      const inst = new THREE.InstancedMesh(bookBoxGeo, bookMaterialSets[colorIndex], entries.length);
      entries.forEach((b, idx) => {
        bookDummy.position.set(b.x, b.y, b.z);
        bookDummy.rotation.set(b.rx, b.ry, b.rz);
        bookDummy.scale.set(b.sx, b.sy, b.sz);
        bookDummy.updateMatrix();
        inst.setMatrixAt(idx, bookDummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      bookcase.add(inst);
    }

    // Nóc kệ bên trái: chậu gốm đất nung có vành miệng + tán lá xanh olive/xô thơm nhiều lớp
    const potX = -0.06;
    const potZ = -1.04;
    const potProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.145, 0.0),
      new THREE.Vector2(0.205, 0.13),
      new THREE.Vector2(0.195, 0.27),
      new THREE.Vector2(0.215, 0.295),
      new THREE.Vector2(0.215, 0.33),
      new THREE.Vector2(0.180, 0.33),
      new THREE.Vector2(0.175, 0.28)
    ];
    const terracottaMat = new THREE.MeshStandardMaterial({
      color: '#7d4a36',
      emissive: '#26140c',
      emissiveIntensity: 0.16,
      roughness: 0.78,
      metalness: 0.02
    });
    const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potProfile, 22), terracottaMat);
    potMesh.position.set(potX, topShelfY, potZ);
    bookcase.add(potMesh);
    const soilMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.178, 16),
      new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.96, metalness: 0 })
    );
    soilMesh.rotation.x = -Math.PI / 2;
    soilMesh.position.set(potX, topShelfY + 0.29, potZ);
    bookcase.add(soilMesh);

    const leafOuterMat = new THREE.MeshStandardMaterial({
      color: '#3f5b3a',
      emissive: '#182515',
      emissiveIntensity: 0.12,
      roughness: 0.76,
      metalness: 0,
      side: THREE.DoubleSide
    });
    const leafInnerMat = new THREE.MeshStandardMaterial({
      color: '#526e44',
      emissive: '#1f2e18',
      emissiveIntensity: 0.12,
      roughness: 0.72,
      metalness: 0,
      side: THREE.DoubleSide
    });
    const budMat = new THREE.MeshStandardMaterial({
      color: '#b9a88b',
      emissive: '#382f20',
      emissiveIntensity: 0.10,
      roughness: 0.85,
      metalness: 0
    });
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.055, 0.14, 0, 0.34);
    leafShape.quadraticCurveTo(-0.055, 0.14, 0, 0);
    const softLeafGeo = new THREE.ShapeGeometry(leafShape, 6);
    const leafPos = softLeafGeo.attributes.position;
    for (let v = 0; v < leafPos.count; v++) {
      const y = leafPos.getY(v);
      leafPos.setZ(v, -Math.pow(y / 0.34, 1.8) * 0.09);
    }
    softLeafGeo.computeVertexNormals();
    const leafDummy = new THREE.Object3D();
    const outerLeafMesh = new THREE.InstancedMesh(softLeafGeo, leafOuterMat, 12);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.14;
      leafDummy.position.set(potX + Math.cos(a) * 0.05, topShelfY + 0.30, potZ + Math.sin(a) * 0.05);
      leafDummy.rotation.set(0, -a + Math.PI / 2, 0);
      leafDummy.rotateX(THREE.MathUtils.degToRad(48 + (i % 3) * 10));
      const sc = 0.92 + (i % 3) * 0.14;
      leafDummy.scale.set(sc * 1.15, sc, sc);
      leafDummy.updateMatrix();
      outerLeafMesh.setMatrixAt(i, leafDummy.matrix);
    }
    outerLeafMesh.instanceMatrix.needsUpdate = true;
    bookcase.add(outerLeafMesh);
    const innerLeafMesh = new THREE.InstancedMesh(softLeafGeo, leafInnerMat, 10);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.25;
      leafDummy.position.set(potX + Math.cos(a) * 0.025, topShelfY + 0.32, potZ + Math.sin(a) * 0.025);
      leafDummy.rotation.set(0, -a + Math.PI / 2, 0);
      leafDummy.rotateX(THREE.MathUtils.degToRad(18 + (i % 3) * 9));
      const sc = 0.78 + (i % 2) * 0.18;
      leafDummy.scale.set(sc, sc * 1.05, sc);
      leafDummy.updateMatrix();
      innerLeafMesh.setMatrixAt(i, leafDummy.matrix);
    }
    innerLeafMesh.instanceMatrix.needsUpdate = true;
    bookcase.add(innerLeafMesh);
    const budGeo = new THREE.SphereGeometry(0.024, 8, 8);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.4;
      const bud = new THREE.Mesh(budGeo, budMat);
      bud.position.set(potX + Math.cos(a) * 0.11, topShelfY + 0.56 + (i % 2) * 0.05, potZ + Math.sin(a) * 0.11);
      bookcase.add(bud);
    }

    const doorCanvas = document.createElement('canvas');
    doorCanvas.width = 512;
    doorCanvas.height = 1024;
    const doorCtx = doorCanvas.getContext('2d');
    const doorGrain = doorCtx.createLinearGradient(0, 0, 512, 0);
    doorGrain.addColorStop(0, '#3c2418');
    doorGrain.addColorStop(0.28, '#67452c');
    doorGrain.addColorStop(0.54, '#4d3020');
    doorGrain.addColorStop(0.78, '#705033');
    doorGrain.addColorStop(1, '#342014');
    doorCtx.fillStyle = doorGrain;
    doorCtx.fillRect(0, 0, 512, 1024);
    for (let x = 26; x < 512; x += 48) {
      doorCtx.fillStyle = 'rgba(17, 9, 5, 0.22)';
      doorCtx.fillRect(x, 0, 3, 1024);
      doorCtx.strokeStyle = 'rgba(173, 120, 73, 0.12)';
      doorCtx.lineWidth = 2;
      doorCtx.beginPath();
      doorCtx.moveTo(x + 9, 0);
      doorCtx.bezierCurveTo(x + 2, 260, x + 24, 680, x + 12, 1024);
      doorCtx.stroke();
    }
    const drawDoorPanel = (left, top, width, height, arched = false) => {
      doorCtx.fillStyle = 'rgba(16, 8, 5, 0.23)';
      doorCtx.strokeStyle = 'rgba(176, 128, 79, 0.44)';
      doorCtx.lineWidth = 5;
      doorCtx.beginPath();
      if (arched) {
        doorCtx.moveTo(left, top + height);
        doorCtx.lineTo(left, top + width * 0.5);
        doorCtx.quadraticCurveTo(left + width * 0.5, top - width * 0.38, left + width, top + width * 0.5);
        doorCtx.lineTo(left + width, top + height);
      } else {
        doorCtx.roundRect(left, top, width, height, 12);
      }
      doorCtx.closePath();
      doorCtx.fill();
      doorCtx.stroke();
      doorCtx.strokeStyle = 'rgba(12, 7, 4, 0.48)';
      doorCtx.lineWidth = 2;
      doorCtx.strokeRect(left + 12, top + 12, width - 24, height - 24);
    };
    drawDoorPanel(82, 64, 348, 360, true);
    drawDoorPanel(82, 482, 150, 438);
    drawDoorPanel(280, 482, 150, 438);
    const doorTexture = new THREE.CanvasTexture(doorCanvas);
    doorTexture.colorSpace = THREE.SRGBColorSpace;
    const doorWoodMaterial = new THREE.MeshStandardMaterial({
      map: doorTexture,
      color: '#e0c49f',
      emissive: '#5a351c',
      emissiveIntensity: 0.18,
      roughness: 0.87,
      metalness: 0.01,
      side: THREE.DoubleSide
    });
    const doorFrameMaterial = new THREE.MeshStandardMaterial({
      map: furnitureTextures.woodTexture,
      color: '#4b2e1d',
      emissive: '#54351e',
      emissiveIntensity: 0.18,
      roughness: 0.85,
      metalness: 0
    });
    const doorBrass = new THREE.MeshStandardMaterial({
      color: '#b88947',
      emissive: '#4b2e12',
      emissiveIntensity: 0.12,
      metalness: 0.78,
      roughness: 0.28
    });
    const darkHinge = new THREE.MeshStandardMaterial({
      color: '#49351f',
      metalness: 0.55,
      roughness: 0.44
    });
    const traceArch = (path, halfWidth, springY, radius, reverse = false) => {
      if (reverse) {
        path.moveTo(-halfWidth, 0);
        path.lineTo(halfWidth, 0);
        path.lineTo(halfWidth, springY);
        path.quadraticCurveTo(0, springY + radius * 2, -halfWidth, springY);
      } else {
        path.moveTo(-halfWidth, 0);
        path.lineTo(-halfWidth, springY);
        path.quadraticCurveTo(0, springY + radius * 2, halfWidth, springY);
        path.lineTo(halfWidth, 0);
      }
      path.closePath();
    };
    const doorFrameShape = new THREE.Shape();
    const frameHalfWidth = SIDE_DOOR.width * 0.5 + 0.17;
    traceArch(doorFrameShape, frameHalfWidth, SIDE_DOOR.springY + 0.07, frameHalfWidth);
    const frameOpening = new THREE.Path();
    traceArch(
      frameOpening,
      SIDE_DOOR.width * 0.5 + 0.025,
      SIDE_DOOR.springY + 0.015,
      SIDE_DOOR.radius + 0.025,
      true
    );
    doorFrameShape.holes.push(frameOpening);
    const doorFrameGeo = new THREE.ExtrudeGeometry(doorFrameShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.018,
      bevelThickness: 0.018,
      curveSegments: 14
    });
    const doorFrame = new THREE.Mesh(doorFrameGeo, doorFrameMaterial);
    doorFrame.position.set(SIDE_DOOR.wallX - 0.015, 0, SIDE_DOOR.centerZ);
    doorFrame.rotation.y = -Math.PI / 2;
    cabinRoom.add(doorFrame);

    const doorThreshold = new THREE.Mesh(
      createBeveledBox(0.38, 0.065, SIDE_DOOR.width + 0.24, 0.018),
      walnutLight
    );
    doorThreshold.position.set(SIDE_DOOR.wallX - 0.03, 0.032, SIDE_DOOR.centerZ);
    cabinRoom.add(doorThreshold);

    const doorShape = new THREE.Shape();
    traceArch(doorShape, SIDE_DOOR.width * 0.5, SIDE_DOOR.springY, SIDE_DOOR.radius);
    const doorGeo = new THREE.ExtrudeGeometry(doorShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.020,
      bevelThickness: 0.018,
      curveSegments: 16
    });
    doorGeo.translate(-SIDE_DOOR.width * 0.5, 0, 0);
    const doorRoot = new THREE.Group();
    doorRoot.position.set(
      SIDE_DOOR.wallX - 0.045,
      0,
      SIDE_DOOR.centerZ + SIDE_DOOR.width * 0.5
    );
    doorRoot.rotation.y = -Math.PI / 2;
    cabinRoom.add(doorRoot);
    const movingDoor = new THREE.Group();
    doorRoot.add(movingDoor);
    doorPivot = movingDoor;
    doorPivot.add(new THREE.Mesh(doorGeo, doorWoodMaterial));
    for (const y of [0.38, 1.28, 2.26]) {
      const hinge = new THREE.Mesh(createBeveledBox(0.11, 0.16, 0.035, 0.008), darkHinge);
      hinge.position.set(-0.035, y, 0.083);
      doorPivot.add(hinge);
    }
    const knobStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.12, 12), doorBrass);
    knobStem.rotation.x = Math.PI / 2;
    knobStem.position.set(-SIDE_DOOR.width + 0.15, 1.08, 0.11);
    doorPivot.add(knobStem);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.073, 12, 10), doorBrass);
    knob.position.set(-SIDE_DOOR.width + 0.15, 1.08, 0.19);
    doorPivot.add(knob);
    const doorHitboxMaterial = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    doorHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(SIDE_DOOR.width + 0.12, SIDE_DOOR.springY + SIDE_DOOR.radius + 0.12, 0.18),
      doorHitboxMaterial
    );
    doorHitbox.position.set(
      -SIDE_DOOR.width * 0.5,
      (SIDE_DOOR.springY + SIDE_DOOR.radius) * 0.5,
      0.04
    );
    doorPivot.add(doorHitbox);

    const skyCanvas = document.createElement('canvas');
    skyCanvas.width = 512;
    skyCanvas.height = 768;
    const skyCtx = skyCanvas.getContext('2d');
    const nightGradient = skyCtx.createLinearGradient(0, 0, 0, 768);
    nightGradient.addColorStop(0, '#071426');
    nightGradient.addColorStop(0.62, '#102a42');
    nightGradient.addColorStop(1, '#182f40');
    skyCtx.fillStyle = nightGradient;
    skyCtx.fillRect(0, 0, 512, 768);
    const auroraGlow = skyCtx.createLinearGradient(0, 300, 0, 620);
    auroraGlow.addColorStop(0, 'rgba(67, 151, 139, 0)');
    auroraGlow.addColorStop(0.54, 'rgba(71, 154, 137, 0.15)');
    auroraGlow.addColorStop(1, 'rgba(53, 117, 129, 0)');
    skyCtx.fillStyle = auroraGlow;
    skyCtx.beginPath();
    skyCtx.moveTo(0, 500);
    skyCtx.bezierCurveTo(120, 400, 280, 540, 512, 425);
    skyCtx.lineTo(512, 615);
    skyCtx.bezierCurveTo(330, 700, 140, 565, 0, 660);
    skyCtx.closePath();
    skyCtx.fill();
    const skyRand = createSeededRandom(4881);
    for (let i = 0; i < 72; i++) {
      const x = skyRand() * 512;
      const y = skyRand() * 430;
      const radius = 0.7 + skyRand() * 1.2;
      skyCtx.fillStyle = `rgba(174, 202, 220, ${0.22 + skyRand() * 0.34})`;
      skyCtx.beginPath();
      skyCtx.arc(x, y, radius, 0, Math.PI * 2);
      skyCtx.fill();
    }
    skyCtx.fillStyle = '#091923';
    for (let i = 0; i < 13; i++) {
      const x = i * 44 - 18;
      const height = 88 + skyRand() * 80;
      const width = 32 + skyRand() * 18;
      skyCtx.beginPath();
      skyCtx.moveTo(x, 700);
      skyCtx.lineTo(x + width * 0.5, 700 - height);
      skyCtx.lineTo(x + width, 700);
      skyCtx.closePath();
      skyCtx.fill();
    }
    skyCtx.fillStyle = 'rgba(126, 158, 179, 0.36)';
    skyCtx.fillRect(0, 700, 512, 68);
    const outdoorSkyTexture = new THREE.CanvasTexture(skyCanvas);
    outdoorSkyTexture.colorSpace = THREE.SRGBColorSpace;
    const outdoorGroup = new THREE.Group();
    outdoorGroup.position.set(SIDE_DOOR.wallX + 0.06, 0, SIDE_DOOR.centerZ);
    cabinRoom.add(outdoorGroup);
    const outdoorDark = new THREE.MeshStandardMaterial({
      color: '#101a24',
      emissive: '#0b1521',
      emissiveIntensity: 0.12,
      roughness: 0.95
    });
    const outdoorGround = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.12, 3.9),
      new THREE.MeshStandardMaterial({
        color: '#30251d',
        emissive: '#15120f',
        emissiveIntensity: 0.10,
        roughness: 0.92
      })
    );
    outdoorGround.position.set(1.50, -0.06, 0);
    outdoorGroup.add(outdoorGround);
    const skyBackdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 4.4),
      new THREE.MeshBasicMaterial({
        map: outdoorSkyTexture,
        side: THREE.DoubleSide,
        toneMapped: true
      })
    );
    skyBackdrop.position.set(3.02, 2.18, 0);
    skyBackdrop.rotation.y = -Math.PI / 2;
    outdoorGroup.add(skyBackdrop);
    for (const z of [-1.94, 1.94]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(3.0, 4.4, 0.12), outdoorDark);
      sideWall.position.set(1.50, 2.18, z);
      outdoorGroup.add(sideWall);
    }
    const outdoorCeiling = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.12, 3.9), outdoorDark);
    outdoorCeiling.position.set(1.50, 4.40, 0);
    outdoorGroup.add(outdoorCeiling);

    const stepMaterial = new THREE.MeshStandardMaterial({
      map: furnitureTextures.woodTexture,
      color: '#b78c5c',
      emissive: '#50321b',
      emissiveIntensity: 0.16,
      roughness: 0.86
    });
    const step = new THREE.Mesh(createBeveledBox(1.45, 0.14, 2.15, 0.035), stepMaterial);
    step.position.set(0.74, 0.035, 0);
    outdoorGroup.add(step);
    const snowMaterial = new THREE.MeshStandardMaterial({
      color: '#7e9eb3',
      emissive: '#263c4b',
      emissiveIntensity: 0.10,
      roughness: 0.96
    });
    const stepSnow = new THREE.Mesh(
      createBeveledBox(0.22, 0.025, 1.94, 0.012),
      snowMaterial
    );
    stepSnow.position.set(1.34, 0.116, 0);
    outdoorGroup.add(stepSnow);
    const stepSeamMaterial = new THREE.MeshStandardMaterial({
      color: '#573a24',
      roughness: 0.92,
      metalness: 0
    });
    for (const z of [-0.74, -0.30, 0.16, 0.62]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.006, 0.012), stepSeamMaterial);
      seam.position.set(0.74, 0.109, z);
      outdoorGroup.add(seam);
    }
    const railMaterial = new THREE.MeshStandardMaterial({
      color: '#3b291c',
      emissive: '#24170e',
      emissiveIntensity: 0.12,
      roughness: 0.90
    });
    for (const z of [-1.25, 1.25]) {
      const rail = new THREE.Mesh(createBeveledBox(0.86, 0.07, 0.07), railMaterial);
      rail.position.set(1.55, 0.53, z);
      outdoorGroup.add(rail);
      for (const x of [1.18, 1.90]) {
        const post = new THREE.Mesh(createBeveledBox(0.075, 0.53, 0.075), railMaterial);
        post.position.set(x, 0.29, z);
        outdoorGroup.add(post);
      }
    }

    const snowPositions = [];
    const snowSpeeds = [];
    const snowPhases = [];
    const snowSizes = [];
    const snowRand = createSeededRandom(7691);
    for (let i = 0; i < 112; i++) {
      snowPositions.push(
        0.10 + snowRand() * 2.78,
        0.25 + snowRand() * 3.75,
        (snowRand() - 0.5) * 1.82
      );
      snowSpeeds.push(0.12 + snowRand() * 0.18);
      snowPhases.push(snowRand() * Math.PI * 2);
      snowSizes.push(1.5 + snowRand() * 1.5);
    }
    const snowGeometry = new THREE.BufferGeometry();
    snowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(snowPositions, 3));
    snowGeometry.setAttribute('aFallSpeed', new THREE.Float32BufferAttribute(snowSpeeds, 1));
    snowGeometry.setAttribute('aPhase', new THREE.Float32BufferAttribute(snowPhases, 1));
    snowGeometry.setAttribute('aSize', new THREE.Float32BufferAttribute(snowSizes, 1));
    doorSnowUniforms = { uTime: { value: 0 } };
    const doorSnowMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: doorSnowUniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        attribute float aFallSpeed;
        attribute float aPhase;
        attribute float aSize;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y = 0.25 + mod(position.y - 0.25 + uTime * aFallSpeed, 3.75);
          p.x += sin(uTime * 0.38 + aPhase) * 0.07;
          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = clamp(aSize * (220.0 / max(-mvPosition.z, 1.0)), 1.0, 4.0);
          vAlpha = 0.32 + 0.32 * sin(aPhase + uTime * 0.7);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        void main() {
          float radius = length(gl_PointCoord - 0.5);
          float alpha = (1.0 - smoothstep(0.18, 0.5, radius)) * vAlpha;
          gl_FragColor = vec4(vec3(0.40, 0.57, 0.68), alpha);
        }
      `
    });
    doorSnowPoints = new THREE.Points(snowGeometry, doorSnowMaterial);
    doorSnowPoints.visible = false;
    outdoorGroup.add(doorSnowPoints);

    const blueGlowCanvas = document.createElement('canvas');
    blueGlowCanvas.width = 128;
    blueGlowCanvas.height = 128;
    const blueGlowCtx = blueGlowCanvas.getContext('2d');
    const blueGlow = blueGlowCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
    blueGlow.addColorStop(0, 'rgba(115, 156, 181, 0.34)');
    blueGlow.addColorStop(0.48, 'rgba(83, 125, 151, 0.16)');
    blueGlow.addColorStop(1, 'rgba(68, 105, 129, 0)');
    blueGlowCtx.fillStyle = blueGlow;
    blueGlowCtx.fillRect(0, 0, 128, 128);
    const blueGlowTexture = new THREE.CanvasTexture(blueGlowCanvas);
    const thresholdGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 1.55),
      new THREE.MeshBasicMaterial({
        map: blueGlowTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false
      })
    );
    thresholdGlow.rotation.x = -Math.PI / 2;
    thresholdGlow.position.set(SIDE_DOOR.wallX - 0.72, 0.009, SIDE_DOOR.centerZ);
    cabinRoom.add(thresholdGlow);
    doorLightDecal = thresholdGlow;

    // --- Bảng công tắc điện đôi (không chấm LED) + Bảng móc chìa khóa đôi bằng gỗ óc chó & đồng thau xỉn ---
    const switchWallX = SIDE_DOOR.wallX - 0.025; // Áp khít tường phải (9.775), hướng -X vào phòng
    const doorFrameRightZ = SIDE_DOOR.centerZ + SIDE_DOOR.width * 0.5 + 0.17; // 5.41
    const entryWalnutMat = new THREE.MeshStandardMaterial({
      map: furnitureTextures.woodTexture,
      color: '#6b4428',
      emissive: '#29170b',
      emissiveIntensity: 0.22,
      roughness: 0.78,
      metalness: 0.04
    });
    const entryBrassMat = new THREE.MeshStandardMaterial({
      color: '#9b7c48',
      emissive: '#2a1d0b',
      emissiveIntensity: 0.18,
      roughness: 0.42,
      metalness: 0.78
    });
    const rockerMat = new THREE.MeshStandardMaterial({
      color: '#d4c3a7',
      emissive: '#3b3022',
      emissiveIntensity: 0.20,
      roughness: 0.62,
      metalness: 0.08
    });
    const rockerHitboxMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0,
      depthWrite: false
    });

    // A) Bảng công tắc đôi đặt sát mép phải cửa vòm (z = 5.72, y = 1.74 — tầm tay tự nhiên, trên phào ngang 1.48)
    const switchGroup = new THREE.Group();
    switchGroup.position.set(switchWallX, 1.74, doorFrameRightZ + 0.31);
    cabinRoom.add(switchGroup);

    const switchPlate = new THREE.Mesh(createBeveledBox(0.032, 0.27, 0.23, 0.008), entryWalnutMat);
    switchPlate.position.x = -0.016;
    switchGroup.add(switchPlate);

    // Viền khung đồng mảnh & 4 vít đồng 4 góc
    const bezelTop = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.010, 0.186), entryBrassMat);
    bezelTop.position.set(-0.030, 0.098, 0);
    switchGroup.add(bezelTop);
    const bezelBot = bezelTop.clone();
    bezelBot.position.y = -0.098;
    switchGroup.add(bezelBot);
    for (const sz of [-0.088, 0.088]) {
      const bezelSide = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.206, 0.010), entryBrassMat);
      bezelSide.position.set(-0.030, 0, sz);
      switchGroup.add(bezelSide);
    }
    for (const sy of [-0.112, 0.112]) {
      for (const sz of [-0.092, 0.092]) {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.008, 8), entryBrassMat);
        screw.rotation.z = Math.PI / 2;
        screw.position.set(-0.033, sy, sz);
        switchGroup.add(screw);
      }
    }
    // Khe ngăn giữa 2 nút công tắc
    const centerDivider = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.18, 0.008), entryWalnutMat);
    centerDivider.position.set(-0.030, 0, 0);
    switchGroup.add(centerDivider);

    // 2 nút công tắc bập bênh (trái -Z = Nút 1 Đèn chùm trần, phải +Z = Nút 2 Đèn sàn sofa), KHÔNG chấm LED
    const buildRocker = (zOff, initialOn, switchId) => {
      const pivot = new THREE.Group();
      pivot.position.set(-0.034, 0, zOff);
      pivot.rotation.z = initialOn ? 0.24 : -0.24;
      const paddle = new THREE.Mesh(createBeveledBox(0.024, 0.132, 0.066, 0.006), rockerMat);
      paddle.position.x = -0.006;
      pivot.add(paddle);
      switchGroup.add(pivot);

      // Hitbox tàng hình nới rộng nhẹ giúp dễ bấm cả khi ở xa trên PC & mobile
      const hitbox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.145), rockerHitboxMat);
      hitbox.position.set(-0.05, 0, zOff * 1.45);
      hitbox.userData.switchId = switchId;
      switchGroup.add(hitbox);
      return { pivot, hitbox };
    };
    const rockerCeiling = buildRocker(-0.044, ceilingLightOn, 'ceiling');
    const rockerFloor = buildRocker(0.044, floorLampOn, 'floor');
    wallSwitchRefs = {
      ceilingPivot: rockerCeiling.pivot,
      floorPivot: rockerFloor.pivot,
      hitboxes: [rockerCeiling.hitbox, rockerFloor.hitbox]
    };

    // B) Bảng móc chìa khóa gỗ óc chó (đặt gọn nhỉnh sang phải & cao hơn công tắc một chút, tách thoáng cây treo đồ)
    const keyBoardGroup = new THREE.Group();
    keyBoardGroup.position.set(switchWallX, 1.94, doorFrameRightZ + 0.84); // z = 6.25
    cabinRoom.add(keyBoardGroup);

    const keyBoard = new THREE.Mesh(createBeveledBox(0.028, 0.21, 0.42, 0.010), entryWalnutMat);
    keyBoard.position.x = -0.014;
    keyBoardGroup.add(keyBoard);
    const keyLedge = new THREE.Mesh(createBeveledBox(0.056, 0.022, 0.44, 0.006), entryWalnutMat);
    keyLedge.position.set(-0.028, 0.098, 0);
    keyBoardGroup.add(keyLedge);
    const keyTrimStrip = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.012, 0.36), entryBrassMat);
    keyTrimStrip.position.set(-0.030, 0.048, 0);
    keyBoardGroup.add(keyTrimStrip);

    const keyBrightBrassMat = new THREE.MeshStandardMaterial({
      color: '#d4b878',
      emissive: '#352810',
      emissiveIntensity: 0.16,
      roughness: 0.36,
      metalness: 0.80
    });
    const keySteelMat = new THREE.MeshStandardMaterial({
      color: '#cfd5dc',
      emissive: '#22262b',
      emissiveIntensity: 0.14,
      roughness: 0.34,
      metalness: 0.82
    });
    const keyCarFobMat = new THREE.MeshStandardMaterial({
      color: '#232326',
      emissive: '#0e0e10',
      emissiveIntensity: 0.10,
      roughness: 0.72,
      metalness: 0.12
    });
    const keyStorageMat = new THREE.MeshStandardMaterial({
      color: '#4e5259',
      emissive: '#181a1e',
      emissiveIntensity: 0.14,
      roughness: 0.46,
      metalness: 0.74
    });
    const tagBurgundyMat = new THREE.MeshStandardMaterial({
      color: '#7a252d',
      emissive: '#301013',
      emissiveIntensity: 0.22,
      roughness: 0.84
    });
    const tagCreamMat = new THREE.MeshStandardMaterial({
      color: '#d4be9e',
      emissive: '#3a2d1f',
      emissiveIntensity: 0.22,
      roughness: 0.86
    });

    const buildHouseKey = () => {
      const g = new THREE.Group();
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.005, 6), keyBrightBrassMat);
      head.rotation.z = Math.PI / 2;
      head.position.y = -0.020;
      g.add(head);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.068, 0.010), keyBrightBrassMat);
      blade.position.set(0, -0.068, 0);
      g.add(blade);
      for (const ty of [-0.056, -0.072, -0.088]) {
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.007, 0.006), keyBrightBrassMat);
        tooth.position.set(0, ty, 0.007);
        g.add(tooth);
      }
      return g;
    };
    const buildCarKey = () => {
      const g = new THREE.Group();
      // Đầu bọc nhựa đen nhám dạng key fob bo tròn + lưỡi thép bạc mảnh
      const fob = new THREE.Mesh(createBeveledBox(0.014, 0.052, 0.032, 0.007), keyCarFobMat);
      fob.position.y = -0.030;
      g.add(fob);
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.010, 0.014), keyStorageMat);
      btn.position.set(0, -0.026, 0);
      g.add(btn);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.064, 0.009), keySteelMat);
      blade.position.set(0, -0.084, 0);
      g.add(blade);
      return g;
    };
    const buildStorageKey = () => {
      const g = new THREE.Group();
      // Chìa khóa kho: dài hơn & dày to hơn rõ rệt, thép xám tối, vòng cổ điển lớn & răng ổ khóa nặng
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 8, 16), keyStorageMat);
      bow.rotation.y = Math.PI / 2;
      bow.position.y = -0.026;
      g.add(bow);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.118, 8), keyStorageMat);
      shaft.position.y = -0.104;
      g.add(shaft);
      const bit = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.032, 0.024), keyStorageMat);
      bit.position.set(0, -0.145, 0.014);
      g.add(bit);
      const notch = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.009, 0.012), keyStorageMat);
      notch.position.set(0, -0.128, 0.012);
      g.add(notch);
      return g;
    };
    const buildLeatherTag = (mat) => {
      const g = new THREE.Group();
      const tag = new THREE.Mesh(createBeveledBox(0.009, 0.084, 0.034, 0.008), mat);
      tag.position.y = -0.048;
      g.add(tag);
      const grommet = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0022, 6, 12), entryBrassMat);
      grommet.rotation.y = Math.PI / 2;
      grommet.position.y = -0.016;
      g.add(grommet);
      return g;
    };

    const mountKeychain = (zOff, tagMat, hasStorageKey) => {
      // Móc đồng thau chữ J bắt khít bảng gỗ
      const hookBack = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 10), entryBrassMat);
      hookBack.rotation.z = Math.PI / 2;
      hookBack.position.set(-0.030, -0.028, zOff);
      keyBoardGroup.add(hookBack);
      const jCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.030, -0.028, zOff),
        new THREE.Vector3(-0.056, -0.030, zOff),
        new THREE.Vector3(-0.068, -0.022, zOff),
        new THREE.Vector3(-0.064, -0.006, zOff)
      ]);
      keyBoardGroup.add(new THREE.Mesh(new THREE.TubeGeometry(jCurve, 12, 0.005, 6, false), entryBrassMat));

      // Khoen tròn đồng thau móc xuyên khít vào móc chữ J
      const ringOrigin = new THREE.Group();
      ringOrigin.position.set(-0.060, -0.046, zOff);
      keyBoardGroup.add(ringOrigin);
      const keyRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0042, 8, 18), entryBrassMat);
      keyRing.rotation.y = Math.PI / 2;
      ringOrigin.add(keyRing);

      const items = [
        { mesh: buildLeatherTag(tagMat), x: -0.016, rotX: -0.24 },
        { mesh: buildHouseKey(), x: -0.004, rotX: -0.04 },
        { mesh: buildCarKey(), x: 0.007, rotX: 0.16 }
      ];
      if (hasStorageKey) {
        items.push({ mesh: buildStorageKey(), x: 0.016, rotX: 0.34 });
      }
      items.forEach((it) => {
        it.mesh.position.set(it.x, -0.018, 0);
        it.mesh.rotation.x = it.rotX;
        ringOrigin.add(it.mesh);
      });
    };
    // Chùm trái (-Z): thẻ đỏ đô + 3 chìa (nhà + xe + kho lớn dày)
    mountKeychain(-0.105, tagBurgundyMat, true);
    // Chùm phải (+Z): thẻ kem be + 2 chìa (nhà + xe, KHÔNG có chìa kho)
    mountKeychain(0.105, tagCreamMat, false);

    // --- Góc treo đồ đôi vợ chồng cạnh cửa vòm (cây treo đứng + đồ đôi + thảm chùi chân + 2 đôi ủng) ---
    const floorY = 0;
    const doorFrameOuterZ = SIDE_DOOR.centerZ + SIDE_DOOR.width * 0.5 + 0.17; // 5.41
    const entryGroup = new THREE.Group();
    coatCornerGroup = entryGroup;
    cabinRoom.add(entryGroup);

    // 1) Cây treo đồ đứng cổ điển bằng gỗ (chân kiềng 4 chấu chạm khít sàn, 6 tay móc 2 tầng)
    const coatRackX = SIDE_DOOR.wallX - 0.88; // 8.92 — cách xa tường phải & phào ngang
    const coatRackZ = Math.max(doorFrameOuterZ + 1.66, 7.08);
    const coatRack = new THREE.Group();
    coatRackGroup = coatRack;
    coatRack.position.set(coatRackX, floorY, coatRackZ);
    entryGroup.add(coatRack);

    const rackWoodMat = new THREE.MeshStandardMaterial({
      map: furnitureTextures.woodTexture,
      color: '#805232',
      emissive: '#382010',
      emissiveIntensity: 0.26,
      roughness: 0.78,
      metalness: 0.04
    });
    const rackBrassMat = new THREE.MeshStandardMaterial({
      color: '#c49d5a',
      emissive: '#3c2a10',
      emissiveIntensity: 0.20,
      roughness: 0.40,
      metalness: 0.62
    });

    // Thân trụ gỗ tiện tròn thon dần lên trên + núm đỉnh
    const poleProfile = [
      new THREE.Vector2(0.0, 0.04),
      new THREE.Vector2(0.088, 0.04),
      new THREE.Vector2(0.095, 0.10),
      new THREE.Vector2(0.068, 0.24),
      new THREE.Vector2(0.056, 0.86),
      new THREE.Vector2(0.068, 0.90),
      new THREE.Vector2(0.052, 0.94),
      new THREE.Vector2(0.046, 1.88),
      new THREE.Vector2(0.062, 1.93),
      new THREE.Vector2(0.044, 1.98),
      new THREE.Vector2(0.038, 2.34),
      new THREE.Vector2(0.054, 2.39),
      new THREE.Vector2(0.042, 2.43),
      new THREE.Vector2(0.052, 2.47),
      new THREE.Vector2(0.0, 2.52)
    ];
    const rackPole = new THREE.Mesh(new THREE.LatheGeometry(poleProfile, 18), rackWoodMat);
    coatRack.add(rackPole);

    // Kiềng 4 chấu gỗ vững chắc (chân đế chạm khít floorY)
    const legShape = new THREE.Shape();
    legShape.moveTo(0.04, 0.36);
    legShape.quadraticCurveTo(0.22, 0.30, 0.33, 0.12);
    legShape.lineTo(0.39, 0.0);
    legShape.lineTo(0.31, 0.0);
    legShape.quadraticCurveTo(0.20, 0.16, 0.04, 0.22);
    legShape.closePath();
    const legGeo = new THREE.ExtrudeGeometry(legShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.008,
      bevelThickness: 0.008
    });
    legGeo.translate(0, 0, -0.0275);
    for (let i = 0; i < 4; i++) {
      const leg = new THREE.Mesh(legGeo, rackWoodMat);
      leg.rotation.y = Math.PI / 4 + i * (Math.PI / 2);
      coatRack.add(leg);
    }

    // Hàm dựng 1 tay móc đồng thau hướng ra góc angleY (0=+X, PI=-X phòng)
    const addRackHook = (y, angleY, reach = 0.24, rise = 0.065) => {
      const hookGroup = new THREE.Group();
      hookGroup.position.set(0, y, 0);
      hookGroup.rotation.y = -angleY;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03, 0, 0),
        new THREE.Vector3(reach * 0.55, rise * 0.28, 0),
        new THREE.Vector3(reach, rise, 0)
      ]);
      const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.015, 7, false), rackBrassMat);
      hookGroup.add(arm);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), rackBrassMat);
      tip.position.set(reach, rise, 0);
      hookGroup.add(tip);
      coatRack.add(hookGroup);
      return new THREE.Vector3(Math.cos(angleY) * reach, y + rise, Math.sin(angleY) * reach);
    };

    // Tầng móc dưới (4 tay: 2 áo khoác mở rộng hai bên + 2 khăn choàng tách rõ ra trước từng áo)
    const hookLeftCoat = addRackHook(1.94, Math.PI + 0.96, 0.30, 0.07);
    const hookRightCoat = addRackHook(1.94, Math.PI - 0.96, 0.30, 0.07);
    const hookLeftScarf = addRackHook(1.96, Math.PI + 0.44, 0.29, 0.06);
    const hookRightScarf = addRackHook(1.96, Math.PI - 0.44, 0.29, 0.06);
    const hookLeftBeanie = addRackHook(2.29, Math.PI + 0.62, 0.22, 0.06);
    const hookRightBeanie = addRackHook(2.29, Math.PI - 0.62, 0.22, 0.06);

    // 2) Bộ đôi áo khoác đỏ đô (chồng lớn/dài hơn ~18%, vợ nhỏ/gọn hơn)
    const createCoatMesh = (scaleW, scaleH, colorHex, collarHex) => {
      const g = new THREE.Group();
      const shape = new THREE.Shape();
      shape.moveTo(-0.23, 0.78);
      shape.quadraticCurveTo(-0.12, 0.86, -0.05, 0.79);
      shape.lineTo(0, 0.72);
      shape.lineTo(0.05, 0.79);
      shape.quadraticCurveTo(0.12, 0.86, 0.23, 0.78);
      shape.lineTo(0.32, 0.34);
      shape.quadraticCurveTo(0.33, 0.24, 0.25, 0.21);
      shape.lineTo(0.20, 0.38);
      shape.lineTo(0.19, 0.02);
      shape.quadraticCurveTo(0, -0.04, -0.19, 0.02);
      shape.lineTo(-0.20, 0.38);
      shape.lineTo(-0.25, 0.21);
      shape.quadraticCurveTo(-0.33, 0.24, -0.32, 0.34);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.08,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.024,
        bevelThickness: 0.018,
        curveSegments: 8
      });
      geo.translate(0, -0.82, -0.04); // Gốc tọa độ nằm tại điểm móc cổ áo
      const mat = new THREE.MeshStandardMaterial({
        map: furnitureTextures.textileTexture,
        color: colorHex,
        emissive: '#421619',
        emissiveIntensity: 0.28,
        roughness: 0.86,
        metalness: 0
      });
      const body = new THREE.Mesh(geo, mat);
      body.scale.set(scaleW, scaleH, 1);
      g.add(body);
      const collarShape = new THREE.Shape();
      collarShape.moveTo(-0.14, 0.0);
      collarShape.lineTo(0, -0.17);
      collarShape.lineTo(0.14, 0.0);
      collarShape.closePath();
      const collar = new THREE.Mesh(
        new THREE.ShapeGeometry(collarShape),
        new THREE.MeshStandardMaterial({ color: collarHex, roughness: 0.84, metalness: 0, side: THREE.DoubleSide })
      );
      collar.scale.set(scaleW, scaleH, 1);
      collar.position.set(0, -0.02, 0.062);
      g.add(collar);
      return g;
    };
    const leftCoat = createCoatMesh(1.00, 1.04, '#7a252d', '#52191f');
    leftCoat.position.copy(hookLeftCoat).add(new THREE.Vector3(0, -0.02, -0.03));
    leftCoat.rotation.y = -Math.PI / 2 - 0.10;
    coatRack.add(leftCoat);

    const rightCoat = createCoatMesh(1.00, 1.04, '#7a252d', '#52191f');
    rightCoat.position.copy(hookRightCoat).add(new THREE.Vector3(0, -0.02, 0.03));
    rightCoat.rotation.y = -Math.PI / 2 + 0.10;
    coatRack.add(rightCoat);

    // 3) Hai khăn choàng kích thước 1:1 đảo màu (trái: be/kem; phải: đỏ đô sáng sọc kem mảnh để nổi rõ khỏi áo)
    const createScarfTexture = (bgHex, stripeA, stripeB, thickA, thickB) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = stripeA;
      ctx.lineWidth = thickA;
      for (let y = 16; y < 256; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.strokeStyle = stripeB;
      ctx.lineWidth = thickB;
      for (let x = 14; x < 256; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(1.5, 2.5);
      return tex;
    };
    const creamScarfMat = new THREE.MeshStandardMaterial({
      map: createScarfTexture('#cab291', 'rgba(110, 62, 38, 0.34)', 'rgba(238, 224, 198, 0.44)', 8, 5),
      color: '#d4be9e',
      emissive: '#473422',
      emissiveIntensity: 0.24,
      roughness: 0.86
    });
    const burgundyScarfMat = new THREE.MeshStandardMaterial({
      map: createScarfTexture('#98343d', 'rgba(236, 218, 190, 0.68)', 'rgba(220, 194, 156, 0.42)', 7, 4),
      color: '#b84c55',
      emissive: '#4a1b1f',
      emissiveIntensity: 0.26,
      roughness: 0.84
    });
    const fringeMat = new THREE.MeshStandardMaterial({
      color: '#dfd0b4',
      emissive: '#382c1e',
      emissiveIntensity: 0.18,
      roughness: 0.88
    });
    const createDrapedScarf = (anchor, mat, sideSign, length, radius) => {
      const g = new THREE.Group();
      const pts = [
        new THREE.Vector3(anchor.x, anchor.y + 0.01, anchor.z),
        new THREE.Vector3(anchor.x - 0.075, anchor.y - length * 0.14, anchor.z + sideSign * 0.04),
        new THREE.Vector3(anchor.x - 0.105, anchor.y - length * 0.56, anchor.z + sideSign * 0.06),
        new THREE.Vector3(anchor.x - 0.095, anchor.y - length, anchor.z + sideSign * 0.075)
      ];
      const backPts = [
        new THREE.Vector3(anchor.x, anchor.y + 0.01, anchor.z),
        new THREE.Vector3(anchor.x + 0.02, anchor.y - length * 0.20, anchor.z + sideSign * 0.02),
        new THREE.Vector3(anchor.x + 0.03, anchor.y - length * 0.72, anchor.z + sideSign * 0.03)
      ];
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, radius, 8, false), mat));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(backPts), 16, radius * 0.86, 8, false), mat));
      const end = pts[pts.length - 1];
      for (let i = -1; i <= 1; i++) {
        const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.007, 0.072, 5), fringeMat);
        fringe.position.set(end.x + i * 0.022, end.y - 0.034, end.z);
        g.add(fringe);
      }
      return g;
    };
    coatRack.add(createDrapedScarf(hookLeftScarf, creamScarfMat, -1, 0.78, 0.046));
    coatRack.add(createDrapedScarf(hookRightScarf, burgundyScarfMat, 1, 0.78, 0.046));

    // 4) Hai mũ len đôi kích thước 1:1 đảo màu (trái: đỏ đô + vành/pom kem; phải: kem + vành/pom đỏ đô)
    const createBeanie = (scale, crownHex, brimHex) => {
      const g = new THREE.Group();
      const crownMat = new THREE.MeshStandardMaterial({
        map: furnitureTextures.textileTexture,
        color: crownHex,
        emissive: crownHex === '#7a252d' ? '#361316' : '#3a2d20',
        emissiveIntensity: 0.22,
        roughness: 0.86
      });
      const brimMat = new THREE.MeshStandardMaterial({
        map: furnitureTextures.textileTexture,
        color: brimHex,
        emissive: brimHex === '#7a252d' ? '#361316' : '#3a2d20',
        emissiveIntensity: 0.22,
        roughness: 0.88
      });
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), crownMat);
      crown.scale.set(1, 1.18, 0.92);
      g.add(crown);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.032, 8, 18), brimMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.y = -0.025;
      g.add(brim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), brimMat);
      pom.position.set(0, 0.15, 0);
      g.add(pom);
      g.scale.setScalar(scale);
      return g;
    };
    const leftBeanie = createBeanie(0.96, '#7a252d', '#d4be9e');
    leftBeanie.position.copy(hookLeftBeanie).add(new THREE.Vector3(-0.02, -0.02, 0));
    leftBeanie.rotation.z = 0.20;
    leftBeanie.rotation.x = 0.16;
    coatRack.add(leftBeanie);

    const rightBeanie = createBeanie(0.96, '#d4be9e', '#7a252d');
    rightBeanie.position.copy(hookRightBeanie).add(new THREE.Vector3(-0.02, -0.02, 0));
    rightBeanie.rotation.z = 0.20;
    rightBeanie.rotation.x = -0.16;
    coatRack.add(rightBeanie);

    addContactShadow(cabinRoom, coatRackX, coatRackZ, 1.05, 1.05);

    // 5) Tấm thảm chùi chân nhỏ dệt thừng/vải nâu be ấm chạm khít sàn (không Z-fighting)
    const matCanvas = document.createElement('canvas');
    matCanvas.width = 256;
    matCanvas.height = 256;
    const matCtx = matCanvas.getContext('2d');
    matCtx.fillStyle = '#8b6e50';
    matCtx.fillRect(0, 0, 256, 256);
    const matRng = createSeededRandom(5107);
    for (let y = 0; y < 256; y += 6) {
      matCtx.fillStyle = y % 12 === 0 ? 'rgba(60, 40, 24, 0.22)' : 'rgba(220, 194, 158, 0.18)';
      matCtx.fillRect(0, y, 256, 3);
    }
    for (let i = 0; i < 900; i++) {
      matCtx.fillStyle = matRng() > 0.5 ? 'rgba(235, 210, 175, 0.08)' : 'rgba(42, 26, 16, 0.10)';
      matCtx.fillRect(matRng() * 256, matRng() * 256, 3, 2);
    }
    matCtx.strokeStyle = '#533824';
    matCtx.lineWidth = 18;
    matCtx.strokeRect(9, 9, 238, 238);
    matCtx.strokeStyle = 'rgba(218, 190, 152, 0.45)';
    matCtx.lineWidth = 3;
    matCtx.strokeRect(24, 24, 208, 208);
    const doormatTex = new THREE.CanvasTexture(matCanvas);
    doormatTex.colorSpace = THREE.SRGBColorSpace;
    const doormatMat = new THREE.MeshStandardMaterial({
      map: doormatTex,
      emissive: '#332215',
      emissiveIntensity: 0.22,
      roughness: 0.88,
      metalness: 0
    });
    bootsMatGroup = new THREE.Group();
    entryGroup.add(bootsMatGroup);
    const doormatX = SIDE_DOOR.wallX - 1.00;
    const doormatZ = 6.02;
    const doormatMesh = new THREE.Mesh(createBeveledBox(1.06, 0.022, 1.44, 0.012), doormatMat);
    doormatMesh.position.set(doormatX, floorY + 0.015, doormatZ);
    bootsMatGroup.add(doormatMesh);
    entryGroup.updateMatrixWorld(true);
    const doormatTopY = new THREE.Box3().setFromObject(doormatMesh).max.y;

    // 6) Hai đôi ủng nâu cổ lông kem đặt khít trên mặt thảm (chồng lớn hơn bên trái, vợ nhỏ hơn ~18% bên phải)
    const bootShape = new THREE.Shape();
    bootShape.moveTo(-0.12, 0.64);
    bootShape.lineTo(0.04, 0.64);
    bootShape.lineTo(0.05, 0.24);
    bootShape.quadraticCurveTo(0.08, 0.16, -0.06, 0.13);
    bootShape.lineTo(-0.34, 0.10);
    bootShape.quadraticCurveTo(-0.42, 0.08, -0.39, 0.02);
    bootShape.lineTo(0.06, 0.02);
    bootShape.quadraticCurveTo(0.14, 0.045, 0.14, 0.13);
    bootShape.lineTo(0.11, 0.24);
    bootShape.lineTo(0.10, 0.64);
    bootShape.closePath();
    const bootGeometry = new THREE.ExtrudeGeometry(bootShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.022,
      bevelThickness: 0.018,
      curveSegments: 8
    });
    const bootMaterial = new THREE.MeshStandardMaterial({
      color: '#4c2a18',
      emissive: '#26140b',
      emissiveIntensity: 0.14,
      roughness: 0.84
    });
    const bootFur = new THREE.MeshStandardMaterial({
      map: furnitureTextures.textileTexture,
      color: '#cfb99c',
      emissive: '#4d3724',
      emissiveIntensity: 0.14,
      roughness: 0.90
    });
    const placeBootPair = (centerZ, scale, toeSpreadRad) => {
      for (let i = 0; i < 2; i++) {
        const boot = new THREE.Group();
        const offsetZ = (i === 0 ? -0.115 : 0.115) * scale;
        boot.scale.setScalar(scale);
        boot.rotation.y = (i === 0 ? -toeSpreadRad : toeSpreadRad);
        boot.add(new THREE.Mesh(bootGeometry, bootMaterial));
        const cuff = new THREE.Mesh(createBeveledBox(0.18, 0.125, 0.225, 0.04), bootFur);
        cuff.position.set(-0.032, 0.61, 0.09);
        boot.add(cuff);
        boot.position.set(doormatX + 0.08 + (i === 0 ? -0.02 : 0.02), doormatTopY, centerZ + offsetZ);
        bootsMatGroup.add(boot);
        boot.updateMatrixWorld(true);
        const bootBox = new THREE.Box3().setFromObject(boot);
        boot.position.y += (doormatTopY - bootBox.min.y) + 0.001;
      }
    };
    placeBootPair(doormatZ - 0.29, 0.94, 0.085); // Đôi trái (1:1)
    placeBootPair(doormatZ + 0.29, 0.94, 0.085); // Đôi phải (1:1)
    addContactShadow(cabinRoom, doormatX, doormatZ, 1.28, 1.56);

    // --- Tách riêng material bằng .clone() cho toàn bộ cụm cây treo đồ + thảm/bốt để không làm sáng lây đồ khác ---
    const coatCornerMatMap = new Map();
    const coatCornerEmissiveEntries = [];
    const coatCornerLightTargets = [coatRackGroup, bootsMatGroup];
    for (let gIdx = 0; gIdx < coatCornerLightTargets.length; gIdx++) {
      coatCornerLightTargets[gIdx].traverse((child) => {
        if (!child.isMesh || !child.material || !child.material.isMeshStandardMaterial) return;
        const origMat = child.material;
        let cloned = coatCornerMatMap.get(origMat);
        if (!cloned) {
          cloned = origMat.clone();
          coatCornerMatMap.set(origMat, cloned);
          let role = 'wood_leather';
          let emissiveHex = '#4a321f';
          let offIntensity = 0.22;
          let onIntensity = 0.06;
          if (origMat === rackBrassMat) {
            role = 'brass_hook';
            emissiveHex = '#4a321f';
            offIntensity = 0.20;
            onIntensity = 0.06;
          } else if (origMat === rackWoodMat) {
            role = 'rack_wood';
            emissiveHex = '#4a321f';
            offIntensity = 0.22;
            onIntensity = 0.06;
          } else if (origMat === bootMaterial) {
            role = 'boot_leather';
            emissiveHex = '#4a321f';
            offIntensity = 0.22;
            onIntensity = 0.06;
          } else if (origMat === doormatMat) {
            role = 'doormat';
            emissiveHex = '#5c472c';
            offIntensity = 0.22;
            onIntensity = 0.06;
          } else if (origMat === fringeMat) {
            role = 'scarf_fringe';
            emissiveHex = '#5c472c';
            offIntensity = 0.22;
            onIntensity = 0.05;
          } else if (origMat === bootFur) {
            role = 'boot_fur';
            emissiveHex = '#5c472c';
            offIntensity = 0.24;
            onIntensity = 0.06;
          } else if (origMat === creamScarfMat) {
            role = 'scarf_cream';
            emissiveHex = '#5c472c';
            offIntensity = 0.24;
            onIntensity = 0.06;
          } else if (origMat === burgundyScarfMat) {
            role = 'scarf_burgundy';
            emissiveHex = '#5a2228';
            offIntensity = 0.27;
            onIntensity = 0.06;
          } else {
            const hex = '#' + cloned.color.getHexString();
            if (hex === '#52191f') {
              role = 'coat_collar';
              emissiveHex = '#5a2228';
              offIntensity = 0.22;
              onIntensity = 0.05;
            } else if (hex === '#7a252d' || hex === '#b84c55') {
              role = 'burgundy_wool';
              emissiveHex = '#5a2228';
              offIntensity = 0.27;
              onIntensity = 0.06;
            } else {
              role = 'cream_wool';
              emissiveHex = '#5c472c';
              offIntensity = 0.24;
              onIntensity = 0.06;
            }
          }
          cloned.emissive.set(emissiveHex);
          cloned.emissiveIntensity = offIntensity;
          cloned.needsUpdate = true;
          coatCornerEmissiveEntries.push({ mat: cloned, role, emissiveHex, offIntensity, onIntensity });
        }
        child.material = cloned;
      });
    }
    coatCornerGroup.userData.coatCornerEmissiveEntries = coatCornerEmissiveEntries;
    setCoatCornerCeilingLight = (ceilingBlend) => {
      const b = typeof ceilingBlend === 'boolean' ? (ceilingBlend ? 1 : 0) : clamp(ceilingBlend, 0, 1);
      for (let i = 0; i < coatCornerEmissiveEntries.length; i++) {
        const entry = coatCornerEmissiveEntries[i];
        entry.mat.emissiveIntensity = THREE.MathUtils.lerp(entry.offIntensity, entry.onIntensity, b);
      }
    };
    setCoatCornerCeilingLight(ceilingLightOn ? 1 : 0);

    const warmDoorGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: furnitureTextures.warmGlow,
      color: '#ffb85a',
      transparent: true,
      opacity: 0.15,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    }));
    warmDoorGlow.position.set(SIDE_DOOR.wallX - 0.30, 2.08, SIDE_DOOR.centerZ);
    warmDoorGlow.scale.set(1.25, 2.0, 1);
    cabinRoom.add(warmDoorGlow);

    const safeBaseY = 1.30;
    const safeBodyHeight = 1.18;
    const safeBodyWidth = 1.42;
    const safeBodyDepth = 0.78;
    const safeDoorWidth = 1.12;
    const safeDoorHeight = 1.04;
    const safeInnerWidth = 1.04;
    const safeInnerBottom = 1.34;
    const safeInnerTop = 2.38;
    const safeDividerY = 1.86;
    const safeDividerThickness = 0.04;
    const safeDepthCenterX = -0.38;
    const safeLowerFloorY = safeInnerBottom + 0.024;
    const safeMiddleShelfTopY = safeDividerY + safeDividerThickness * 0.5 + 0.004;
    safeCompartmentLayout = {
      centerX: safeDepthCenterX,
      lowerShelfTopY: safeMiddleShelfTopY,
      upperShelfTopY: safeMiddleShelfTopY,
      lowerFloorY: safeLowerFloorY,
      width: safeInnerWidth
    };

    safeRoot = new THREE.Group();
    safeRoot.position.set(SAFE_CABINET.wallX, 0, SAFE_CABINET.centerZ);
    cabinRoom.add(safeRoot);

    const safeMetalCanvas = document.createElement('canvas');
    safeMetalCanvas.width = 512;
    safeMetalCanvas.height = 512;
    const safeMetalCtx = safeMetalCanvas.getContext('2d');
    const safeMetalGradient = safeMetalCtx.createLinearGradient(0, 0, 512, 512);
    safeMetalGradient.addColorStop(0, '#392f29');
    safeMetalGradient.addColorStop(0.48, '#221c19');
    safeMetalGradient.addColorStop(1, '#30251f');
    safeMetalCtx.fillStyle = safeMetalGradient;
    safeMetalCtx.fillRect(0, 0, 512, 512);
    const safeMetalRand = createSeededRandom(739142);
    for (let i = 0; i < 6200; i++) {
      const shade = safeMetalRand() > 0.5 ? 218 : 8;
      const alpha = 0.025 + safeMetalRand() * 0.075;
      safeMetalCtx.fillStyle = `rgba(${shade}, ${shade * 0.82}, ${shade * 0.68}, ${alpha})`;
      const size = 0.5 + safeMetalRand() * 2.0;
      safeMetalCtx.beginPath();
      safeMetalCtx.ellipse(
        safeMetalRand() * 512,
        safeMetalRand() * 512,
        size * 1.3,
        size,
        safeMetalRand() * Math.PI,
        0,
        Math.PI * 2
      );
      safeMetalCtx.fill();
    }
    const safeMetalTexture = new THREE.CanvasTexture(safeMetalCanvas);
    safeMetalTexture.colorSpace = THREE.SRGBColorSpace;
    const safeMetal = new THREE.MeshStandardMaterial({
      map: safeMetalTexture,
      color: '#b2a08c',
      emissive: '#3a251b',
      emissiveIntensity: 0.12,
      metalness: 0.54,
      roughness: 0.60
    });

    const velvetCanvas = document.createElement('canvas');
    velvetCanvas.width = 256;
    velvetCanvas.height = 256;
    const velvetCtx = velvetCanvas.getContext('2d');
    velvetCtx.fillStyle = '#57242d';
    velvetCtx.fillRect(0, 0, 256, 256);
    const velvetRand = createSeededRandom(615);
    for (let i = 0; i < 2800; i++) {
      const shade = velvetRand() > 0.52 ? 210 : 17;
      velvetCtx.fillStyle = `rgba(${shade}, ${shade * 0.65}, ${shade * 0.60}, ${0.025 + velvetRand() * 0.075})`;
      velvetCtx.fillRect(velvetRand() * 256, velvetRand() * 256, 1 + velvetRand() * 2, 1 + velvetRand() * 2);
    }
    const velvetTexture = new THREE.CanvasTexture(velvetCanvas);
    velvetTexture.colorSpace = THREE.SRGBColorSpace;
    const safeVelvet = new THREE.MeshStandardMaterial({
      map: velvetTexture,
      color: '#c19b91',
      emissive: '#2a1010',
      emissiveIntensity: 0.08,
      roughness: 0.96,
      metalness: 0.01,
      side: THREE.DoubleSide
    });
    const safeBrass = new THREE.MeshStandardMaterial({
      color: '#c19552',
      emissive: '#4d3518',
      emissiveIntensity: 0.42,
      metalness: 0.78,
      roughness: 0.30
    });

    const safeOuterCenterY = safeBaseY + safeBodyHeight * 0.5;
    const safeBackX = -safeBodyDepth + 0.02;
    const safeSideX = safeBackX * 0.5;
    const safeBodySideWidth = safeBodyWidth * 0.5;
    makeBox(safeRoot, [0.07, safeBodyHeight, safeBodyWidth], safeMetal,
      [safeBackX, safeOuterCenterY, 0]);
    for (const z of [-safeBodySideWidth + 0.03, safeBodySideWidth - 0.03]) {
      makeBox(safeRoot, [safeBodyDepth, safeBodyHeight, 0.06], safeMetal,
        [safeSideX, safeOuterCenterY, z]);
    }
    for (const y of [safeBaseY + 0.03, safeBaseY + safeBodyHeight - 0.03]) {
      makeBox(safeRoot, [safeBodyDepth, 0.06, safeBodyWidth], safeMetal,
        [safeSideX, y, 0]);
    }

    const safeCavityDepth = 0.68;
    const safeCavityX = -safeCavityDepth * 0.5 - 0.015;
    const safeSideZ = safeInnerWidth * 0.5 + 0.012;
    const safeCavityHeight = safeInnerTop - safeInnerBottom;
    const safeCavityCenterY = (safeInnerBottom + safeInnerTop) * 0.5;
    const safeCavityWall = new THREE.MeshStandardMaterial({
      color: '#34241f',
      emissive: '#24130f',
      emissiveIntensity: 0.08,
      roughness: 0.88,
      metalness: 0.42
    });
    makeBox(safeRoot, [safeCavityDepth, safeCavityHeight, 0.045], safeCavityWall,
      [safeCavityX, safeCavityCenterY, -safeSideZ]);
    makeBox(safeRoot, [safeCavityDepth, safeCavityHeight, 0.045], safeCavityWall,
      [safeCavityX, safeCavityCenterY, safeSideZ]);
    for (const y of [safeInnerBottom, safeInnerTop]) {
      makeBox(safeRoot, [safeCavityDepth, 0.045, safeInnerWidth], safeCavityWall,
        [safeCavityX, y, 0]);
    }
    makeBox(safeRoot, [0.045, safeCavityHeight, safeInnerWidth], safeCavityWall,
      [safeBackX + 0.055, safeCavityCenterY, 0]);
    makeBox(safeRoot, [safeCavityDepth, safeDividerThickness, safeInnerWidth + 0.035], safeMetal,
      [safeCavityX, safeDividerY, 0]);

    const safeBackLiner = new THREE.Mesh(new THREE.PlaneGeometry(safeInnerWidth - 0.07, safeCavityHeight - 0.08), safeVelvet);
    safeBackLiner.rotation.y = Math.PI / 2;
    safeBackLiner.position.set(safeBackX + 0.082, safeCavityCenterY, 0);
    safeRoot.add(safeBackLiner);
    const safeFloorLiner = new THREE.Mesh(new THREE.PlaneGeometry(safeCavityDepth - 0.08, safeInnerWidth - 0.07), safeVelvet);
    safeFloorLiner.rotation.x = -Math.PI / 2;
    safeFloorLiner.position.set(safeCavityX, safeInnerBottom + 0.024, 0);
    safeRoot.add(safeFloorLiner);
    const safeShelfLiner = new THREE.Mesh(new THREE.PlaneGeometry(safeCavityDepth - 0.08, safeInnerWidth - 0.07), safeVelvet);
    safeShelfLiner.rotation.x = -Math.PI / 2;
    safeShelfLiner.position.set(safeCavityX, safeCompartmentLayout.lowerShelfTopY, 0);
    safeRoot.add(safeShelfLiner);
    for (const [z, rotationY] of [
      [-safeSideZ + 0.025, 0],
      [safeSideZ - 0.025, Math.PI]
    ]) {
      const sideLiner = new THREE.Mesh(new THREE.PlaneGeometry(safeCavityDepth - 0.08, safeCavityHeight - 0.08), safeVelvet);
      sideLiner.position.set(safeCavityX, safeCavityCenterY, z);
      sideLiner.rotation.y = rotationY;
      safeRoot.add(sideLiner);
    }

    const safeBezelX = 0.035;
    const safeFrameHeight = SAFE_CABINET.openingHeight;
    const safeFrameCenterY = SAFE_CABINET.openingBottomY + safeFrameHeight * 0.5;
    for (const z of [-SAFE_CABINET.openingWidth * 0.5 + 0.035, SAFE_CABINET.openingWidth * 0.5 - 0.035]) {
      makeBox(safeRoot, [0.10, safeFrameHeight, 0.07], safeBrass,
        [safeBezelX, safeFrameCenterY, z]);
    }
    for (const y of [SAFE_CABINET.openingBottomY + 0.035, SAFE_CABINET.openingBottomY + safeFrameHeight - 0.035]) {
      makeBox(safeRoot, [0.10, 0.07, SAFE_CABINET.openingWidth], safeBrass,
        [safeBezelX, y, 0]);
    }
    const bezelInset = new THREE.MeshStandardMaterial({
      color: '#34271d',
      metalness: 0.56,
      roughness: 0.52
    });
    for (const z of [-safeInnerWidth * 0.5 - 0.025, safeInnerWidth * 0.5 + 0.025]) {
      makeBox(safeRoot, [0.055, 1.06, 0.025], bezelInset,
        [0.018, safeFrameCenterY, z]);
    }

    const safeDoorCanvas = document.createElement('canvas');
    safeDoorCanvas.width = 512;
    safeDoorCanvas.height = 512;
    const safeDoorCtx = safeDoorCanvas.getContext('2d');
    safeDoorCtx.drawImage(safeMetalCanvas, 0, 0);
    safeDoorCtx.strokeStyle = 'rgba(190, 151, 92, 0.30)';
    safeDoorCtx.lineWidth = 8;
    safeDoorCtx.strokeRect(32, 32, 448, 448);
    safeDoorCtx.strokeStyle = 'rgba(8, 6, 5, 0.55)';
    safeDoorCtx.lineWidth = 3;
    safeDoorCtx.strokeRect(48, 48, 416, 416);
    safeDoorCtx.beginPath();
    safeDoorCtx.arc(256, 256, 110, 0, Math.PI * 2);
    safeDoorCtx.strokeStyle = 'rgba(181, 138, 72, 0.24)';
    safeDoorCtx.lineWidth = 7;
    safeDoorCtx.stroke();
    const safeDoorTexture = new THREE.CanvasTexture(safeDoorCanvas);
    safeDoorTexture.colorSpace = THREE.SRGBColorSpace;
    const safeDoorMaterial = new THREE.MeshStandardMaterial({
      map: safeDoorTexture,
      color: '#b2a08c',
      emissive: '#3a251b',
      emissiveIntensity: 0.12,
      metalness: 0.54,
      roughness: 0.60,
      side: THREE.DoubleSide
    });
    safeDoorRoot = new THREE.Group();
    safeDoorRoot.position.set(-0.02, 0, -safeDoorWidth * 0.5);
    safeDoorRoot.rotation.y = Math.PI / 2;
    safeRoot.add(safeDoorRoot);
    safeDoorPivot = new THREE.Group();
    safeDoorPivot.position.y = SAFE_CABINET.openingBottomY + 0.08;
    safeDoorRoot.add(safeDoorPivot);
    const safeDoorShape = new THREE.Shape();
    safeDoorShape.moveTo(-safeDoorWidth, 0);
    safeDoorShape.lineTo(0, 0);
    safeDoorShape.lineTo(0, safeDoorHeight);
    safeDoorShape.lineTo(-safeDoorWidth, safeDoorHeight);
    safeDoorShape.closePath();
    const safeDoorGeometry = new THREE.ExtrudeGeometry(safeDoorShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      curveSegments: 4
    });
    safeDoorPivot.add(new THREE.Mesh(safeDoorGeometry, safeDoorMaterial));

    for (const y of [0.18, safeDoorHeight - 0.18]) {
      const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.12, 12), safeBrass);
      hinge.position.set(-0.018, y, 0.064);
      safeDoorPivot.add(hinge);
      const hingeCap = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), safeBrass);
      hingeCap.position.set(-0.018, y + 0.07, 0.064);
      safeDoorPivot.add(hingeCap);
    }

    const safeNumberCanvas = document.createElement('canvas');
    const safeTextureMaxSize = renderer.capabilities.maxTextureSize || 4096;
    safeNumberCanvas.width = Math.min(16384, safeTextureMaxSize);
    const safeRollerRadius = 0.285;
    const safeRollerHeight = 0.12;
    const safeRollerArcLength = safeRollerRadius * Math.PI * 2 / 3;
    safeNumberCanvas.height = Math.max(
      32,
      Math.round(safeNumberCanvas.width * SAFE_RING_REPEAT * safeRollerHeight / safeRollerArcLength)
    );
    const safeNumberCtx = safeNumberCanvas.getContext('2d');
    safeNumberCtx.fillStyle = '#221914';
    safeNumberCtx.fillRect(0, 0, safeNumberCanvas.width, safeNumberCanvas.height);
    safeNumberCtx.textAlign = 'center';
    safeNumberCtx.textBaseline = 'middle';
    safeNumberCtx.direction = 'ltr';
    const safeSlotWidth = safeNumberCanvas.width / 100;
    for (let number = 0; number < 100; number++) {
      const label = String(number).padStart(2, '0');
      let fontSize = Math.floor(Math.min(safeNumberCanvas.height, safeSlotWidth) * 0.78);
      safeNumberCtx.font = `bold ${fontSize}px Georgia, "Times New Roman", serif`;
      while (safeNumberCtx.measureText(label).width > safeSlotWidth * 0.86 && fontSize > 16) {
        fontSize -= 1;
        safeNumberCtx.font = `bold ${fontSize}px Georgia, "Times New Roman", serif`;
      }
      safeNumberCtx.fillStyle = '#e8cfa0';
      safeNumberCtx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      safeNumberCtx.shadowBlur = Math.max(1, fontSize * 0.04);
      safeNumberCtx.fillText(
        label,
        (number + 0.5) * safeSlotWidth,
        safeNumberCanvas.height * 0.5
      );
    }
    safeNumberCtx.shadowBlur = 0;
    safeNumberCtx.strokeStyle = '#6a4f2d';
    safeNumberCtx.lineWidth = Math.max(2, Math.round(safeSlotWidth * 0.04));
    for (let slot = 0; slot < 100; slot++) {
      const x = slot * safeSlotWidth;
      safeNumberCtx.beginPath();
      safeNumberCtx.moveTo(x, 0);
      safeNumberCtx.lineTo(x, safeNumberCanvas.height);
      safeNumberCtx.stroke();
    }
    const safeNumberTexture = new THREE.CanvasTexture(safeNumberCanvas);
    safeNumberTexture.colorSpace = THREE.SRGBColorSpace;
    safeNumberTexture.wrapS = THREE.RepeatWrapping;
    safeNumberTexture.wrapT = THREE.ClampToEdgeWrapping;
    safeNumberTexture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

    const safeKnurlCanvas = document.createElement('canvas');
    safeKnurlCanvas.width = 256;
    safeKnurlCanvas.height = 64;
    const safeKnurlCtx = safeKnurlCanvas.getContext('2d');
    safeKnurlCtx.fillStyle = '#8f6c39';
    safeKnurlCtx.fillRect(0, 0, 256, 64);
    for (let x = -64; x < 320; x += 8) {
      safeKnurlCtx.strokeStyle = x % 16 === 0 ? '#3d2c19' : '#c09a58';
      safeKnurlCtx.lineWidth = 2;
      safeKnurlCtx.beginPath();
      safeKnurlCtx.moveTo(x, 0);
      safeKnurlCtx.lineTo(x + 64, 64);
      safeKnurlCtx.stroke();
    }
    const safeKnurlTexture = new THREE.CanvasTexture(safeKnurlCanvas);
    safeKnurlTexture.colorSpace = THREE.SRGBColorSpace;
    safeKnurlTexture.wrapS = THREE.RepeatWrapping;
    const safeKnurlMaterial = new THREE.MeshStandardMaterial({
      map: safeKnurlTexture,
      color: '#b58a48',
      metalness: 0.72,
      roughness: 0.36
    });
    const safeRollerNumbers = new THREE.MeshBasicMaterial({
      color: '#f0f0f0',
      map: safeNumberTexture,
      toneMapped: true,
      side: THREE.DoubleSide
    });
    const safeLockDark = new THREE.MeshStandardMaterial({
      color: '#211a15',
      emissive: '#120d09',
      emissiveIntensity: 0.10,
      metalness: 0.62,
      roughness: 0.60
    });
    const safeLockMarker = new THREE.MeshBasicMaterial({
      color: '#c94032',
      toneMapped: true,
      side: THREE.DoubleSide
    });
    const safeLockReadLine = new THREE.MeshBasicMaterial({
      color: '#d1a45c',
      toneMapped: true,
      side: THREE.DoubleSide
    });
    const safeLockDivider = new THREE.MeshBasicMaterial({
      color: '#a9824b',
      toneMapped: true,
      side: THREE.DoubleSide
    });
    const safeWindowGradientCanvas = document.createElement('canvas');
    safeWindowGradientCanvas.width = 256;
    safeWindowGradientCanvas.height = 16;
    const safeWindowGradientCtx = safeWindowGradientCanvas.getContext('2d');
    const safeWindowGradient = safeWindowGradientCtx.createLinearGradient(0, 0, 256, 0);
    safeWindowGradient.addColorStop(0, 'rgba(7, 5, 3, 0.45)');
    safeWindowGradient.addColorStop(0.20, 'rgba(7, 5, 3, 0.40)');
    safeWindowGradient.addColorStop(0.40, 'rgba(7, 5, 3, 0)');
    safeWindowGradient.addColorStop(0.60, 'rgba(7, 5, 3, 0)');
    safeWindowGradient.addColorStop(0.80, 'rgba(7, 5, 3, 0.40)');
    safeWindowGradient.addColorStop(1, 'rgba(7, 5, 3, 0.45)');
    safeWindowGradientCtx.fillStyle = safeWindowGradient;
    safeWindowGradientCtx.fillRect(0, 0, 256, 16);
    const safeWindowGradientTexture = new THREE.CanvasTexture(safeWindowGradientCanvas);
    safeWindowGradientTexture.colorSpace = THREE.SRGBColorSpace;
    const safeWindowGradientMaterial = new THREE.MeshBasicMaterial({
      map: safeWindowGradientTexture,
      transparent: true,
      depthWrite: false,
      toneMapped: true,
      side: THREE.DoubleSide
    });
    const safeHitboxMaterial = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    safeLockGroup = new THREE.Group();
    safeLockGroup.position.set(-0.39, safeDoorHeight * 0.52, 0.105);
    safeDoorPivot.add(safeLockGroup);
    const safeLockBacking = new THREE.Mesh(
      createBeveledBox(0.64, 0.51, 0.045, 0.014),
      safeLockDark
    );
    safeLockGroup.add(safeLockBacking);
    for (const x of [-0.295, 0.295]) {
      const rail = new THREE.Mesh(createBeveledBox(0.05, 0.50, 0.055, 0.010), safeBrass);
      rail.position.set(x, 0, 0.32);
      safeLockGroup.add(rail);
    }
    for (const y of [-0.23, 0.23]) {
      const rail = new THREE.Mesh(createBeveledBox(0.64, 0.052, 0.055, 0.010), safeBrass);
      rail.position.set(0, y, 0.32);
      safeLockGroup.add(rail);
    }
    const ringCenters = [0.145, 0, -0.145];
    safeRingHitboxes = [];
    safeRingTextures = [];
    ringCenters.forEach((y, index) => {
      const texture = safeNumberTexture.clone();
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.ClampToEdgeWrapping;
      texture.repeat.set(SAFE_RING_REPEAT, 1);
      texture.offset.set(getSafeRingOffset(safeState.ringValues[index]), 0);
      texture.needsUpdate = true;
      safeRingTextures.push(texture);
      const numberMaterial = safeRollerNumbers.clone();
      numberMaterial.map = texture;
      numberMaterial.needsUpdate = true;
      const roller = new THREE.Group();
      roller.position.set(0, y, 0.045);
      safeLockGroup.add(roller);
      const surface = new THREE.Mesh(
        new THREE.CylinderGeometry(
          safeRollerRadius,
          safeRollerRadius,
          safeRollerHeight,
          72,
          1,
          true,
          -Math.PI / 3,
          Math.PI * 2 / 3
        ),
        numberMaterial
      );
      roller.add(surface);
      for (const rimY of [-0.056, 0.056]) {
        const knurledRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.278, 0.012, 7, 48),
          safeKnurlMaterial
        );
        knurledRim.rotation.x = Math.PI / 2;
        knurledRim.position.set(0, rimY, 0.045);
        roller.add(knurledRim);
      }
      const markerShape = new THREE.Shape();
      markerShape.moveTo(-0.018, 0.012);
      markerShape.lineTo(0.018, 0.012);
      markerShape.lineTo(0, -0.012);
      markerShape.closePath();
      const markerGeometry = new THREE.ShapeGeometry(markerShape);
      for (const [markerY, rotation] of [
        [y + 0.048, 0],
        [y - 0.048, Math.PI]
      ]) {
        const marker = new THREE.Mesh(markerGeometry, safeLockMarker);
        marker.position.set(0, markerY, 0.385);
        marker.rotation.z = rotation;
        safeLockGroup.add(marker);
      }
      const hitbox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 0.12), safeHitboxMaterial);
      hitbox.position.set(0, y, 0.40);
      safeLockGroup.add(hitbox);
      safeRingHitboxes.push(hitbox);
    });
    const safeWindowGradientPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.40),
      safeWindowGradientMaterial
    );
    safeWindowGradientPlane.position.set(0, 0, 0.342);
    safeLockGroup.add(safeWindowGradientPlane);
    for (const x of [-0.06, 0.06]) {
      const readBar = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.40, 0.010), safeLockReadLine);
      readBar.position.set(x, 0, 0.37);
      safeLockGroup.add(readBar);
    }
    for (const y of [-0.0725, 0.0725]) {
      const divider = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.014, 0.010), safeLockDivider);
      divider.position.set(0, y, 0.36);
      safeLockGroup.add(divider);
    }

    const safeHandleCenter = new THREE.Vector3(-safeDoorWidth + 0.15, safeDoorHeight * 0.50, 0.09);
    safeHandlePivot = new THREE.Group();
    safeHandlePivot.position.copy(safeHandleCenter);
    safeDoorPivot.add(safeHandlePivot);
    const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 24), safeBrass);
    handleRing.position.z = 0.025;
    safeHandlePivot.add(handleRing);
    const handleHub = new THREE.Mesh(new THREE.SphereGeometry(0.047, 12, 10), safeBrass);
    handleHub.position.z = 0.04;
    safeHandlePivot.add(handleHub);
    const handleBar = new THREE.Mesh(createBeveledBox(0.13, 0.025, 0.025, 0.006), safeBrass);
    handleBar.position.set(0, 0, 0.075);
    safeHandlePivot.add(handleBar);
    safeDoorHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(safeDoorWidth + 0.04, safeDoorHeight + 0.04, 0.12),
      safeHitboxMaterial
    );
    safeDoorHitbox.position.set(-safeDoorWidth * 0.5, safeDoorHeight * 0.5, 0.045);
    safeDoorPivot.add(safeDoorHitbox);

    upperShelfHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(safeCavityDepth - 0.10, 0.46, safeInnerWidth - 0.08),
      safeHitboxMaterial
    );
    upperShelfHitbox.position.set(
      safeCavityX,
      (safeDividerY + safeDividerThickness * 0.5 + safeInnerTop) * 0.5,
      0
    );
    upperShelfHitbox.visible = false;
    safeRoot.add(upperShelfHitbox);
    lowerShelfHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(safeCavityDepth - 0.10, 0.46, safeInnerWidth - 0.08),
      safeHitboxMaterial
    );
    lowerShelfHitbox.position.set(
      safeCavityX,
      (safeInnerBottom + safeDividerY - safeDividerThickness * 0.5) * 0.5,
      0
    );
    lowerShelfHitbox.visible = false;
    safeRoot.add(lowerShelfHitbox);

    const safeLightCanvas = document.createElement('canvas');
    safeLightCanvas.width = 256;
    safeLightCanvas.height = 64;
    const safeLightCtx = safeLightCanvas.getContext('2d');
    const safeLightGradient = safeLightCtx.createLinearGradient(0, 0, 0, 64);
    safeLightGradient.addColorStop(0, 'rgba(255, 213, 154, 0)');
    safeLightGradient.addColorStop(0.5, 'rgba(255, 213, 154, 0.72)');
    safeLightGradient.addColorStop(1, 'rgba(255, 213, 154, 0)');
    safeLightCtx.fillStyle = safeLightGradient;
    safeLightCtx.fillRect(0, 0, 256, 64);
    const safeLightTexture = new THREE.CanvasTexture(safeLightCanvas);
    safeLightTexture.colorSpace = THREE.SRGBColorSpace;
    const safeLedgeGlowMaterial = new THREE.MeshStandardMaterial({
      map: safeLightTexture,
      emissiveMap: safeLightTexture,
      emissive: '#ffd59a',
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    for (const y of [safeInnerTop - 0.018, safeDividerY - safeDividerThickness * 0.5 - 0.014]) {
      const ledgeGlow = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.055), safeLedgeGlowMaterial);
      ledgeGlow.rotation.x = -Math.PI / 2;
      ledgeGlow.position.set(safeDepthCenterX, y, 0);
      safeRoot.add(ledgeGlow);
    }

    safeHandleGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: furnitureTextures.warmGlow,
      color: '#edbd65',
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    }));
    safeHandleGlow.position.set(0, 0, 0.11);
    safeHandleGlow.scale.set(0.25, 0.25, 1);
    safeHandlePivot.add(safeHandleGlow);
    const safeSparklePositions = new Float32Array([
      -0.12, 0.10, 0.12,
      0.10, 0.06, 0.12,
      -0.02, -0.12, 0.12
    ]);
    safeHandleSparkles = new THREE.Points(
      new THREE.BufferGeometry().setAttribute(
        'position',
        new THREE.Float32BufferAttribute(safeSparklePositions, 3)
      ),
      new THREE.PointsMaterial({
        color: '#f4d28d',
        size: 0.026,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false
      })
    );
    safeHandlePivot.add(safeHandleSparkles);

    // --- Đèn chùm vòng đồng thau xỉn cổ điển (Ring / Wagon Wheel) treo gọn dưới trần, 8 bóng thủy tinh mờ ---
    const chandelier = new THREE.Group();
    const chandelierY = 6.22;
    const chandelierZ = 2.8;
    const chandelierTopLocalY = CONFIG.livingRoom.ceilingY - chandelierY; // Nối khít ceilingY = 8.50 (local y = 2.28)
    chandelier.position.set(0, chandelierY, chandelierZ); // Thoáng trên đỉnh ngôi sao cây thông (y ~ 5.65, z = 0) và giữa 2 dầm trần (z = 2.0 & 5.8)
    cabinRoom.add(chandelier);

    const chandelierBrassMat = new THREE.MeshStandardMaterial({
      color: '#9b7b48',
      emissive: '#2c1f0c',
      emissiveIntensity: 0.26,
      roughness: 0.42,
      metalness: 0.80
    });
    chandelierBulbMat = new THREE.MeshStandardMaterial({
      color: '#ded7ca',
      emissive: '#ffe0a8',
      emissiveIntensity: 0.08, // Dịu nhẹ lúc TẮT để đọc rõ phom trên nền trần tối (dưới ngưỡng Bloom 0.88)
      roughness: 0.38,
      metalness: 0.04
    });

    // Đế ốp trần tiện gờ (canopy áp khít ceilingY = 8.50) + ty treo kéo dài nối kín lên trần + khớp chia trung tâm
    const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.075, 20), chandelierBrassMat);
    canopy.position.y = chandelierTopLocalY - 0.0375;
    chandelier.add(canopy);
    const downrodBottomY = 0.16;
    const downrodTopY = chandelierTopLocalY - 0.03;
    const downrodHeight = downrodTopY - downrodBottomY;
    const downrod = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, downrodHeight, 12), chandelierBrassMat);
    downrod.position.y = (downrodBottomY + downrodTopY) * 0.5;
    chandelier.add(downrod);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), chandelierBrassMat);
    hub.scale.set(1.0, 0.82, 1.0);
    hub.position.y = 0.16;
    chandelier.add(hub);
    const hubFinial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), chandelierBrassMat);
    hubFinial.position.y = 0.055;
    chandelier.add(hubFinial);

    // Vòng đồng thau chính (Ring / Wagon Wheel) + vòng mảnh đồng tâm trang trí
    const ringRadius = 0.88;
    const mainRing = new THREE.Mesh(new THREE.TorusGeometry(ringRadius, 0.032, 12, 48), chandelierBrassMat);
    mainRing.rotation.x = Math.PI / 2;
    chandelier.add(mainRing);
    const innerAccentRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.015, 8, 32), chandelierBrassMat);
    innerAccentRing.rotation.x = Math.PI / 2;
    innerAccentRing.position.y = 0.05;
    chandelier.add(innerAccentRing);

    // 6 thanh nan đồng mảnh tỏa từ khớp chia trung tâm đỡ vòng chính
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spokeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.06, 0.16, Math.sin(a) * 0.06),
        new THREE.Vector3(Math.cos(a) * 0.45, 0.07, Math.sin(a) * 0.45),
        new THREE.Vector3(Math.cos(a) * ringRadius, 0.0, Math.sin(a) * ringRadius)
      ]);
      chandelier.add(new THREE.Mesh(new THREE.TubeGeometry(spokeCurve, 12, 0.014, 8, false), chandelierBrassMat));
    }

    // 8 bóng đèn điện thủy tinh mờ (frosted glass globes) trên đui đồng thau ngắn hướng lên
    const socketGeo = new THREE.CylinderGeometry(0.034, 0.028, 0.075, 12);
    const globeGeo = new THREE.SphereGeometry(0.088, 14, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const bx = Math.cos(a) * ringRadius;
      const bz = Math.sin(a) * ringRadius;
      const socket = new THREE.Mesh(socketGeo, chandelierBrassMat);
      socket.position.set(bx, 0.058, bz);
      chandelier.add(socket);
      const globe = new THREE.Mesh(globeGeo, chandelierBulbMat);
      globe.position.set(bx, 0.148, bz);
      chandelier.add(globe);
    }
  }

  createLivingRoomFurniture();

  const furnRefs = {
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
    setCoatCornerCeilingLight
  };
  Object.assign(ctx, furnRefs);
  return furnRefs;
}
