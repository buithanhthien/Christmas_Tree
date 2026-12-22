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
  let fireplaceGroup = null;
  let fireplaceBasketGroup = null;
  let fireplaceToolStandGroup = null;
  let floorPlantGroupRef = null;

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
    fireplaceGroup = fireplace;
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
    fireplaceBasketGroup = basketGroup;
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
    fireplaceToolStandGroup = toolStand;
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
    floorPlantGroupRef = floorPlantGroup;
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

    // Tọa độ chính xác cổ chốt đồng (t = 0.80 phía sau bi tròn đầu chốt, bán kính thanh r = 0.015)
    const getHookNeckPos = (y, angleY, reach, rise, t = 0.80) => {
      const localCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03, 0, 0),
        new THREE.Vector3(reach * 0.55, rise * 0.28, 0),
        new THREE.Vector3(reach, rise, 0)
      ]);
      const p = localCurve.getPoint(t);
      return new THREE.Vector3(Math.cos(angleY) * p.x, y + p.y, Math.sin(angleY) * p.x);
    };
    const getHookFrame = (y, angleY, reach, rise, t = 0.72) => {
      const localCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.03, 0, 0),
        new THREE.Vector3(reach * 0.55, rise * 0.28, 0),
        new THREE.Vector3(reach, rise, 0)
      ]);
      const p = localCurve.getPoint(t);
      const tan = localCurve.getTangent(t).normalize();
      const cosA = Math.cos(angleY);
      const sinA = Math.sin(angleY);
      // rotation.y = -angleY maps local (x, y, z) -> (x*cosA, y, x*sinA)
      const pos = new THREE.Vector3(cosA * p.x, y + p.y, sinA * p.x);
      const axis = new THREE.Vector3(cosA * tan.x, tan.y, sinA * tan.x).normalize();
      const up = new THREE.Vector3(0, 1, 0).addScaledVector(axis, -axis.y).normalize();
      const perp = new THREE.Vector3().crossVectors(up, axis).normalize();
      return { pos, axis, up, perp };
    };
    const leftCoatNeck = getHookNeckPos(1.94, Math.PI + 0.96, 0.30, 0.07, 0.82);
    const rightCoatNeck = getHookNeckPos(1.94, Math.PI - 0.96, 0.30, 0.07, 0.82);
    const leftScarfFrame = getHookFrame(1.96, Math.PI + 0.44, 0.29, 0.06, 0.72);
    const rightScarfFrame = getHookFrame(1.96, Math.PI - 0.44, 0.29, 0.06, 0.72);

    // --- Texture procedural 512×512 cho vải dạ nỉ (wool coat) & len đan gân (ribbed knit scarf) ---
    const createWoolCoatTextures = (seed = 6203) => {
      const size = 512;
      const cC = document.createElement('canvas'); cC.width = cC.height = size;
      const bC = document.createElement('canvas'); bC.width = bC.height = size;
      const rC = document.createElement('canvas'); rC.width = rC.height = size;
      const cCtx = cC.getContext('2d');
      const bCtx = bC.getContext('2d');
      const rCtx = rC.getContext('2d');
      const rng = createSeededRandom(seed);
      cCtx.fillStyle = '#ece6e4';
      cCtx.fillRect(0, 0, size, size);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, size, size);
      rCtx.fillStyle = '#eaeaea';
      rCtx.fillRect(0, 0, size, size);
      // Sợi dạ chéo dệt twill mịn + xù nhẹ
      for (let i = -size; i < size * 2; i += 6) {
        cCtx.strokeStyle = (Math.floor(i / 6) % 2 === 0) ? 'rgba(255,250,248,0.08)' : 'rgba(40,22,26,0.09)';
        cCtx.lineWidth = 2;
        cCtx.beginPath();
        cCtx.moveTo(i, 0);
        cCtx.lineTo(i + size * 0.5, size);
        cCtx.stroke();
        bCtx.strokeStyle = (Math.floor(i / 6) % 2 === 0) ? 'rgba(215,215,215,0.22)' : 'rgba(55,55,55,0.22)';
        bCtx.lineWidth = 2;
        bCtx.beginPath();
        bCtx.moveTo(i, 0);
        bCtx.lineTo(i + size * 0.5, size);
        bCtx.stroke();
      }
      for (let i = 0; i < 6500; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const w = 1 + rng() * 3.5;
        const h = 1 + rng() * 2.0;
        const bright = rng() > 0.5;
        cCtx.fillStyle = bright ? 'rgba(255,244,240,0.06)' : 'rgba(30,14,18,0.08)';
        cCtx.fillRect(x, y, w, h);
        bCtx.fillStyle = bright ? 'rgba(225,225,225,0.24)' : 'rgba(45,45,45,0.24)';
        bCtx.fillRect(x, y, w, h);
        rCtx.fillStyle = bright ? 'rgba(250,250,250,0.18)' : 'rgba(210,210,210,0.18)';
        rCtx.fillRect(x, y, w, h);
      }
      const makeTex = (canvas, isColor) => {
        const t = new THREE.CanvasTexture(canvas);
        if (isColor) t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(2.5, 3.0);
        return t;
      };
      return { map: makeTex(cC, true), bumpMap: makeTex(bC, false), roughnessMap: makeTex(rC, false) };
    };

    const createRibbedKnitTextures = (seed, baseHex, ribDarkHex, ribLightHex) => {
      const size = 512;
      const cC = document.createElement('canvas'); cC.width = cC.height = size;
      const bC = document.createElement('canvas'); bC.width = bC.height = size;
      const rC = document.createElement('canvas'); rC.width = rC.height = size;
      const cCtx = cC.getContext('2d');
      const bCtx = bC.getContext('2d');
      const rCtx = rC.getContext('2d');
      const rng = createSeededRandom(seed);
      cCtx.fillStyle = baseHex;
      cCtx.fillRect(0, 0, size, size);
      bCtx.fillStyle = '#686868';
      bCtx.fillRect(0, 0, size, size);
      rCtx.fillStyle = '#efefef';
      rCtx.fillRect(0, 0, size, size);
      const ribCount = 16;
      const ribW = size / ribCount;
      for (let i = 0; i < ribCount; i++) {
        const x0 = i * ribW;
        // Rãnh gân dọc (tối) & sống gân nổi (sáng)
        const gC = cCtx.createLinearGradient(x0, 0, x0 + ribW, 0);
        gC.addColorStop(0.0, ribDarkHex);
        gC.addColorStop(0.32, baseHex);
        gC.addColorStop(0.55, ribLightHex);
        gC.addColorStop(0.78, baseHex);
        gC.addColorStop(1.0, ribDarkHex);
        cCtx.fillStyle = gC;
        cCtx.fillRect(x0, 0, ribW, size);

        const gB = bCtx.createLinearGradient(x0, 0, x0 + ribW, 0);
        gB.addColorStop(0.0, '#2c2c2c');
        gB.addColorStop(0.5, '#d8d8d8');
        gB.addColorStop(1.0, '#2c2c2c');
        bCtx.fillStyle = gB;
        bCtx.fillRect(x0, 0, ribW, size);

        // Mũi len chữ V dọc theo từng cột gân
        const stitchH = 16;
        for (let y = 0; y < size; y += stitchH) {
          cCtx.strokeStyle = 'rgba(20,12,10,0.16)';
          cCtx.lineWidth = 1.6;
          cCtx.beginPath();
          cCtx.moveTo(x0 + ribW * 0.22, y + 3);
          cCtx.lineTo(x0 + ribW * 0.5, y + stitchH * 0.85);
          cCtx.lineTo(x0 + ribW * 0.78, y + 3);
          cCtx.stroke();
          bCtx.strokeStyle = 'rgba(255,255,255,0.22)';
          bCtx.lineWidth = 2.2;
          bCtx.beginPath();
          bCtx.moveTo(x0 + ribW * 0.26, y + 2);
          bCtx.lineTo(x0 + ribW * 0.5, y + stitchH * 0.78);
          bCtx.lineTo(x0 + ribW * 0.74, y + 2);
          bCtx.stroke();
        }
      }
      for (let i = 0; i < 3200; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const bright = rng() > 0.5;
        cCtx.fillStyle = bright ? 'rgba(255,248,236,0.06)' : 'rgba(25,14,12,0.08)';
        cCtx.fillRect(x, y, 2, 2);
        rCtx.fillStyle = bright ? 'rgba(255,255,255,0.14)' : 'rgba(218,218,218,0.16)';
        rCtx.fillRect(x, y, 3, 2);
      }
      const makeTex = (canvas, isColor) => {
        const t = new THREE.CanvasTexture(canvas);
        if (isColor) t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = THREE.RepeatWrapping;
        t.wrapT = THREE.RepeatWrapping;
        t.repeat.set(1.5, 4.5);
        return t;
      };
      return { map: makeTex(cC, true), bumpMap: makeTex(bC, false), roughnessMap: makeTex(rC, false) };
    };

    const woolCoatTex = createWoolCoatTextures(6203);
    const coatWoolMat = new THREE.MeshPhysicalMaterial({
      map: woolCoatTex.map,
      bumpMap: woolCoatTex.bumpMap,
      bumpScale: 0.012,
      roughnessMap: woolCoatTex.roughnessMap,
      color: '#722F37',
      emissive: '#5a2228',
      emissiveIntensity: 0.25,
      roughness: 0.92,
      metalness: 0,
      sheen: 0.28,
      sheenRoughness: 0.82,
      sheenColor: new THREE.Color('#9c4c56'),
      vertexColors: true
    });
    coatWoolMat.userData.coatLightRole = 'coat_wool';

    const coatLiningMat = new THREE.MeshStandardMaterial({
      color: '#3a141a',
      emissive: '#381218',
      emissiveIntensity: 0.10,
      roughness: 0.95,
      metalness: 0,
      vertexColors: true
    });
    coatLiningMat.userData.coatLightRole = 'coat_lining';

    const coatButtonMat = new THREE.MeshStandardMaterial({
      color: '#2e1b16',
      emissive: '#422c1d',
      emissiveIntensity: 0.14,
      roughness: 0.48,
      metalness: 0.22
    });
    coatButtonMat.userData.coatLightRole = 'coat_button';

    const hangerWoodMat = new THREE.MeshStandardMaterial({
      map: furnitureTextures.woodTexture,
      color: '#8c5d38',
      emissive: '#4a321f',
      emissiveIntensity: 0.20,
      roughness: 0.62,
      metalness: 0.04
    });
    hangerWoodMat.userData.coatLightRole = 'hanger_wood';

    const hangerMetalMat = new THREE.MeshStandardMaterial({
      color: '#958468',
      emissive: '#3d3528',
      emissiveIntensity: 0.08,
      roughness: 0.36,
      metalness: 0.84
    });
    hangerMetalMat.userData.coatLightRole = 'hanger_metal';

    const creamKnitTex = createRibbedKnitTextures(7411, '#e5d6bb', '#b8a586', '#f4ead6');
    const creamScarfMat = new THREE.MeshPhysicalMaterial({
      map: creamKnitTex.map,
      bumpMap: creamKnitTex.bumpMap,
      bumpScale: 0.015,
      roughnessMap: creamKnitTex.roughnessMap,
      color: '#e5d6bb',
      emissive: '#5c472c',
      emissiveIntensity: 0.24,
      roughness: 0.94,
      metalness: 0,
      sheen: 0.22,
      sheenRoughness: 0.88,
      sheenColor: new THREE.Color('#f7eedb'),
      vertexColors: true
    });
    creamScarfMat.userData.coatLightRole = 'scarf_cream';

    const burgundyKnitTex = createRibbedKnitTextures(7489, '#8e3c46', '#5a222a', '#b65e69');
    const burgundyScarfMat = new THREE.MeshPhysicalMaterial({
      map: burgundyKnitTex.map,
      bumpMap: burgundyKnitTex.bumpMap,
      bumpScale: 0.018,
      roughnessMap: burgundyKnitTex.roughnessMap,
      color: '#96404a',
      emissive: '#662830',
      emissiveIntensity: 0.29,
      roughness: 0.92,
      metalness: 0,
      sheen: 0.34,
      sheenRoughness: 0.80,
      sheenColor: new THREE.Color('#c4707a'),
      vertexColors: true
    });
    burgundyScarfMat.userData.coatLightRole = 'scarf_burgundy';

    const creamFringeMat = new THREE.MeshStandardMaterial({
      color: '#dfd0b4',
      emissive: '#5c472c',
      emissiveIntensity: 0.22,
      roughness: 0.94,
      metalness: 0
    });
    creamFringeMat.userData.coatLightRole = 'scarf_fringe_cream';

    const burgundyFringeMat = new THREE.MeshStandardMaterial({
      color: '#883842',
      emissive: '#64272f',
      emissiveIntensity: 0.26,
      roughness: 0.94,
      metalness: 0
    });
    burgundyFringeMat.userData.coatLightRole = 'scarf_fringe_burgundy';

    // Helper: dựng móc treo gỗ ẩn gọn 100% trong lòng vai áo + móc kim loại ngoắc khít cổ chốt (gốc tọa độ ngay tâm cổ chốt đồng)
    const buildWoodenHanger = ({ shoulderSpan }) => {
      const g = new THREE.Group();
      const rodR = 0.015;
      const wireR = 0.0048;
      const archR = rodR + wireR - 0.0005; // Ôm khít mặt trên cổ chốt (0 khe hở)
      const ferruleY = -0.208; // Ẩn sâu trong lòng áo tối dưới cổ chữ V (Δy_cover = -0.142 so với topY sau khi nâng +0.034)
      // Móc kim loại dáng dấu hỏi: cung tròn ôm cổ chốt -> cuống thẳng rút gọn phần lộ trên cổ áo, đi thẳng xuống lõi đỡ bên trong áo
      const hookCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -archR * 0.65, -archR * 0.92),
        new THREE.Vector3(0, archR * 0.35, -archR * 1.02),
        new THREE.Vector3(0, archR * 1.04, -archR * 0.08),
        new THREE.Vector3(0, archR * 0.55, archR * 0.94),
        new THREE.Vector3(0, -0.018, archR * 0.56),
        new THREE.Vector3(0, -0.052, 0.0),
        new THREE.Vector3(0, ferruleY, 0.0)
      ]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(hookCurve, 32, wireR, 8, false), hangerMetalMat));
      // Đầu bo tròn nhỏ trên mũi móc
      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(wireR * 1.15, 8, 8), hangerMetalMat);
      tipCap.position.set(0, -archR * 0.65, -archR * 0.92);
      g.add(tipCap);
      // Cổ đệm đồng tại điểm móc cắm vào thanh gỗ ẩn bên trong lòng áo
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.010, 0.016, 10), hangerMetalMat);
      ferrule.position.set(0, ferruleY, 0);
      g.add(ferrule);

      // Thanh vai móc gỗ thu hẹp (~62% shoulderSpan) & đặt sâu bên trong khoang vai/ngực áo (0 lộ gỗ ở vai, V-neck, tay hay lưng)
      const half = shoulderSpan * 0.31;
      const barCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-half, -0.270, -0.010),
        new THREE.Vector3(-half * 0.56, -0.236, -0.010),
        new THREE.Vector3(0, -0.214, -0.010),
        new THREE.Vector3(half * 0.56, -0.236, -0.010),
        new THREE.Vector3(half, -0.270, -0.010)
      ]);
      const segs = 28;
      const radSegs = 12;
      const barPos = [];
      const barUv = [];
      const barIdx = [];
      const frames = barCurve.computeFrenetFrames(segs, false);
      const rx = 0.008;
      const ry = 0.010;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const pt = barCurve.getPointAt(u);
        const taper = 0.78 + 0.22 * Math.sin(u * Math.PI);
        const N = frames.normals[i];
        const B = frames.binormals[i];
        for (let j = 0; j <= radSegs; j++) {
          const v = j / radSegs;
          const ang = v * Math.PI * 2;
          const ca = Math.cos(ang) * rx * taper;
          const sa = Math.sin(ang) * ry * taper;
          barPos.push(
            pt.x + N.x * ca + B.x * sa,
            pt.y + N.y * ca + B.y * sa,
            pt.z + N.z * ca + B.z * sa
          );
          barUv.push(u * 2.0, v);
        }
      }
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < radSegs; j++) {
          const a = i * (radSegs + 1) + j;
          const b = (i + 1) * (radSegs + 1) + j;
          const c = (i + 1) * (radSegs + 1) + (j + 1);
          const d = i * (radSegs + 1) + (j + 1);
          barIdx.push(a, d, b, b, d, c);
        }
      }
      const barGeo = new THREE.BufferGeometry();
      barGeo.setAttribute('position', new THREE.Float32BufferAttribute(barPos, 3));
      barGeo.setAttribute('uv', new THREE.Float32BufferAttribute(barUv, 2));
      barGeo.setIndex(barIdx);
      barGeo.computeVertexNormals();
      g.add(new THREE.Mesh(barGeo, hangerWoodMat));
      for (const s of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 8), hangerWoodMat);
        cap.scale.set(1.0, 1.24, 0.96);
        cap.position.set(s * half, -0.270, -0.010);
        g.add(cap);
      }
      return g;
    };

    // Helper: dựng 1 chiếc áo dạ / măng-tô rủ trọng lực (lưới 2 lớp vỏ ngoài + lót trong rỗng, tay xuôi sát hông, ve cổ, cúc, túi nắp, AO)
    const buildDrapedCoat = ({
      shoulderSpan,
      coatLength,
      waistTaper,
      hemFlare,
      buttonCount,
      hasBackHalfBelt,
      seed
    }) => {
      const g = new THREE.Group();
      const rng = createSeededRandom(seed);
      const phases = [rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2, rng() * Math.PI * 2];
      const topY = -0.106; // Đỡ trực tiếp trên thanh vai móc gỗ
      const halfShoulder = shoulderSpan * 0.50;
      const wallT = 0.0125;

      // Hàm tính biên độ nếp gấp trọng lực tại góc chu vi theta và độ sâu v ∈ [0, 1]
      const foldOffset = (theta, v) => {
        const grow = THREE.MathUtils.smoothstep(v, 0.14, 0.96);
        const w =
          0.0135 * Math.sin(3 * theta + phases[0]) +
          0.0105 * Math.sin(4 * theta + phases[1]) +
          0.0082 * Math.sin(6 * theta + phases[2]) +
          0.0050 * Math.sin(7 * theta + phases[3]) +
          0.0038 * Math.sin(9 * theta + phases[4]);
        // Phẳng êm hơn ở sát vạt trước chồng cúc
        const frontDamp = 0.55 + 0.45 * THREE.MathUtils.smoothstep(Math.abs(theta), 0.12, 0.55);
        return w * grow * frontDamp;
      };

      // Hàm lấy điểm mặt ngoài thân áo (u=0 mép vạt trái chồng, u=1 mép vạt phải nằm dưới)
      const evalTorso = (u, v, thicknessShift = 0) => {
        // Khoảng mở vạt trước ở cổ (tạo khe chữ V để lộ móc gỗ & cổ áo), khép CHỒNG KÍN từ ngực xuống gấu (không hở khe đen)
        const vClose = THREE.MathUtils.smoothstep(v, 0.0, 0.24);
        const thetaStart = THREE.MathUtils.lerp(0.24, -0.14, vClose);   // Vạt trái chồng qua đường giữa θ = 0
        const thetaEnd = THREE.MathUtils.lerp(Math.PI * 2 - 0.24, Math.PI * 2 + 0.06, vClose); // Vạt phải lồng nhẹ phía dưới
        const theta = THREE.MathUtils.lerp(thetaStart, thetaEnd, u);

        // Chiều ngang: vai đỡ trên móc -> eo hơi chiết (trái rõ hơn) -> gấu loe sóng mềm
        const shoulderToChest = THREE.MathUtils.lerp(1.0, waistTaper, THREE.MathUtils.smoothstep(v, 0.08, 0.44));
        const waistToHem = THREE.MathUtils.lerp(1.0, hemFlare, THREE.MathUtils.smoothstep(v, 0.36, 1.0));
        const rxBase = (halfShoulder * 0.96) * shoulderToChest * waistToHem;
        // Chiều sâu trước–sau dẹt hơn vì áo rỗng treo trọng lực
        const rzBase = (0.056 + 0.018 * THREE.MathUtils.smoothstep(v, 0.0, 0.24) + 0.024 * THREE.MathUtils.smoothstep(v, 0.35, 1.0));

        // Đường vai xuôi cong từ cổ xuống 2 đầu móc
        const shoulderDrop = 0.054 * (1 - Math.abs(Math.cos(theta))) * (1 - THREE.MathUtils.smoothstep(v, 0.0, 0.22)) +
          0.048 * Math.pow(Math.sin(theta), 2) * (1 - THREE.MathUtils.smoothstep(v, 0.0, 0.16));
        const fold = foldOffset(theta, v);
        // Hai vạt chồng ở phía trước (+Z): mép u≈0 chồng nhỉnh ra ngoài mép u≈1
        const placketLift = (1 - THREE.MathUtils.smoothstep(u, 0.0, 0.08)) * 0.010 * THREE.MathUtils.smoothstep(v, 0.16, 0.32) -
          (1 - THREE.MathUtils.smoothstep(1 - u, 0.0, 0.08)) * 0.008 * THREE.MathUtils.smoothstep(v, 0.16, 0.32);

        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        const rx = rxBase + fold + thicknessShift;
        const rz = rzBase + fold * 0.92 + thicknessShift;
        const hemWave = (0.016 * Math.sin(4 * theta + phases[1]) + 0.010 * Math.cos(6 * theta + phases[2])) * THREE.MathUtils.smoothstep(v, 0.58, 1.0);
        // Hơi nghiêng lưng áo ra sau cực nhẹ để không cạ trụ gỗ phía sau
        const gravityBiasZ = 0.008 * v;
        const x = sinT * rx;
        const z = cosT * rz + (cosT > 0 ? placketLift : 0) + gravityBiasZ;
        const y = topY - v * coatLength - shoulderDrop - hemWave;
        const aoFold = clamp(0.84 + fold * 9.5, 0.62, 1.04);
        return { pos: new THREE.Vector3(x, y, z), aoFold, theta };
      };

      const nU = 52;
      const nV = 34;
      const buildShell = (isInner) => {
        const pos = [];
        const uv = [];
        const col = [];
        const idx = [];
        const cTmp = new THREE.Color();
        for (let iv = 0; iv <= nV; iv++) {
          const v = iv / nV;
          for (let iu = 0; iu <= nU; iu++) {
            const u = iu / nU;
            const e = evalTorso(u, v, isInner ? -wallT : 0);
            pos.push(e.pos.x, e.pos.y, e.pos.z);
            uv.push(u * 2.0, v * 1.4);
            // AO giả lập: tối sâu trong rãnh nếp, dưới cổ áo, hõm nách & lòng lót trong
            let shade = e.aoFold;
            const underArm = Math.exp(-Math.pow((Math.abs(Math.sin(e.theta)) - 0.95) / 0.24, 2)) *
              Math.exp(-Math.pow((v - 0.23) / 0.14, 2));
            shade *= (1 - 0.22 * underArm);
            shade *= (0.86 + 0.14 * (1 - Math.abs(e.pos.y - (topY - coatLength * 0.35)) / coatLength));
            if (v > 0.85) shade *= THREE.MathUtils.lerp(1.0, 0.90, (v - 0.85) / 0.15);
            if (isInner) {
              const cavityDark = THREE.MathUtils.lerp(0.68, 0.38, Math.sin(v * Math.PI * 0.85));
              shade *= cavityDark;
            }
            cTmp.setRGB(shade, shade * 0.96, shade * 0.96);
            col.push(cTmp.r, cTmp.g, cTmp.b);
          }
        }
        const stride = nU + 1;
        for (let iv = 0; iv < nV; iv++) {
          for (let iu = 0; iu < nU; iu++) {
            const a = iv * stride + iu;
            const b = a + 1;
            const c = a + stride;
            const d = c + 1;
            if (!isInner) {
              idx.push(a, c, b, b, c, d);
            } else {
              idx.push(a, b, c, b, d, c);
            }
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return geo;
      };
      g.add(new THREE.Mesh(buildShell(false), coatWoolMat));
      g.add(new THREE.Mesh(buildShell(true), coatLiningMat));

      // Viền bịt kín thành vải tại cổ áo, gấu dưới và 2 mép vạt trước (không bao giờ hở khe rỗng)
      const rimPos = [];
      const rimUv = [];
      const rimCol = [];
      const rimIdx = [];
      const addRimStrip = (ptsOuter, ptsInner, shadeVal = 0.82) => {
        const base = rimPos.length / 3;
        const n = ptsOuter.length;
        for (let i = 0; i < n; i++) {
          const o = ptsOuter[i];
          const inn = ptsInner[i];
          rimPos.push(o.x, o.y, o.z, inn.x, inn.y, inn.z);
          rimUv.push(i / Math.max(1, n - 1), 0, i / Math.max(1, n - 1), 0.1);
          rimCol.push(shadeVal, shadeVal * 0.96, shadeVal * 0.96, shadeVal * 0.72, shadeVal * 0.68, shadeVal * 0.68);
        }
        for (let i = 0; i < n - 1; i++) {
          const a = base + i * 2;
          rimIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
        }
      };
      const hemO = [], hemI = [], leftO = [], leftI = [], rightO = [], rightI = [];
      for (let iu = 0; iu <= nU; iu++) {
        const u = iu / nU;
        hemO.push(evalTorso(u, 1, 0).pos);
        hemI.push(evalTorso(u, 1, -wallT).pos);
      }
      for (let iv = 0; iv <= nV; iv++) {
        const v = iv / nV;
        leftO.push(evalTorso(0, v, 0).pos);
        leftI.push(evalTorso(0, v, -wallT).pos);
        rightO.push(evalTorso(1, v, 0).pos);
        rightI.push(evalTorso(1, v, -wallT).pos);
      }
      addRimStrip(hemI, hemO, 0.74);
      addRimStrip(leftI, leftO, 0.86);
      addRimStrip(rightO, rightI, 0.80);
      const rimGeo = new THREE.BufferGeometry();
      rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
      rimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rimUv, 2));
      rimGeo.setAttribute('color', new THREE.Float32BufferAttribute(rimCol, 3));
      rimGeo.setIndex(rimIdx);
      rimGeo.computeVertexNormals();
      g.add(new THREE.Mesh(rimGeo, coatWoolMat));

      // Cầu vai kín (shoulder yoke) nối liền mạch từ mép trên thân áo (v=0) vào chân cổ đứng gọn quanh ti móc kim loại
      const neckCenterZ = -0.006;
      const rxNeck = 0.046;
      const rzNeck = 0.034;
      const nRing = 10;
      const yokeStride = nU + 1;
      const yokePos = [];
      const yokeUv = [];
      const yokeCol = [];
      const yokeIdx = [];
      const neckRimPts = [];
      for (let ir = 0; ir <= nRing; ir++) {
        const r = ir / nRing;
        const tDome = 1 - Math.pow(1 - r, 1.55);
        for (let iu = 0; iu <= nU; iu++) {
          const u = iu / nU;
          const outer = evalTorso(u, 0, 0);
          // Bám theo đúng khe chữ V của 2 đầu cổ đứng (không bóp nhọn góc tam giác ngang giữa cổ)
          const thetaNeck = THREE.MathUtils.lerp(0.84, Math.PI * 2 - 0.84, u);
          const sinN = Math.sin(thetaNeck);
          const cosN = Math.cos(thetaNeck);
          const sinT = Math.sin(outer.theta);
          const xNeck = sinN * rxNeck;
          const zNeck = neckCenterZ + cosN * rzNeck;
          const yNeck = topY - 0.004 - 0.008 * cosN;
          if (ir === nRing) neckRimPts.push(new THREE.Vector3(xNeck, yNeck, zNeck));
          const domeLift = 0.011 * Math.sin(r * Math.PI) * sinT * sinT;
          const x = THREE.MathUtils.lerp(outer.pos.x, xNeck, r);
          const z = THREE.MathUtils.lerp(outer.pos.z, zNeck, r);
          const y = THREE.MathUtils.lerp(outer.pos.y - 0.0015, yNeck, tDome) + domeLift;
          yokePos.push(x, y, z);
          yokeUv.push(u * 2.0, r * 0.45);
          const shade = r < 0.70
            ? THREE.MathUtils.lerp(0.84, 0.94, Math.min(1, r / 0.42))
            : THREE.MathUtils.lerp(0.94, 0.77, (r - 0.70) / 0.30);
          const s = clamp(shade, 0.74, 0.96);
          yokeCol.push(s, s * 0.96, s * 0.96);
        }
      }
      for (let ir = 0; ir < nRing; ir++) {
        for (let iu = 0; iu < nU; iu++) {
          const a = ir * yokeStride + iu;
          const b = a + 1;
          const c = a + yokeStride;
          const d = c + 1;
          yokeIdx.push(a, b, c, b, d, c);
        }
      }
      const yokeGeo = new THREE.BufferGeometry();
      yokeGeo.setAttribute('position', new THREE.Float32BufferAttribute(yokePos, 3));
      yokeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(yokeUv, 2));
      yokeGeo.setAttribute('color', new THREE.Float32BufferAttribute(yokeCol, 3));
      yokeGeo.setIndex(yokeIdx);
      yokeGeo.computeVertexNormals();
      g.add(new THREE.Mesh(yokeGeo, coatWoolMat));

      // Lòng cổ tối thụt sâu (dùng lại coatLiningMat): không cắt ngang khe V phía trước, đổ dốc tối xuống sâu che kín thanh gỗ ẩn
      const nlPos = [];
      const nlUv = [];
      const nlCol = [];
      const nlIdx = [];
      for (let iu = 0; iu <= nU; iu++) {
        const p = neckRimPts[iu];
        nlPos.push(p.x, p.y, p.z);
        nlUv.push(iu / nU, 0);
        nlCol.push(0.46, 0.36, 0.36);
      }
      for (let iu = 0; iu <= nU; iu++) {
        const p = neckRimPts[iu];
        const frontT = THREE.MathUtils.smoothstep(p.z, -0.006, 0.020);
        const dropY = THREE.MathUtils.lerp(topY - 0.036, topY - 0.095, frontT);
        nlPos.push(p.x * 0.90, dropY, neckCenterZ + (p.z - neckCenterZ) * 0.94);
        nlUv.push(iu / nU, 0.65);
        nlCol.push(0.22, 0.16, 0.16);
      }
      const nlCenterIdx = 2 * (nU + 1);
      nlPos.push(0, topY - 0.048, neckCenterZ + 0.002);
      nlUv.push(0.5, 1.0);
      nlCol.push(0.18, 0.13, 0.13);
      const nlStride = nU + 1;
      for (let iu = 0; iu < nU; iu++) {
        const a = iu;
        const b = iu + 1;
        const c = nlStride + iu;
        const d = c + 1;
        nlIdx.push(a, b, c, b, d, c);
        nlIdx.push(nlCenterIdx, c, d);
      }
      // Đáy dốc tối phía dưới khe V (che kín góc nhìn thẳng xuống móc gỗ ẩn, không tạo thanh chắn ngang trên cao)
      nlIdx.push(nlCenterIdx, nlStride + nU, nlStride);
      const neckLiningGeo = new THREE.BufferGeometry();
      neckLiningGeo.setAttribute('position', new THREE.Float32BufferAttribute(nlPos, 3));
      neckLiningGeo.setAttribute('uv', new THREE.Float32BufferAttribute(nlUv, 2));
      neckLiningGeo.setAttribute('color', new THREE.Float32BufferAttribute(nlCol, 3));
      neckLiningGeo.setIndex(nlIdx);
      neckLiningGeo.computeVertexNormals();
      g.add(new THREE.Mesh(neckLiningGeo, coatLiningMat));

      // 2 tay áo rủ thẳng xuôi ép sát hông (KHÔNG xòe chữ T), bo tròn đầu vai mềm, nhăn nách/khuỷu + cổ tay rỗng tối
      const buildSleeve = (sideSign) => {
        const sleeveLen = coatLength * 0.62;
        const capX = sideSign * (halfShoulder * 0.85);
        const capY = topY - 0.058;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(capX * 0.78, capY - 0.008, -0.002),
          new THREE.Vector3(capX + sideSign * 0.012, capY - sleeveLen * 0.15, 0.005),
          new THREE.Vector3(capX + sideSign * 0.026, capY - sleeveLen * 0.48, 0.014),
          new THREE.Vector3(capX + sideSign * 0.030, capY - sleeveLen * 0.78, 0.022),
          new THREE.Vector3(capX + sideSign * 0.026, capY - sleeveLen, 0.030)
        ]);
        const sSegs = 24;
        const rSegs = 20;
        const frames = curve.computeFrenetFrames(sSegs, false);
        const sPos = [], sUv = [], sCol = [], sIdx = [];
        for (let i = 0; i <= sSegs; i++) {
          const t = i / sSegs;
          const pt = curve.getPointAt(t);
          const N = frames.normals[i];
          const B = frames.binormals[i];
          // Bo tròn đầu vai mượt để không còn góc vuông nhô ra ở mép trên tay áo
          const capTaper = THREE.MathUtils.lerp(0.54, 1.0, THREE.MathUtils.smoothstep(t, 0.0, 0.15));
          const rBase = capTaper * THREE.MathUtils.lerp(0.064, 0.047, THREE.MathUtils.smoothstep(t, 0.10, 1.0));
          // Nếp nhăn ngang mảnh ở vùng nách & khuỷu tay
          const wrinkle =
            0.0048 * Math.sin(t * 28 + sideSign * 0.7) * Math.exp(-Math.pow((t - 0.22) / 0.14, 2)) +
            0.0055 * Math.sin(t * 24 - sideSign * 0.4) * Math.exp(-Math.pow((t - 0.56) / 0.16, 2));
          for (let j = 0; j <= rSegs; j++) {
            const v = j / rSegs;
            const ang = v * Math.PI * 2;
            const flatX = 0.84; // Bẹt nhẹ ép sát hông
            const flatZ = 1.08;
            const fold = 0.0042 * Math.sin(ang * 3 + t * 5 + sideSign);
            const rx = (rBase + wrinkle + fold) * flatX;
            const rz = (rBase + wrinkle + fold) * flatZ;
            const lx = Math.cos(ang) * rx;
            const lz = Math.sin(ang) * rz;
            sPos.push(
              pt.x + N.x * lx + B.x * lz,
              pt.y + N.y * lx + B.y * lz,
              pt.z + N.z * lx + B.z * lz
            );
            sUv.push(v, t * 1.4);
            const innerSide = sideSign * (N.x * lx + B.x * lz) < 0 ? 0.74 : 0.98;
            const shade = clamp(innerSide * (0.90 + wrinkle * 14 + fold * 10), 0.62, 1.02);
            sCol.push(shade, shade * 0.96, shade * 0.96);
          }
        }
        const stride = rSegs + 1;
        for (let i = 0; i < sSegs; i++) {
          for (let j = 0; j < rSegs; j++) {
            const a = i * stride + j;
            const b = (i + 1) * stride + j;
            const c = (i + 1) * stride + (j + 1);
            const d = i * stride + (j + 1);
            sIdx.push(a, d, b, b, d, c);
          }
        }
        const sGeo = new THREE.BufferGeometry();
        sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
        sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
        sGeo.setAttribute('color', new THREE.Float32BufferAttribute(sCol, 3));
        sGeo.setIndex(sIdx);
        sGeo.computeVertexNormals();
        g.add(new THREE.Mesh(sGeo, coatWoolMat));

        // Hốc tối lòng cổ tay áo (cuff hollow interior)
        const cuffPt = curve.getPointAt(1.0);
        const cuffPlugGeo = new THREE.CylinderGeometry(0.028, 0.031, 0.026, 16, 1, false);
        const plugColors = new Float32Array(cuffPlugGeo.attributes.position.count * 3);
        for (let k = 0; k < plugColors.length; k += 3) {
          plugColors[k] = 0.24; plugColors[k + 1] = 0.20; plugColors[k + 2] = 0.20;
        }
        cuffPlugGeo.setAttribute('color', new THREE.BufferAttribute(plugColors, 3));
        const cuffPlug = new THREE.Mesh(cuffPlugGeo, coatLiningMat);
        cuffPlug.scale.set(0.76, 1, 0.96);
        cuffPlug.position.set(cuffPt.x, cuffPt.y + 0.011, cuffPt.z - 0.002);
        g.add(cuffPlug);
      };
      buildSleeve(-1);
      buildSleeve(1);

      // Cổ đứng bo tròn + 2 ve cổ áo (notched lapels) mở chữ V rõ quanh móc gỗ
      const buildPatchWithAO = (geo, ao = 0.88) => {
        const cnt = geo.attributes.position.count;
        const cArr = new Float32Array(cnt * 3);
        for (let i = 0; i < cnt; i++) {
          cArr[i * 3] = ao;
          cArr[i * 3 + 1] = ao * 0.96;
          cArr[i * 3 + 2] = ao * 0.96;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cArr, 3));
        return geo;
      };
      const collarCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.037, topY - 0.014, 0.030),
        new THREE.Vector3(-0.047, topY + 0.001, -0.006),
        new THREE.Vector3(0.0, topY + 0.010, -0.039),
        new THREE.Vector3(0.047, topY + 0.001, -0.006),
        new THREE.Vector3(0.037, topY - 0.014, 0.030)
      ]);
      g.add(new THREE.Mesh(buildPatchWithAO(new THREE.TubeGeometry(collarCurve, 24, 0.0135, 10, false), 0.90), coatWoolMat));

      const lapelShape = new THREE.Shape();
      lapelShape.moveTo(0, 0);
      lapelShape.lineTo(0.058, -0.046);
      lapelShape.lineTo(0.036, -0.072);
      lapelShape.lineTo(0.052, -0.098);
      lapelShape.lineTo(0.0, -0.22);
      lapelShape.lineTo(-0.016, -0.06);
      lapelShape.closePath();
      const lapelGeo = buildPatchWithAO(new THREE.ExtrudeGeometry(lapelShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.004,
        bevelThickness: 0.004
      }), 0.95);
      for (const s of [-1, 1]) {
        const lapel = new THREE.Mesh(lapelGeo, coatWoolMat);
        lapel.scale.x = s;
        lapel.position.set(s * 0.030, topY - 0.018, 0.088);
        lapel.rotation.set(-0.08, s * 0.24, s * -0.10);
        g.add(lapel);
      }

      // Hàng cúc sừng tối màu dọc theo đúng mặt vạt chồng (lấy tọa độ từ evalTorso)
      const btnGeo = new THREE.CylinderGeometry(0.013, 0.013, 0.007, 14);
      btnGeo.rotateX(Math.PI / 2);
      for (let i = 0; i < buttonCount; i++) {
        const vBtn = THREE.MathUtils.lerp(0.28, 0.68, buttonCount > 1 ? i / (buttonCount - 1) : 0);
        const surf = evalTorso(0.02, vBtn, 0.005);
        const btn = new THREE.Mesh(btnGeo, coatButtonMat);
        btn.position.copy(surf.pos);
        btn.rotation.y = Math.sin(surf.theta) * 0.25;
        g.add(btn);
      }

      // 2 nắp túi hông bám sát sóng nếp vải (sample trực tiếp từ evalTorso)
      const buildPocketFlap = (uCenter, vTop) => {
        const uHalf = 0.068;
        const flapH = 0.044;
        const pPos = [], pUv = [], pCol = [], pIdx = [];
        const cols = 8;
        for (let i = 0; i <= cols; i++) {
          const t = i / cols;
          const u = uCenter + (t - 0.5) * uHalf * 2;
          const topPt = evalTorso(u, vTop, 0.011).pos;
          const botPt = evalTorso(u, vTop + flapH / coatLength, 0.013).pos;
          pPos.push(topPt.x, topPt.y, topPt.z, botPt.x, botPt.y, botPt.z);
          pUv.push(t, 0, t, 0.25);
          pCol.push(0.92, 0.88, 0.88, 0.78, 0.74, 0.74);
        }
        for (let i = 0; i < cols; i++) {
          const a = i * 2;
          pIdx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
        const fGeo = new THREE.BufferGeometry();
        fGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
        fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(pUv, 2));
        fGeo.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3));
        fGeo.setIndex(pIdx);
        fGeo.computeVertexNormals();
        g.add(new THREE.Mesh(fGeo, coatWoolMat));
      };
      buildPocketFlap(0.115, 0.57);
      buildPocketFlap(0.885, 0.57);

      // Đai nửa lưng mảnh nhẹ cho áo nữ bên trái (phom cặp đôi tinh tế)
      if (hasBackHalfBelt) {
        const bPos = [], bUv = [], bCol = [], bIdx = [];
        const bCols = 14;
        for (let i = 0; i <= bCols; i++) {
          const t = i / bCols;
          const u = THREE.MathUtils.lerp(0.36, 0.64, t);
          const topPt = evalTorso(u, 0.42, 0.010).pos;
          const botPt = evalTorso(u, 0.465, 0.010).pos;
          bPos.push(topPt.x, topPt.y, topPt.z, botPt.x, botPt.y, botPt.z);
          bUv.push(t, 0, t, 0.2);
          bCol.push(0.88, 0.84, 0.84, 0.78, 0.74, 0.74);
        }
        for (let i = 0; i < bCols; i++) {
          const a = i * 2;
          bIdx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
        }
        const bGeo = new THREE.BufferGeometry();
        bGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
        bGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
        bGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
        bGeo.setIndex(bIdx);
        bGeo.computeVertexNormals();
        g.add(new THREE.Mesh(bGeo, coatWoolMat));
      }

      return g;
    };

    // 2) Treo 2 áo dạ đỏ đô #722F37 nâng gọn sát chốt (Δy_lift = +0.034), thanh móc gỗ ẩn hoàn toàn trong vai áo
    const COAT_LIFT_Y = 0.034;
    const leftCoatGroup = new THREE.Group();
    leftCoatGroup.position.copy(leftCoatNeck);
    leftCoatGroup.rotation.y = -Math.PI / 2 - 0.26;
    leftCoatGroup.rotation.z = 0.025;
    leftCoatGroup.add(buildWoodenHanger({ shoulderSpan: 0.34, liftY: COAT_LIFT_Y }));
    const leftCoatMesh = buildDrapedCoat({
      shoulderSpan: 0.34,
      coatLength: 0.88,
      waistTaper: 0.88,
      hemFlare: 1.18,
      buttonCount: 3,
      hasBackHalfBelt: true,
      seed: 17
    });
    leftCoatMesh.position.y = COAT_LIFT_Y;
    leftCoatGroup.add(leftCoatMesh);
    coatRack.add(leftCoatGroup);

    const rightCoatGroup = new THREE.Group();
    rightCoatGroup.position.copy(rightCoatNeck);
    rightCoatGroup.rotation.y = -Math.PI / 2 + 0.28;
    rightCoatGroup.rotation.z = -0.025;
    rightCoatGroup.add(buildWoodenHanger({ shoulderSpan: 0.38, liftY: COAT_LIFT_Y }));
    const rightCoatMesh = buildDrapedCoat({
      shoulderSpan: 0.38,
      coatLength: 1.00,
      waistTaper: 0.96,
      hemFlare: 1.09,
      buttonCount: 4,
      hasBackHalfBelt: false,
      seed: 53
    });
    rightCoatMesh.position.y = COAT_LIFT_Y;
    rightCoatGroup.add(rightCoatMesh);
    coatRack.add(rightCoatGroup);

    // 3) Hai khăn len đan gân dày dặn: vòng gập vuông góc trục chốt gỗ, nằm hoàn toàn phía sau núm đồng, 2 đuôi rủ thẳng theo trọng lực (-Y)
    const buildDrapedScarf = ({ frame, mat, fringeMat: fMat, sideSign, outerLen, innerLen, twistDeg }) => {
      const g = new THREE.Group();
      const pegRadius = 0.015;
      const thick = 0.011;
      const rCenter = pegRadius + thick * 0.5 + 0.0025; // 0.0230 — mặt trong khăn cách đều mặt chốt ~0.0025 (0 xuyên!)
      const { pos: p0, axis, up, perp } = frame;

      // Xác định phía ngoài (perpOuter) và phía trong (perpInner) theo dấu Z để 2 dải buông tách thoáng khỏi trụ cột
      const pOuter = perp.clone().multiplyScalar(Math.sign(perp.z) === Math.sign(sideSign) ? 1 : -1);
      const pInner = pOuter.clone().negate();

      // Vòng cung bán nguyệt ôm khít mặt trên chốt trong mặt phẳng (perp, up) vuông góc hoàn toàn với trục chốt
      const archA = p0.clone().addScaledVector(pOuter, rCenter);
      const archB = p0.clone().addScaledVector(pOuter, rCenter * Math.SQRT1_2).addScaledVector(up, rCenter * Math.SQRT1_2);
      const archTop = p0.clone().addScaledVector(up, rCenter);
      const archC = p0.clone().addScaledVector(pInner, rCenter * Math.SQRT1_2).addScaledVector(up, rCenter * Math.SQRT1_2);
      const archD = p0.clone().addScaledVector(pInner, rCenter);

      // Hai dải buông thẳng theo -Y từ 2 đầu vòng cung (đẩy rất nhẹ ra -X ~0.016–0.038 chỉ để lướt êm phía trước áo, 0 chìa xa lơ lửng)
      const tailOuter = (dy, outX, outZ) => new THREE.Vector3(archA.x - outX, archA.y - dy, archA.z + outZ * sideSign);
      const tailInner = (dy, outX, outZ) => new THREE.Vector3(archD.x - outX, archD.y - dy, archD.z + outZ * sideSign);

      const curvePts = [
        tailOuter(outerLen, 0.038, 0.016),
        tailOuter(outerLen * 0.72, 0.035, 0.008),
        tailOuter(outerLen * 0.36, 0.028, 0.015),
        tailOuter(0.11, 0.016, 0.006),
        archA,
        archB,
        archTop,
        archC,
        archD,
        tailInner(0.11, 0.016, -0.004),
        tailInner(innerLen * 0.36, 0.026, -0.010),
        tailInner(innerLen * 0.72, 0.033, -0.002),
        tailInner(innerLen, 0.036, -0.008)
      ];
      const curve = new THREE.CatmullRomCurve3(curvePts);

      // Tìm tham số s tại đỉnh vòng gập archTop để căn chính xác dải phẳng theo trục chốt & không xoắn trên chốt
      let sTop = 0.5;
      let bestTopDist = Infinity;
      for (let i = 0; i <= 120; i++) {
        const s = i / 120;
        const d2 = curve.getPointAt(s).distanceToSquared(archTop);
        if (d2 < bestTopDist) {
          bestTopDist = d2;
          sTop = s;
        }
      }

      const sSegs = 60;
      const rSegs = 12;
      const pos = [], uv = [], col = [], idx = [];
      const tangent = new THREE.Vector3();
      const sideVec = new THREE.Vector3();
      const normVec = new THREE.Vector3();
      const tmpRot = new THREE.Vector3();
      for (let i = 0; i <= sSegs; i++) {
        const s = i / sSegs;
        const pt = curve.getPointAt(s);
        curve.getTangentAt(s, tangent).normalize();
        // Mặt phẳng bề rộng luôn giữ song song trục chốt `axis` qua vòng gập -> rìa trước cách xa núm đồng
        sideVec.copy(axis).addScaledVector(tangent, -axis.dot(tangent));
        if (sideVec.lengthSq() < 1e-4) sideVec.set(1, 0, 0);
        sideVec.normalize();
        normVec.crossVectors(tangent, sideVec).normalize();

        const distFromHook = Math.abs(s - sTop);
        // Nép gọn trên thanh chốt (halfW = 0.021 -> cách sau núm đồng rõ ràng), trải mềm xuống 2 dải đuôi (0.038)
        const halfW = THREE.MathUtils.lerp(0.021, 0.038, THREE.MathUtils.smoothstep(distFromHook, 0.07, 0.22));
        const halfT = thick * 0.5;
        // Giữ phẳng dọc trục chốt trên vòng gập; chỉ xoay nhẹ mặt dải đuôi dưới để thấy rõ bản len đan gân từ góc chếch
        const twistEnv = THREE.MathUtils.smoothstep(distFromHook, 0.08, 0.26);
        const twistRad = THREE.MathUtils.degToRad(twistDeg) * twistEnv * Math.sign(s - sTop || 1);
        const cosTw = Math.cos(twistRad);
        const sinTw = Math.sin(twistRad);
        for (let j = 0; j <= rSegs; j++) {
          const v = j / rSegs;
          const ang = v * Math.PI * 2;
          const cw = Math.sign(Math.cos(ang)) * Math.pow(Math.abs(Math.cos(ang)), 0.55) * halfW;
          const ct = Math.sign(Math.sin(ang)) * Math.pow(Math.abs(Math.sin(ang)), 0.65) * halfT;
          tmpRot.set(
            sideVec.x * (cw * cosTw - ct * sinTw) + normVec.x * (cw * sinTw + ct * cosTw),
            sideVec.y * (cw * cosTw - ct * sinTw) + normVec.y * (cw * sinTw + ct * cosTw),
            sideVec.z * (cw * cosTw - ct * sinTw) + normVec.z * (cw * sinTw + ct * cosTw)
          );
          pos.push(pt.x + tmpRot.x, pt.y + tmpRot.y, pt.z + tmpRot.z);
          uv.push(v * 2.0, s * 2.6);
          const hookAO = 1.0 - 0.16 * Math.exp(-Math.pow(distFromHook / 0.07, 2));
          col.push(hookAO, hookAO * 0.98, hookAO * 0.96);
        }
      }
      const stride = rSegs + 1;
      for (let i = 0; i < sSegs; i++) {
        for (let j = 0; j < rSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          idx.push(a, d, b, b, d, c);
        }
      }
      const scarfGeo = new THREE.BufferGeometry();
      scarfGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      scarfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      scarfGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      scarfGeo.setIndex(idx);
      scarfGeo.computeVertexNormals();
      g.add(new THREE.Mesh(scarfGeo, mat));

      // 6 sợi tua rua ngắn mềm buông thẳng theo trọng lực (-Y) ở cả 2 đầu khăn
      const addFringes = (endPt, fringeCount, sEnd) => {
        const endTan = curve.getTangentAt(sEnd).normalize();
        const fSide = axis.clone().addScaledVector(endTan, -axis.dot(endTan)).normalize();
        const distEnd = Math.abs(sEnd - sTop);
        const twEnd = THREE.MathUtils.degToRad(twistDeg) * THREE.MathUtils.smoothstep(distEnd, 0.08, 0.26) * Math.sign(sEnd - sTop || 1);
        const fDir = new THREE.Vector3(
          fSide.x * Math.cos(twEnd),
          0,
          fSide.z * Math.cos(twEnd) + Math.sin(twEnd) * (fSide.x >= 0 ? -1 : 1)
        ).normalize();
        for (let k = 0; k < fringeCount; k++) {
          const f = (k / (fringeCount - 1)) - 0.5;
          const flen = 0.056 + (k % 2) * 0.011;
          const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0033, flen, 6), fMat);
          strand.position.set(
            endPt.x + fDir.x * f * 0.060,
            endPt.y - flen * 0.48,
            endPt.z + fDir.z * f * 0.060
          );
          strand.rotation.z = f * 0.06 * sideSign;
          g.add(strand);
        }
      };
      addFringes(curvePts[0], 6, 0.0);
      addFringes(curvePts[curvePts.length - 1], 6, 1.0);
      return g;
    };

    coatRack.add(buildDrapedScarf({
      frame: leftScarfFrame,
      mat: creamScarfMat,
      fringeMat: creamFringeMat,
      sideSign: -1,
      outerLen: 0.74,
      innerLen: 0.58,
      twistDeg: 54
    }));
    coatRack.add(buildDrapedScarf({
      frame: rightScarfFrame,
      mat: burgundyScarfMat,
      fringeMat: burgundyFringeMat,
      sideSign: 1,
      outerLen: 0.60,
      innerLen: 0.76,
      twistDeg: -52
    }));

    // 4) Hai mũ len đôi kích thước 1:1 đảo màu, bịt kín lòng tối bên trong & chụp chặt lên đầu 2 chốt gỗ đỉnh
    const createBeanie = (scale, crownHex, brimHex, liningHex) => {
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
      const liningMat = new THREE.MeshStandardMaterial({
        color: liningHex,
        emissive: '#241412',
        emissiveIntensity: 0.05,
        roughness: 0.96,
        metalness: 0,
        side: THREE.DoubleSide
      });
      liningMat.userData.coatLightRole = 'beanie_lining';

      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), crownMat);
      crown.scale.set(1, 1.18, 0.92);
      g.add(crown);
      // Lót tối mặt trong vòm mũ + nắp đáy tụt nhẹ bên trong vành để không bao giờ lộ khoảng rỗng
      const liningDome = new THREE.Mesh(new THREE.SphereGeometry(0.111, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.66), liningMat);
      liningDome.scale.set(1, 1.15, 0.90);
      g.add(liningDome);
      const liningCap = new THREE.Mesh(new THREE.CircleGeometry(0.098, 16), liningMat);
      liningCap.rotation.x = Math.PI / 2;
      liningCap.position.y = -0.020;
      g.add(liningCap);

      const brim = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.032, 8, 18), brimMat);
      brim.rotation.x = Math.PI / 2;
      brim.position.y = -0.025;
      g.add(brim);
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), brimMat);
      pom.position.set(-0.030, 0.142, 0); // Pom-pom rủ mềm xuống dưới theo trọng lực khi nón gục về trước
      g.add(pom);
      g.scale.setScalar(scale);
      return g;
    };
    // Gục mạnh cả 2 nón len ~74°–79° về phía roomFrontDir = (-1, 0, 0), tách thoáng & lệch tự nhiên, neo chặt trên 2 chốt gỗ đỉnh
    const leftBeaniePivot = new THREE.Group();
    leftBeaniePivot.position.copy(hookLeftBeanie).add(new THREE.Vector3(0, -0.008, -0.022));
    leftBeaniePivot.rotation.order = 'YXZ';
    leftBeaniePivot.rotation.set(0.14, -0.09, THREE.MathUtils.degToRad(79));
    const leftBeanie = createBeanie(0.96, '#7a252d', '#d4be9e', '#200b0f');
    leftBeanie.position.set(-0.044, -0.036, 0);
    leftBeaniePivot.add(leftBeanie);
    coatRack.add(leftBeaniePivot);

    const rightBeaniePivot = new THREE.Group();
    rightBeaniePivot.position.copy(hookRightBeanie).add(new THREE.Vector3(0, 0.002, 0.022));
    rightBeaniePivot.rotation.order = 'YXZ';
    rightBeaniePivot.rotation.set(-0.10, 0.07, THREE.MathUtils.degToRad(74));
    const rightBeanie = createBeanie(0.96, '#d4be9e', '#7a252d', '#473e34');
    rightBeanie.position.set(-0.034, -0.024, 0);
    rightBeaniePivot.add(rightBeanie);
    coatRack.add(rightBeaniePivot);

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

    // 6) Hai đôi ủng mùa đông nâu cổ lông kem dáng mượt, ống bầu dục rộng, cổ lông tròn & lòng rỗng sâu (đều cỡ 1:1)
    const createBootSuedeTextures = (seed) => {
      const size = 256;
      const bCanvas = document.createElement('canvas');
      bCanvas.width = size;
      bCanvas.height = size;
      const rCanvas = document.createElement('canvas');
      rCanvas.width = size;
      rCanvas.height = size;
      const bCtx = bCanvas.getContext('2d');
      const rCtx = rCanvas.getContext('2d');
      const bImg = bCtx.createImageData(size, size);
      const rImg = rCtx.createImageData(size, size);
      const rng = createSeededRandom(seed);
      for (let i = 0; i < size * size; i++) {
        const n = rng();
        const bVal = Math.floor(110 + (n - 0.5) * 44);
        const rVal = Math.floor(218 + (rng() - 0.5) * 28);
        const o = i * 4;
        bImg.data[o] = bImg.data[o + 1] = bImg.data[o + 2] = bVal;
        bImg.data[o + 3] = 255;
        rImg.data[o] = rImg.data[o + 1] = rImg.data[o + 2] = rVal;
        rImg.data[o + 3] = 255;
      }
      bCtx.putImageData(bImg, 0, 0);
      rCtx.putImageData(rImg, 0, 0);
      const makeTex = (canvas) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(2.0, 2.0);
        return tex;
      };
      return { bumpMap: makeTex(bCanvas), roughnessMap: makeTex(rCanvas) };
    };

    const createBootFleeceTextures = (seed) => {
      const size = 256;
      const bCanvas = document.createElement('canvas');
      bCanvas.width = size;
      bCanvas.height = size;
      const rCanvas = document.createElement('canvas');
      rCanvas.width = size;
      rCanvas.height = size;
      const bCtx = bCanvas.getContext('2d');
      const rCtx = rCanvas.getContext('2d');
      bCtx.fillStyle = '#7c7c7c';
      bCtx.fillRect(0, 0, size, size);
      rCtx.fillStyle = '#e8e8e8';
      rCtx.fillRect(0, 0, size, size);
      const rng = createSeededRandom(seed);
      for (let i = 0; i < 650; i++) {
        const cx = rng() * size;
        const cy = rng() * size;
        const rad = 2.0 + rng() * 5.0;
        const g = Math.floor(155 + rng() * 75);
        bCtx.fillStyle = `rgba(${g},${g},${g},0.28)`;
        bCtx.beginPath();
        bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        bCtx.fill();
        const d = Math.floor(45 + rng() * 45);
        bCtx.fillStyle = `rgba(${d},${d},${d},0.20)`;
        bCtx.beginPath();
        bCtx.arc(cx + 1.5, cy + 1.5, rad * 0.65, 0, Math.PI * 2);
        bCtx.fill();
        const rv = Math.floor(220 + rng() * 30);
        rCtx.fillStyle = `rgba(${rv},${rv},${rv},0.32)`;
        rCtx.beginPath();
        rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
        rCtx.fill();
      }
      const makeTex = (canvas) => {
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(3.2, 1.4);
        return tex;
      };
      return { bumpMap: makeTex(bCanvas), roughnessMap: makeTex(rCanvas) };
    };

    const bootSuedeTex = createBootSuedeTextures(8311);
    const bootFleeceTex = createBootFleeceTextures(8377);

    const bootMaterial = new THREE.MeshStandardMaterial({
      color: '#4c2a18',
      bumpMap: bootSuedeTex.bumpMap,
      bumpScale: 0.008,
      roughnessMap: bootSuedeTex.roughnessMap,
      emissive: '#26140b',
      emissiveIntensity: 0.14,
      roughness: 0.88,
      metalness: 0.0,
      vertexColors: true
    });
    bootMaterial.userData.coatLightRole = 'boot_leather';

    const bootFur = new THREE.MeshStandardMaterial({
      map: furnitureTextures.textileTexture,
      bumpMap: bootFleeceTex.bumpMap,
      bumpScale: 0.014,
      roughnessMap: bootFleeceTex.roughnessMap,
      color: '#cfb99c',
      emissive: '#4d3724',
      emissiveIntensity: 0.14,
      roughness: 0.92,
      metalness: 0.0,
      vertexColors: true
    });
    bootFur.userData.coatLightRole = 'boot_fur';

    const bootSoleMat = new THREE.MeshStandardMaterial({
      color: '#2a170d',
      emissive: '#2b180e',
      emissiveIntensity: 0.08,
      roughness: 0.93,
      metalness: 0.0
    });
    bootSoleMat.userData.coatLightRole = 'boot_sole';

    const bootLiningMat = new THREE.MeshStandardMaterial({
      color: '#261812',
      emissive: '#261812',
      emissiveIntensity: 0.05,
      roughness: 0.97,
      metalness: 0.0,
      side: THREE.DoubleSide,
      vertexColors: true
    });
    bootLiningMat.userData.coatLightRole = 'boot_lining';

    // Shared procedural geometries for 4 identical winter boots (local -X = toe, +X = heel, y = 0 flat sole bottom)
    const buildWinterBootGeometries = () => {
      // 1) Đế giày bo tròn (sole footprint x ∈ [-0.325, +0.175], width 0.210, height 0.044)
      const soleShape = new THREE.Shape();
      const solePts = 36;
      const soleXMin = -0.321;
      const soleXMax = 0.171;
      const soleXC = (soleXMin + soleXMax) * 0.5;
      const soleRx = (soleXMax - soleXMin) * 0.5;
      const soleBaseHalfW = 0.101;
      for (let i = 0; i <= solePts; i++) {
        const a = (i / solePts) * Math.PI * 2;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const x = soleXC + ca * soleRx;
        // Thu gọn nhẹ gót (+X) và eo giữa (x ≈ -0.04), mũi (-X) bầu tròn êm
        const heelFactor = ca > 0 ? THREE.MathUtils.lerp(1.0, 0.90, ca * ca) : 1.0;
        const archPinch = 1.0 - 0.08 * Math.exp(-Math.pow((x - (-0.04)) / 0.11, 2));
        const toeRound = ca < 0 ? Math.pow(Math.abs(sa), 0.92) * Math.sign(sa) : sa;
        const yShape = toeRound * soleBaseHalfW * heelFactor * archPinch;
        if (i === 0) soleShape.moveTo(x, yShape);
        else soleShape.lineTo(x, yShape);
      }
      soleShape.closePath();
      const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelSegments: 2,
        bevelSize: 0.004,
        bevelThickness: 0.004
      });
      soleGeo.rotateX(-Math.PI / 2);
      soleGeo.translate(0, 0.004, 0);
      soleGeo.computeVertexNormals();

      // 2) Thân giày + chuyển tiếp mu chân + ống bầu dục liền khối (không gờ 90°, mở miệng trên)
      const xFrontSpline = new THREE.SplineCurve([
        new THREE.Vector2(0.040, -0.319),
        new THREE.Vector2(0.068, -0.315),
        new THREE.Vector2(0.102, -0.285),
        new THREE.Vector2(0.130, -0.215),
        new THREE.Vector2(0.158, -0.145),
        new THREE.Vector2(0.205, -0.098),
        new THREE.Vector2(0.280, -0.083),
        new THREE.Vector2(0.395, -0.085),
        new THREE.Vector2(0.515, -0.088)
      ]);
      const xBackSpline = new THREE.SplineCurve([
        new THREE.Vector2(0.040, 0.169),
        new THREE.Vector2(0.095, 0.175),
        new THREE.Vector2(0.195, 0.158),
        new THREE.Vector2(0.340, 0.164),
        new THREE.Vector2(0.515, 0.172)
      ]);
      const halfWSpline = new THREE.SplineCurve([
        new THREE.Vector2(0.040, 0.099),
        new THREE.Vector2(0.095, 0.096),
        new THREE.Vector2(0.195, 0.083),
        new THREE.Vector2(0.355, 0.086),
        new THREE.Vector2(0.515, 0.090)
      ]);
      const evalSplineAtY = (curve, targetY, samples = 80) => {
        let prev = curve.getPoint(0);
        if (targetY <= prev.x) return prev.y;
        for (let s = 1; s <= samples; s++) {
          const cur = curve.getPoint(s / samples);
          if (targetY <= cur.x) {
            const frac = (targetY - prev.x) / Math.max(1e-6, cur.x - prev.x);
            return THREE.MathUtils.lerp(prev.y, cur.y, frac);
          }
          prev = cur;
        }
        return prev.y;
      };

      const nAng = 32;
      const nH = 26;
      const uPos = [];
      const uUv = [];
      const uCol = [];
      const uIdx = [];
      for (let iy = 0; iy <= nH; iy++) {
        const t = Math.pow(iy / nH, 1.35);
        const y = THREE.MathUtils.lerp(0.040, 0.515, t);
        const xFront = evalSplineAtY(xFrontSpline, y);
        const xBack = evalSplineAtY(xBackSpline, y);
        const xC = (xFront + xBack) * 0.5;
        const rx = (xBack - xFront) * 0.5;
        const baseRz = evalSplineAtY(halfWSpline, y);
        const footBlend = 1.0 - THREE.MathUtils.smoothstep(y, 0.08, 0.22);
        for (let ia = 0; ia <= nAng; ia++) {
          const u = ia / nAng;
          const ang = u * Math.PI * 2;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          // Đầy đặn nhẹ vùng mũi, hơi thon gót ở phần bàn chân dưới
          const heelNarrow = ca > 0 ? THREE.MathUtils.lerp(1.0, 0.90, ca * ca * footBlend) : 1.0;
          const toeFull = ca < 0 ? 1.0 + 0.05 * Math.sin(Math.min(1, -ca) * Math.PI) * footBlend : 1.0;
          const x = xC + ca * rx;
          const z = sa * baseRz * heelNarrow * toeFull;
          uPos.push(x, y, z);
          uUv.push(u * 2.0, (y - 0.040) / 0.475);
          // AO nhẹ sát mép đế và dưới vành cổ lông
          const soleAo = THREE.MathUtils.lerp(0.86, 1.0, THREE.MathUtils.smoothstep(y, 0.040, 0.095));
          const cuffAo = THREE.MathUtils.lerp(1.0, 0.85, THREE.MathUtils.smoothstep(y, 0.455, 0.515));
          const ao = soleAo * cuffAo;
          uCol.push(ao, ao * 0.96, ao * 0.94);
        }
      }
      const uStride = nAng + 1;
      for (let iy = 0; iy < nH; iy++) {
        for (let ia = 0; ia < nAng; ia++) {
          const a = iy * uStride + ia;
          const b = a + 1;
          const c = a + uStride;
          const d = c + 1;
          uIdx.push(a, c, b, b, c, d);
        }
      }
      const upperGeo = new THREE.BufferGeometry();
      upperGeo.setAttribute('position', new THREE.Float32BufferAttribute(uPos, 3));
      upperGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uUv, 2));
      upperGeo.setAttribute('color', new THREE.Float32BufferAttribute(uCol, 3));
      upperGeo.setIndex(uIdx);
      upperGeo.computeVertexNormals();

      // 3) Vành cổ lông kem cuộn tròn dày (oval donut khép kín ôm miệng ống)
      const cuffCenterX = 0.042;
      const cuffCenterY = 0.525;
      const cuffRx = 0.126;
      const cuffRz = 0.087;
      const tRadH = 0.025;
      const tRadV = 0.046;
      const nRing = 36;
      const nPhi = 16;
      const fPos = [];
      const fUv = [];
      const fCol = [];
      const fIdx = [];
      for (let iu = 0; iu <= nRing; iu++) {
        const uFrac = iu / nRing;
        const u = uFrac * Math.PI * 2;
        const cu = Math.cos(u);
        const su = Math.sin(u);
        const cx = cuffCenterX + cu * cuffRx;
        const cz = su * cuffRz;
        // Pháp tuyến ngoài của đường bầu dục trên mặt phẳng XZ
        let nx = cu / cuffRx;
        let nz = su / cuffRz;
        const nLen = Math.hypot(nx, nz) || 1;
        nx /= nLen;
        nz /= nLen;
        for (let iv = 0; iv <= nPhi; iv++) {
          const vFrac = iv / nPhi;
          const v = vFrac * Math.PI * 2;
          const cv = Math.cos(v);
          const sv = Math.sin(v);
          const wobble = 0.0020 * Math.sin(u * 7 + v * 2) + 0.0014 * Math.cos(u * 11 - v * 3);
          const rh = tRadH + wobble;
          const rv = tRadV + wobble * 1.1;
          const x = cx + nx * cv * rh;
          const z = cz + nz * cv * rh;
          const y = cuffCenterY + sv * rv;
          fPos.push(x, y, z);
          fUv.push(uFrac * 2.0, vFrac);
          // AO nhẹ ở mặt đáy và mép trong gập xuống lòng ống
          const bottomCrease = Math.max(0, -sv);
          const innerTuck = Math.max(0, -cv) * 0.45;
          const shade = clamp(1.0 - 0.16 * bottomCrease - 0.10 * innerTuck, 0.80, 1.0);
          fCol.push(shade, shade * 0.99, shade * 0.97);
        }
      }
      const fStride = nPhi + 1;
      for (let iu = 0; iu < nRing; iu++) {
        for (let iv = 0; iv < nPhi; iv++) {
          const a = iu * fStride + iv;
          const b = a + 1;
          const c = a + fStride;
          const d = c + 1;
          fIdx.push(a, b, c, b, d, c);
        }
      }
      const furGeo = new THREE.BufferGeometry();
      furGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
      furGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
      furGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
      furGeo.setIndex(fIdx);
      furGeo.computeVertexNormals();

      // 4) Khoang lỗ xỏ chân rỗng sâu (~46.8% chiều cao ống, đáy kín tối chống xuyên thảm)
      const cavTopY = 0.525;
      const cavBotY = 0.275;
      const cavTopRx = 0.108;
      const cavTopRz = 0.069;
      const cavBotRx = 0.088;
      const cavBotRz = 0.054;
      const cSegs = 32;
      const cRings = 8;
      const lPos = [];
      const lUv = [];
      const lCol = [];
      const lIdx = [];
      for (let ir = 0; ir <= cRings; ir++) {
        const f = ir / cRings;
        const y = THREE.MathUtils.lerp(cavTopY, cavBotY, f);
        const rx = THREE.MathUtils.lerp(cavTopRx, cavBotRx, f);
        const rz = THREE.MathUtils.lerp(cavTopRz, cavBotRz, f);
        const shade = THREE.MathUtils.lerp(0.92, 0.44, Math.pow(f, 0.85));
        for (let ia = 0; ia <= cSegs; ia++) {
          const u = ia / cSegs;
          const ang = u * Math.PI * 2;
          lPos.push(cuffCenterX + Math.cos(ang) * rx, y, Math.sin(ang) * rz);
          lUv.push(u, f);
          lCol.push(shade, shade * 0.90, shade * 0.84);
        }
      }
      const lStride = cSegs + 1;
      for (let ir = 0; ir < cRings; ir++) {
        for (let ia = 0; ia < cSegs; ia++) {
          const a = ir * lStride + ia;
          const b = a + 1;
          const c = a + lStride;
          const d = c + 1;
          lIdx.push(a, b, c, b, d, c);
        }
      }
      // Đóng đáy khoang nỉ tối
      const botStart = cRings * lStride;
      const centerIdx = lPos.length / 3;
      lPos.push(cuffCenterX, cavBotY, 0);
      lUv.push(0.5, 1.0);
      lCol.push(0.42, 0.36, 0.32);
      for (let ia = 0; ia < cSegs; ia++) {
        lIdx.push(centerIdx, botStart + ia + 1, botStart + ia);
      }
      const liningGeo = new THREE.BufferGeometry();
      liningGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
      liningGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lUv, 2));
      liningGeo.setAttribute('color', new THREE.Float32BufferAttribute(lCol, 3));
      liningGeo.setIndex(lIdx);
      liningGeo.computeVertexNormals();

      return { soleGeo, upperGeo, furGeo, liningGeo };
    };

    const bootGeos = buildWinterBootGeometries();
    const buildWinterBoot = () => {
      const boot = new THREE.Group();
      boot.add(new THREE.Mesh(bootGeos.soleGeo, bootSoleMat));
      boot.add(new THREE.Mesh(bootGeos.upperGeo, bootMaterial));
      boot.add(new THREE.Mesh(bootGeos.furGeo, bootFur));
      boot.add(new THREE.Mesh(bootGeos.liningGeo, bootLiningMat));
      return boot;
    };

    // Xếp thẳng hàng ngang 4 chiếc đều cỡ đối xứng trên thảm (hở rõ giữa từng chiếc & giữa 2 đôi, cách xa biên thảm/chân đế)
    const bootX = doormatX + 0.075;
    const bootZPositions = [
      doormatZ - 0.393,
      doormatZ - 0.139,
      doormatZ + 0.139,
      doormatZ + 0.393
    ];
    for (let i = 0; i < bootZPositions.length; i++) {
      const boot = buildWinterBoot();
      boot.position.set(bootX, doormatTopY, bootZPositions[i]);
      bootsMatGroup.add(boot);
      boot.updateMatrixWorld(true);
      const bootBox = new THREE.Box3().setFromObject(boot);
      boot.position.y += (doormatTopY - bootBox.min.y) + 0.0005;
    }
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
          let role = origMat.userData?.coatLightRole || 'wood_leather';
          let emissiveHex = '#4a321f';
          let offIntensity = 0.22;
          let onIntensity = 0.06;
          if (role === 'coat_wool') {
            emissiveHex = '#5a2228'; offIntensity = 0.25; onIntensity = 0.06;
          } else if (role === 'coat_lining') {
            emissiveHex = '#381218'; offIntensity = 0.10; onIntensity = 0.04;
          } else if (role === 'coat_button') {
            emissiveHex = '#422c1d'; offIntensity = 0.14; onIntensity = 0.05;
          } else if (role === 'hanger_wood') {
            emissiveHex = '#4a321f'; offIntensity = 0.20; onIntensity = 0.06;
          } else if (role === 'hanger_metal') {
            emissiveHex = '#3d3528'; offIntensity = 0.08; onIntensity = 0.04;
          } else if (role === 'scarf_cream') {
            emissiveHex = '#5c472c'; offIntensity = 0.24; onIntensity = 0.06;
          } else if (role === 'scarf_burgundy') {
            emissiveHex = '#662830'; offIntensity = 0.29; onIntensity = 0.06;
          } else if (role === 'scarf_fringe_cream') {
            emissiveHex = '#5c472c'; offIntensity = 0.22; onIntensity = 0.05;
          } else if (role === 'scarf_fringe_burgundy') {
            emissiveHex = '#64272f'; offIntensity = 0.26; onIntensity = 0.05;
          } else if (role === 'beanie_lining') {
            emissiveHex = '#241412'; offIntensity = 0.05; onIntensity = 0.02;
          } else if (role === 'boot_sole') {
            emissiveHex = '#2b180e'; offIntensity = 0.08; onIntensity = 0.03;
          } else if (role === 'boot_lining') {
            emissiveHex = '#261812'; offIntensity = 0.05; onIntensity = 0.015;
          } else if (origMat === rackBrassMat) {
            role = 'brass_hook';
            emissiveHex = '#4a321f';
            offIntensity = 0.20;
            onIntensity = 0.06;
          } else if (origMat === rackWoodMat) {
            role = 'rack_wood';
            emissiveHex = '#4a321f';
            offIntensity = 0.22;
            onIntensity = 0.06;
          } else if (role === 'boot_leather' || origMat === bootMaterial) {
            role = 'boot_leather';
            emissiveHex = '#4a321f';
            offIntensity = 0.22;
            onIntensity = 0.06;
          } else if (origMat === doormatMat) {
            role = 'doormat';
            emissiveHex = '#5c472c';
            offIntensity = 0.22;
            onIntensity = 0.06;
          } else if (role === 'boot_fur' || origMat === bootFur) {
            role = 'boot_fur';
            emissiveHex = '#5c472c';
            offIntensity = 0.24;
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
    setCoatCornerCeilingLight,
    fireplaceGroup,
    fireplaceBasketGroup,
    fireplaceToolStandGroup,
    floorPlantGroup: floorPlantGroupRef
  };
  Object.assign(ctx, furnRefs);
  return furnRefs;
}
