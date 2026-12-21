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
    const ivory = cabinMaterials.oat;
    const burgundy = cabinMaterials.deepBurgundy;
    const pine = cabinMaterials.pine;
    const pillowMaterials = [cabinMaterials.burgundy, cabinMaterials.mustard, pine];

    const sofa = new THREE.Group();
    sofa.position.set(0, 0, 11.10);
    cabinRoom.add(sofa);
    addContactShadow(cabinRoom, 0, 11.10, 6.1, 2.15);
    addBox(sofa, [5.45, 0.28, 1.52], wood, [0, 0.28, 0.02]);
    addBox(sofa, [5.18, 0.34, 1.34], burgundy, [0, 0.56, -0.08]);
    const backrest = addBox(sofa, [5.12, 1.12, 0.44], burgundy, [0, 1.25, 0.55]);
    backrest.rotation.x = -0.10;
    const rightArmrest = addBox(sofa, [0.48, 0.86, 1.50], burgundy, [-2.48, 0.77, 0.02]);
    addBox(sofa, [0.48, 0.86, 1.50], burgundy, [2.48, 0.77, 0.02]);
    for (const x of [-2.12, 2.12]) {
      for (const z of [-0.49, 0.49]) {
        const leg = addCylinder(sofa, 0.075, 0.105, 0.28, wood, [x, 0.14, z], 10);
        leg.rotation.x = z < 0 ? -0.10 : 0.10;
        leg.rotation.z = x < 0 ? -0.10 : 0.10;
      }
    }
    let rightSeatCushion = null;
    for (const x of [-1.70, 0, 1.70]) {
      const c = addBox(sofa, [1.62, 0.38, 1.18], ivory, [x, 0.78, -0.17]);
      if (x === -1.70) rightSeatCushion = c;
    }
    // Ẩn gối tựa index 0 ([-1.78, 1.13, 0.27]) trên ô đệm ngoài cùng bên phải để 2 nhân vật tựa lưng sạch sẽ, không bị xuyên gối
    // Ẩn gối ô phải & dịch nhẹ gối giữa sang trái (-0.34) để tuyệt đối không xuyên lưng/tóc 2 nhân vật
    const pillowPositions = [
      [-0.34, 1.12, 0.28, 0.05],
      [0.73, 1.13, 0.27, -0.05],
      [1.78, 1.10, 0.27, 0.10]
    ];
    pillowPositions.forEach((pillow, index) => {
      const cushion = addBox(
        sofa,
        [0.78, 0.64, 0.25],
        pillowMaterials[(index + 1) % pillowMaterials.length],
        [pillow[0], pillow[1], pillow[2]],
        pillow[3]
      );
      cushion.rotation.x = -0.10;
      cushion.rotation.z = index % 2 === 0 ? 0.05 : -0.06;
    });

    ({ sofaCoupleAnim, coupleDynamicMats } = buildSofaCouple(ctx, {
      sofa,
      rightSeatCushion,
      backrest,
      rightArmrest
    }));

    const blanketMat = new THREE.MeshStandardMaterial({
      map: furnitureTextures.textileTexture,
      color: '#6f2a31',
      emissive: '#75412b',
      emissiveIntensity: 0.22,
      roughness: 0.96,
      metalness: 0,
      side: THREE.DoubleSide
    });
    const blanketRows = [
      [0.98, -0.12],
      [0.99, -0.32],
      [0.95, -0.52],
      [0.87, -0.69],
      [0.67, -0.77],
      [0.45, -0.78]
    ];
    const blanketColumns = 12;
    const blanketVertices = [];
    const blanketUvs = [];
    const blanketIndices = [];
    for (let row = 0; row < blanketRows.length; row++) {
      for (let column = 0; column <= blanketColumns; column++) {
        const across = column / blanketColumns;
        const wave = Math.sin(across * Math.PI * 4 + row * 0.6) * 0.012;
        blanketVertices.push(
          1.50 + (across - 0.5) * 1.24,
          blanketRows[row][0] + wave,
          blanketRows[row][1] + Math.sin(across * Math.PI * 3) * 0.018
        );
        blanketUvs.push(across, row / (blanketRows.length - 1));
        if (row < blanketRows.length - 1 && column < blanketColumns) {
          const a = row * (blanketColumns + 1) + column;
          const b = a + blanketColumns + 1;
          blanketIndices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const blanketGeometry = new THREE.BufferGeometry();
    blanketGeometry.setAttribute('position', new THREE.Float32BufferAttribute(blanketVertices, 3));
    blanketGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(blanketUvs, 2));
    blanketGeometry.setIndex(blanketIndices);
    blanketGeometry.computeVertexNormals();
    sofa.add(new THREE.Mesh(blanketGeometry, blanketMat));
    for (let i = 0; i < 12; i++) {
      const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 5), blanketMat);
      tassel.position.set(0.91 + i * 0.105, 0.39, -0.78);
      sofa.add(tassel);
    }

    const chair = new THREE.Group();
    chair.position.set(-3.75, 0, 10.10);
    chair.rotation.y = 0.32;
    cabinRoom.add(chair);
    addContactShadow(cabinRoom, -3.75, 10.10, 2.15, 1.9);
    addBox(chair, [1.78, 0.28, 1.45], wood, [0, 0.28, 0]);
    addBox(chair, [1.60, 0.34, 1.22], burgundy, [0, 0.54, -0.08]);
    const chairBack = addBox(chair, [1.58, 1.08, 0.40], pine, [0, 1.20, 0.45]);
    chairBack.rotation.x = -0.10;
    addBox(chair, [0.32, 0.72, 1.38], burgundy, [-0.71, 0.69, -0.02]);
    addBox(chair, [0.32, 0.72, 1.38], burgundy, [0.71, 0.69, -0.02]);
    const chairSeatCushion = addBox(chair, [1.44, 0.36, 1.12], cabinMaterials.milk, [0, 0.77, -0.12]);
    const chairPillow = addBox(chair, [0.72, 0.58, 0.23], cabinMaterials.mustard, [-0.08, 1.02, 0.20], -0.08);
    chairPillow.rotation.x = -0.10;
    chairPillow.rotation.z = -0.07;
    for (const x of [-0.65, 0.65]) {
      for (const z of [-0.50, 0.50]) {
        const leg = addCylinder(chair, 0.065, 0.09, 0.28, wood, [x, 0.14, z], 10);
        leg.rotation.x = z < 0 ? -0.12 : 0.12;
        leg.rotation.z = x < 0 ? -0.12 : 0.12;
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

    // Thu gọn cân đối bàn trà & các món trên bàn (cốc xanh vừa tay người lớn, tất cả chạm khít topY mới)
    const table = new THREE.Group();
    table.position.set(3.15, 0, 9.45);
    table.rotation.y = -0.03;
    cabinRoom.add(table);
    addContactShadow(cabinRoom, 3.15, 9.45, 3.35, 1.55);
    addWarmFloorGlow(cabinRoom, 3.15, 9.45, 2.2, 1.4);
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
